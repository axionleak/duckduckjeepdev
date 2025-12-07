// Duck Duck Jeep - TON Racing System
// Bet-based tap races where all players pay the same TON entry fee
// Winner takes 50%, 30% to conservation, 20% to business
// Uses Jackpot Wallet for entry fees, separate wallets for payouts

import { Router, Request, Response } from 'express';
import { query } from '../db/index.js';
import tonWallet from '../services/tonWallet.js';
import tonTransactions from '../services/tonTransactions.js';
import jackpotWallet from '../services/jackpotWallet.js';
import { requireTelegramAuth, getTelegramId, AuthenticatedRequest } from '../middleware/telegramAuth.js';
import {
  RACE_MIN_PLAYERS,
  RACE_MAX_PLAYERS,
  RACE_READY_THRESHOLD,
  RACE_COUNTDOWN_SECONDS,
  RACE_DURATION_SECONDS,
  RACE_ENTRY_TIERS,
  RACE_JOIN_COOLDOWN_MS,
  TAP_COOLDOWN_MS,
  MAX_TAPS_PER_SECOND,
  MAX_TAPS_PER_RACE,
  MAX_TAPS_PER_REQUEST,
  WINNER_PERCENTAGE,
  CONSERVATION_PERCENTAGE,
  BUSINESS_PERCENTAGE,
} from '../config/gameConfig.js';

const router = Router();

// Race configuration from centralized gameConfig.ts
const MIN_PLAYERS = RACE_MIN_PLAYERS;
const MAX_PLAYERS = RACE_MAX_PLAYERS;
const READY_THRESHOLD = RACE_READY_THRESHOLD;
const MIN_READY_PLAYERS = Math.ceil(MIN_PLAYERS * 0.8); // 80% of min
const COUNTDOWN_SECONDS = RACE_COUNTDOWN_SECONDS;

// Entry fee tiers (in TON) from config
const ENTRY_TIERS = RACE_ENTRY_TIERS;

// Active race lobbies (in-memory, keyed by entry fee)
interface RaceLobby {
  id: string;
  entryFeeTon: number;
  players: RacePlayer[];
  readyCount: number;
  status: 'waiting' | 'countdown' | 'racing' | 'finished';
  countdownStartedAt: number | null;
  raceStartedAt: number | null;
  raceEndsAt: number | null;
  createdAt: number;
}

interface RacePlayer {
  telegramId: string;
  username: string;
  taps: number;
  isReady: boolean;
  joinedAt: number;
  txHash?: string; // TON payment transaction hash
}

interface RaceResult {
  telegramId: string;
  username: string;
  taps: number;
  position: number;
  prize: number;
  mysteryBox: boolean;
}

// One active lobby per tier
const activeLobbies: Map<number, RaceLobby> = new Map();

// 🔒 ABUSE PREVENTION: Track used transaction hashes (in-memory cache + DB)
const usedTxHashesCache: Set<string> = new Set();

// 🔒 ABUSE PREVENTION: Rate limiting per user
const lastJoinAttempt: Map<string, number> = new Map();
const JOIN_COOLDOWN_MS = 5000; // 5 seconds between join attempts

// 🔒 TAP ANTI-CHEAT: Rate limiting and max caps
const lastTapTime: Map<string, number> = new Map();
const tapCountThisSecond: Map<string, { count: number; timestamp: number }> = new Map();
// Constants imported from gameConfig.ts: TAP_COOLDOWN_MS, MAX_TAPS_PER_SECOND, MAX_TAPS_PER_RACE, MAX_TAPS_PER_REQUEST

// 🔒 HELPER: Check if txHash has been used (checks DB if not in cache)
async function isTxHashUsed(txHash: string): Promise<boolean> {
  if (usedTxHashesCache.has(txHash)) return true;
  
  try {
    const result = await query(
      'SELECT tx_hash FROM used_tx_hashes WHERE tx_hash = $1',
      [txHash]
    );
    if (result.rows.length > 0) {
      usedTxHashesCache.add(txHash); // Add to cache
      return true;
    }
  } catch (e) {
    console.error('Error checking txHash:', e);
  }
  return false;
}

// 🔒 HELPER: Mark txHash as used (persists to DB)
async function markTxHashUsed(txHash: string, telegramId: string, entryFeeTon: number, lobbyType?: string): Promise<void> {
  usedTxHashesCache.add(txHash);
  try {
    await query(
      'INSERT INTO used_tx_hashes (tx_hash, telegram_id, entry_fee_ton, lobby_type, created_at) VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING',
      [txHash, telegramId, entryFeeTon, lobbyType || 'standard', Date.now()]
    );
  } catch (e) {
    console.error('Error persisting txHash:', e);
  }
}

// 🔒 HELPER: Check if player is in ANY active lobby
function isPlayerInAnyLobby(telegramId: string): { inLobby: boolean; lobbyTier?: number; lobbyStatus?: string } {
  for (const [tier, lobby] of activeLobbies) {
    if (lobby.status !== 'finished' && lobby.players.some(p => p.telegramId === telegramId)) {
      return { inLobby: true, lobbyTier: tier, lobbyStatus: lobby.status };
    }
  }
  return { inLobby: false };
}

// Helper to get or create lobby for a tier
function getOrCreateLobby(entryFeeTon: number): RaceLobby {
  let lobby = activeLobbies.get(entryFeeTon);
  
  if (!lobby || lobby.status === 'finished') {
    lobby = {
      id: `race_${entryFeeTon}_${Date.now()}`,
      entryFeeTon,
      players: [],
      readyCount: 0,
      status: 'waiting',
      countdownStartedAt: null,
      raceStartedAt: null,
      raceEndsAt: null,
      createdAt: Date.now()
    };
    activeLobbies.set(entryFeeTon, lobby);
  }
  
  return lobby;
}

// ============================================
// GET /api/ton-racing/lobbies
// Get all active lobbies with player counts
// ============================================
router.get('/lobbies', async (req: Request, res: Response) => {
  try {
    const lobbies = ENTRY_TIERS.map(tier => {
      const lobby = activeLobbies.get(tier);
      const playerCount = lobby?.players.length || 0;
      const readyCount = lobby?.readyCount || 0;
      const potSize = tier * playerCount;
      const potentialWinnings = potSize * (WINNER_PERCENTAGE / 100);
      
      return {
        entryFeeTon: tier,
        playerCount,
        readyCount,
        minPlayers: MIN_PLAYERS,
        maxPlayers: MAX_PLAYERS,
        potSize,
        potentialWinnings,
        status: lobby?.status || 'waiting',
        playersNeeded: Math.max(0, MIN_PLAYERS - playerCount),
        countdownStartedAt: lobby?.countdownStartedAt,
        raceEndsAt: lobby?.raceEndsAt
      };
    });

    res.json({ success: true, lobbies });
  } catch (error) {
    console.error('Get lobbies error:', error);
    res.status(500).json({ error: 'Failed to get lobbies' });
  }
});

// ============================================
// GET /api/ton-racing/lobby/:entryFee
// Get detailed lobby info for a specific tier
// ============================================
router.get('/lobby/:entryFee', async (req: Request, res: Response) => {
  try {
    const entryFeeTon = parseFloat(req.params.entryFee);
    const { telegramId } = req.query;

    if (!ENTRY_TIERS.includes(entryFeeTon)) {
      return res.status(400).json({ error: 'Invalid entry fee tier' });
    }

    const lobby = getOrCreateLobby(entryFeeTon);
    const playerCount = lobby.players.length;
    const potSize = entryFeeTon * playerCount;

    // Check if requesting player is in lobby
    const playerEntry = telegramId 
      ? lobby.players.find(p => p.telegramId === String(telegramId))
      : null;

    // Calculate countdown remaining
    let countdownRemaining: number | null = null;
    if (lobby.status === 'countdown' && lobby.countdownStartedAt) {
      const countdownEndsAt = lobby.countdownStartedAt + (COUNTDOWN_SECONDS * 1000);
      countdownRemaining = Math.max(0, Math.floor((countdownEndsAt - Date.now()) / 1000));
    }

    // Calculate race time remaining
    let raceTimeRemaining: number | null = null;
    if (lobby.status === 'racing' && lobby.raceEndsAt) {
      raceTimeRemaining = Math.max(0, Math.floor((lobby.raceEndsAt - Date.now()) / 1000));
    }

    // Ready percentage
    const readyPercentage = playerCount > 0 
      ? (lobby.readyCount / playerCount) * 100 
      : 0;

    const canStartCountdown = playerCount >= MIN_PLAYERS && 
      (readyPercentage >= READY_THRESHOLD || lobby.readyCount >= MIN_READY_PLAYERS);

    res.json({
      success: true,
      lobby: {
        id: lobby.id,
        entryFeeTon,
        playerCount,
        minPlayers: MIN_PLAYERS,
        maxPlayers: MAX_PLAYERS,
        potSize,
        potentialWinnings: potSize * (WINNER_PERCENTAGE / 100),
        conservationShare: potSize * (CONSERVATION_PERCENTAGE / 100),
        status: lobby.status,
        readyCount: lobby.readyCount,
        readyPercentage: readyPercentage.toFixed(1),
        readyThreshold: READY_THRESHOLD,
        canStartCountdown,
        countdownSeconds: COUNTDOWN_SECONDS,
        countdownRemaining,
        raceDuration: RACE_DURATION_SECONDS,
        raceTimeRemaining
      },
      player: playerEntry ? {
        isInLobby: true,
        isReady: playerEntry.isReady,
        taps: playerEntry.taps
      } : {
        isInLobby: false
      },
      players: lobby.players.map(p => ({
        telegramId: p.telegramId,
        username: p.username,
        isReady: p.isReady,
        taps: lobby.status === 'racing' || lobby.status === 'finished' ? p.taps : undefined
      })),
      leaderboard: lobby.status === 'racing' || lobby.status === 'finished'
        ? [...lobby.players]
            .sort((a, b) => b.taps - a.taps)
            .map((p, i) => ({
              position: i + 1,
              telegramId: p.telegramId,
              username: p.username,
              taps: p.taps
            }))
        : []
    });
  } catch (error) {
    console.error('Get lobby error:', error);
    res.status(500).json({ error: 'Failed to get lobby' });
  }
});

// ============================================
// GET /api/ton-racing/payment-address
// Get the JACKPOT wallet address for race entry payments
// Entry fees go to Jackpot, payouts come from Jackpot
// ============================================
router.get('/payment-address', async (req: Request, res: Response) => {
  try {
    // Use Jackpot wallet for race entry fees
    let address = process.env.JACKPOT_WALLET_ADDRESS;
    
    if (!address) {
      // Initialize jackpot wallet to get address
      await jackpotWallet.initialize();
      address = jackpotWallet.getAddress();
    }
    
    // Fallback to operations wallet if no jackpot
    if (!address) {
      address = await tonWallet.getWalletAddress() || undefined;
    }
    
    if (!address) {
      return res.status(500).json({ error: 'Payment address not configured' });
    }
    
    // Get jackpot balance
    let balance = 0;
    try {
      balance = await jackpotWallet.getBalance();
    } catch (e) {
      // Ignore balance fetch errors
    }
    
    res.json({
      success: true,
      address,
      walletType: 'jackpot',
      network: process.env.TON_NETWORK || 'testnet',
      balance: balance.toFixed(4),
      note: 'Send exact entry fee amount in TON to join race',
      payoutSplit: {
        winner: '50%',
        conservation: '30%',
        business: '20%'
      }
    });
  } catch (error) {
    console.error('Get payment address error:', error);
    res.status(500).json({ error: 'Failed to get payment address' });
  }
});

// ============================================
// GET /api/ton-racing/wallet-status
// Get the race wallet status and transaction monitoring info
// ============================================
router.get('/wallet-status', async (req: Request, res: Response) => {
  try {
    const address = tonTransactions.getWalletAddress();
    const balance = await tonTransactions.getBalance();
    const isInitialized = tonTransactions.isInitialized();
    
    res.json({
      success: true,
      wallet: {
        address,
        balance: balance.toFixed(4),
        balanceTon: balance,
        isInitialized,
        network: process.env.TON_NETWORK || 'testnet'
      },
      features: {
        txTracer: true,
        batchPayouts: true,
        realTimeMonitoring: true
      }
    });
  } catch (error) {
    console.error('Wallet status error:', error);
    res.status(500).json({ error: 'Failed to get wallet status' });
  }
});

// ============================================
// POST /api/ton-racing/verify-payment
// Verify a TON payment using TxTracer
// ============================================
router.post('/verify-payment', async (req: Request, res: Response) => {
  try {
    const { txHash, expectedAmount, telegramId } = req.body;

    if (!txHash || !expectedAmount) {
      return res.status(400).json({ error: 'Missing txHash or expectedAmount' });
    }

    console.log(`🔍 Verifying payment for ${telegramId}: ${txHash}`);

    const verification = await tonTransactions.verifyRaceEntry(
      txHash,
      expectedAmount,
      telegramId || 'unknown'
    );

    res.json({
      success: verification.verified,
      verification
    });
  } catch (error) {
    console.error('Verify payment error:', error);
    res.status(500).json({ error: 'Failed to verify payment' });
  }
});

// ============================================
// POST /api/ton-racing/join
// Join a race lobby (requires TON payment verification)
// 🔒 PROTECTED: Telegram auth, one race at a time, no tx reuse, rate limited
// 🔒 REQUIRES: Wallet connected for payout eligibility
// ============================================
router.post('/join', requireTelegramAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    // Use authenticated telegramId if available, fall back to body
    const telegramIdStr = getTelegramId(req);
    const { username, entryFeeTon, txHash, skipVerification } = req.body;

    if (!telegramIdStr || !entryFeeTon) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // ============================================
    // 🔒 REQUIRE WALLET TO BE CONNECTED
    // User must have a TON wallet to receive winnings
    // ============================================
    const walletCheck = await query(`
      SELECT ton_wallet_address FROM players WHERE telegram_id = $1
    `, [telegramIdStr]);
    
    const hasWallet = walletCheck.rows[0]?.ton_wallet_address;
    if (!hasWallet) {
      return res.status(400).json({ 
        error: 'Wallet required',
        message: 'Please connect your TON wallet first to receive potential winnings!',
        code: 'WALLET_REQUIRED'
      });
    }

    // 🔒 RATE LIMITING: Prevent spam join attempts
    const lastAttempt = lastJoinAttempt.get(telegramIdStr);
    const now = Date.now();
    if (lastAttempt && (now - lastAttempt) < JOIN_COOLDOWN_MS) {
      const waitTime = Math.ceil((JOIN_COOLDOWN_MS - (now - lastAttempt)) / 1000);
      return res.status(429).json({ 
        error: `Please wait ${waitTime} seconds before trying again`,
        cooldown: waitTime 
      });
    }
    lastJoinAttempt.set(telegramIdStr, now);

    // 🔒 CHECK: User can only be in ONE race at a time
    const existingLobby = isPlayerInAnyLobby(telegramIdStr);
    if (existingLobby.inLobby) {
      return res.status(400).json({ 
        error: 'You can only participate in one race at a time',
        currentLobby: {
          tier: existingLobby.lobbyTier,
          status: existingLobby.lobbyStatus
        },
        message: `You're already in the ${existingLobby.lobbyTier} TON race (${existingLobby.lobbyStatus}). Finish that race first!`
      });
    }

    if (!ENTRY_TIERS.includes(entryFeeTon)) {
      return res.status(400).json({ error: 'Invalid entry fee tier' });
    }

    const lobby = getOrCreateLobby(entryFeeTon);

    // Check if lobby is joinable
    if (lobby.status !== 'waiting') {
      return res.status(400).json({ error: 'Race already in progress. Wait for next race.' });
    }

    if (lobby.players.length >= MAX_PLAYERS) {
      return res.status(400).json({ error: 'Lobby is full' });
    }

    // Check if already in this specific lobby (double-check)
    if (lobby.players.some(p => p.telegramId === telegramIdStr)) {
      return res.status(400).json({ error: 'Already in this lobby' });
    }

    // Verify TON payment
    let paymentVerified = false;
    const isMainnet = process.env.TON_NETWORK === 'mainnet';
    
    if (txHash && !skipVerification) {
      // 🔒 CHECK: Transaction hash not already used (DB + cache)
      const txUsed = await isTxHashUsed(txHash);
      if (txUsed) {
        return res.status(400).json({ 
          error: 'This transaction has already been used',
          message: 'Each payment can only be used once. Please make a new payment.'
        });
      }

      const verification = await tonTransactions.verifyRaceEntry(
        txHash,
        entryFeeTon,
        telegramIdStr
      );
      paymentVerified = verification.verified;
      
      if (!paymentVerified) {
        return res.status(400).json({ 
          error: 'Payment verification failed',
          details: verification.error
        });
      }

      // 🔒 MARK TX AS USED (persists to DB)
      await markTxHashUsed(txHash, telegramIdStr, entryFeeTon, `tier_${entryFeeTon}`);
      console.log(`🔒 TX marked as used: ${txHash.slice(0, 16)}...`);

    } else if (!isMainnet) {
      // Allow joining without verification on testnet only
      paymentVerified = true;
      console.log(`⚠️ Testnet mode: skipping payment verification for ${telegramIdStr}`);
    } else {
      // On mainnet, require transaction hash
      return res.status(400).json({
        error: 'Transaction hash required for mainnet',
        message: 'Please send TON and provide the transaction hash'
      });
    }

    // Add player to lobby
    lobby.players.push({
      telegramId: telegramIdStr,
      username: username || `Duck${telegramIdStr.slice(0, 6)}`,
      taps: 0,
      isReady: false,
      joinedAt: Date.now(),
      txHash
    });

    // Log the entry to database (optional, main state is in memory)
    try {
      await query(`
        INSERT INTO ton_race_entries (race_id, telegram_id, username, joined_at)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT DO NOTHING
      `, [1, telegramIdStr, username || `Duck${telegramIdStr.slice(0, 6)}`, Date.now()]);
    } catch (dbError) {
      // Non-critical, log but continue
      console.log('DB log entry failed (non-critical):', dbError);
    }

    res.json({
      success: true,
      lobby: {
        lobbyId: lobby.id,
        entryFeeTon: lobby.entryFeeTon,
        playerCount: lobby.players.length,
        readyCount: lobby.readyCount,
        potAmountTon: entryFeeTon * lobby.players.length,
        status: lobby.status,
        minPlayers: MIN_PLAYERS,
        maxPlayers: MAX_PLAYERS,
        readyThreshold: READY_THRESHOLD,
        players: lobby.players.map(p => ({
          telegramId: p.telegramId,
          username: p.username,
          isReady: p.isReady,
          taps: p.taps
        }))
      }
    });
  } catch (error) {
    console.error('Join race error:', error);
    res.status(500).json({ error: 'Failed to join race' });
  }
});

// ============================================
// GET /api/ton-racing/status/:lobbyId
// Get status of a specific lobby by ID (for polling)
// ============================================
router.get('/status/:lobbyId', async (req: Request, res: Response) => {
  try {
    const { lobbyId } = req.params;
    const { telegramId } = req.query;

    // Find lobby by ID
    let foundLobby: RaceLobby | null = null;
    for (const lobby of activeLobbies.values()) {
      if (lobby.id === lobbyId) {
        foundLobby = lobby;
        break;
      }
    }

    if (!foundLobby) {
      return res.status(404).json({ error: 'Lobby not found' });
    }

    const playerCount = foundLobby.players.length;
    const potSize = foundLobby.entryFeeTon * playerCount;
    
    // Get player's info if telegramId provided
    const myPlayer = telegramId 
      ? foundLobby.players.find(p => p.telegramId === String(telegramId))
      : null;

    res.json({
      success: true,
      lobby: {
        lobbyId: foundLobby.id,
        entryFeeTon: foundLobby.entryFeeTon,
        playerCount,
        readyCount: foundLobby.readyCount,
        potAmountTon: potSize,
        status: foundLobby.status,
        minPlayers: MIN_PLAYERS,
        maxPlayers: MAX_PLAYERS,
        readyThreshold: READY_THRESHOLD,
        countdownStartedAt: foundLobby.countdownStartedAt,
        raceStartedAt: foundLobby.raceStartedAt,
        raceEndsAt: foundLobby.raceEndsAt,
        estimatedPrize: potSize * (WINNER_PERCENTAGE / 100),
        players: foundLobby.players.map(p => ({
          telegramId: p.telegramId,
          username: p.username,
          isReady: p.isReady,
          taps: p.taps,
          position: foundLobby!.status === 'finished' 
            ? [...foundLobby!.players].sort((a, b) => b.taps - a.taps)
                .findIndex(x => x.telegramId === p.telegramId) + 1
            : undefined,
          prizeTon: foundLobby!.status === 'finished' && p.telegramId === foundLobby!.players[0]?.telegramId
            ? potSize * (WINNER_PERCENTAGE / 100)
            : 0,
          mysteryBoxWon: foundLobby!.status === 'finished' && 
            [...foundLobby!.players].sort((a, b) => b.taps - a.taps)
              .findIndex(x => x.telegramId === p.telegramId) < 3
        }))
      },
      myPlayer: myPlayer ? {
        telegramId: myPlayer.telegramId,
        isReady: myPlayer.isReady,
        taps: myPlayer.taps
      } : null
    });
  } catch (error) {
    console.error('Get status error:', error);
    res.status(500).json({ error: 'Failed to get status' });
  }
});

// ============================================
// POST /api/ton-racing/ready
// Mark yourself as ready to race
// 🔒 PROTECTED: Telegram auth required
// ============================================
router.post('/ready', requireTelegramAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    // Use authenticated telegramId
    const telegramIdStr = getTelegramId(req);
    const { lobbyId, entryFeeTon } = req.body;

    if (!telegramIdStr) {
      return res.status(400).json({ error: 'Missing telegramId' });
    }

    // Find lobby by ID or entryFee
    let lobby: RaceLobby | undefined;
    
    if (lobbyId) {
      for (const l of activeLobbies.values()) {
        if (l.id === lobbyId) {
          lobby = l;
          break;
        }
      }
    } else if (entryFeeTon) {
      lobby = activeLobbies.get(entryFeeTon);
    }
    
    if (!lobby) {
      return res.status(404).json({ error: 'Lobby not found' });
    }

    const player = lobby.players.find(p => p.telegramId === telegramIdStr);
    if (!player) {
      return res.status(400).json({ error: 'Not in this lobby' });
    }

    if (player.isReady) {
      return res.json({ success: true, alreadyReady: true });
    }

    player.isReady = true;
    lobby.readyCount++;

    // Check if we should start countdown
    const playerCount = lobby.players.length;
    const readyPercentage = (lobby.readyCount / playerCount) * 100;

    let countdownStarted = false;
    if (lobby.status === 'waiting' && playerCount >= MIN_PLAYERS) {
      if (readyPercentage >= READY_THRESHOLD || lobby.readyCount >= MIN_READY_PLAYERS) {
        // Start countdown!
        lobby.status = 'countdown';
        lobby.countdownStartedAt = Date.now();
        countdownStarted = true;

        // Schedule race start (use lobbyFee to capture correct value)
        const lobbyFee = lobby.entryFeeTon;
        setTimeout(() => startRace(lobbyFee), COUNTDOWN_SECONDS * 1000);
      }
    }

    res.json({
      success: true,
      readyCount: lobby.readyCount,
      totalPlayers: playerCount,
      countdownStarted
    });
  } catch (error) {
    console.error('Ready error:', error);
    res.status(500).json({ error: 'Failed to mark ready' });
  }
});

// ============================================
// POST /api/ton-racing/tap
// Register taps during an active race
// 🔒 PROTECTED: Telegram auth required
// ============================================
router.post('/tap', requireTelegramAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    // Use authenticated telegramId
    const telegramIdStr = getTelegramId(req);
    const { lobbyId, entryFeeTon, taps = 1 } = req.body;

    if (!telegramIdStr) {
      return res.status(400).json({ error: 'Missing telegramId' });
    }

    // Find lobby by ID or entryFee
    let lobby: RaceLobby | undefined;
    
    if (lobbyId) {
      for (const l of activeLobbies.values()) {
        if (l.id === lobbyId) {
          lobby = l;
          break;
        }
      }
    } else if (entryFeeTon) {
      lobby = activeLobbies.get(entryFeeTon);
    }
    
    if (!lobby) {
      return res.status(404).json({ error: 'Lobby not found' });
    }

    if (lobby.status !== 'racing') {
      return res.status(400).json({ error: 'Race not in progress' });
    }

    const player = lobby.players.find(p => p.telegramId === telegramIdStr);
    if (!player) {
      return res.status(400).json({ error: 'Not in this race' });
    }

    const now = Date.now();

    // 🔒 ANTI-CHEAT 1: Request rate limiting (50ms minimum between requests)
    const lastTap = lastTapTime.get(telegramIdStr);
    if (lastTap && (now - lastTap) < TAP_COOLDOWN_MS) {
      return res.status(429).json({ 
        error: 'Too fast! Slow down.',
        taps: player.taps 
      });
    }
    lastTapTime.set(telegramIdStr, now);

    // 🔒 ANTI-CHEAT 2: Max taps per second tracking
    const tapData = tapCountThisSecond.get(telegramIdStr);
    const currentSecond = Math.floor(now / 1000);
    if (tapData && Math.floor(tapData.timestamp / 1000) === currentSecond) {
      if (tapData.count >= MAX_TAPS_PER_SECOND) {
        return res.status(429).json({ 
          error: 'Maximum taps per second reached',
          taps: player.taps 
        });
      }
      tapData.count += Math.min(taps, MAX_TAPS_PER_REQUEST);
    } else {
      tapCountThisSecond.set(telegramIdStr, { count: Math.min(taps, MAX_TAPS_PER_REQUEST), timestamp: now });
    }

    // 🔒 ANTI-CHEAT 3: Max total taps per race
    if (player.taps >= MAX_TAPS_PER_RACE) {
      return res.status(400).json({ 
        error: 'Maximum taps reached for this race',
        taps: player.taps 
      });
    }

    // Add taps (capped per request AND total)
    const tapsToAdd = Math.min(taps, MAX_TAPS_PER_REQUEST, MAX_TAPS_PER_RACE - player.taps);
    player.taps += tapsToAdd;

    // Get current position
    const sorted = [...lobby.players].sort((a, b) => b.taps - a.taps);
    const position = sorted.findIndex(p => p.telegramId === player.telegramId) + 1;

    res.json({
      success: true,
      taps: player.taps,
      position,
      raceTimeRemaining: lobby.raceEndsAt 
        ? Math.max(0, Math.floor((lobby.raceEndsAt - Date.now()) / 1000))
        : null
    });
  } catch (error) {
    console.error('Tap error:', error);
    res.status(500).json({ error: 'Failed to register tap' });
  }
});

// ============================================
// GET /api/ton-racing/results/:raceId
// Get results of a completed race
// ============================================
router.get('/results/:raceId', async (req: Request, res: Response) => {
  try {
    const { raceId } = req.params;

    const result = await query(`
      SELECT * FROM race_results_ton
      WHERE race_id = $1
      ORDER BY position ASC
    `, [raceId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Race results not found' });
    }

    const raceInfo = await query(`
      SELECT * FROM ton_races WHERE id = $1
    `, [raceId]);

    res.json({
      success: true,
      race: raceInfo.rows[0] || null,
      results: result.rows.map(r => ({
        position: r.position,
        telegramId: r.telegram_id,
        username: r.username,
        taps: r.taps,
        prizeTon: parseFloat(r.prize_ton) || 0,
        mysteryBox: r.mystery_box_awarded
      }))
    });
  } catch (error) {
    console.error('Get results error:', error);
    res.status(500).json({ error: 'Failed to get results' });
  }
});

// ============================================
// GET /api/ton-racing/history/:telegramId
// Get player's race history
// ============================================
router.get('/history/:telegramId', async (req: Request, res: Response) => {
  try {
    const { telegramId } = req.params;
    const limit = parseInt(req.query.limit as string) || 20;

    const result = await query(`
      SELECT r.*, t.entry_fee_ton, t.total_pot, t.winner_telegram_id
      FROM race_results_ton r
      JOIN ton_races t ON t.id = r.race_id
      WHERE r.telegram_id = $1
      ORDER BY r.created_at DESC
      LIMIT $2
    `, [telegramId, limit]);

    // Get stats
    const statsResult = await query(`
      SELECT 
        COUNT(*) as total_races,
        COUNT(*) FILTER (WHERE position = 1) as wins,
        SUM(prize_ton) as total_won,
        COUNT(*) FILTER (WHERE mystery_box_awarded = true) as mystery_boxes
      FROM race_results_ton
      WHERE telegram_id = $1
    `, [telegramId]);

    res.json({
      success: true,
      history: result.rows.map(r => ({
        raceId: r.race_id,
        entryFeeTon: parseFloat(r.entry_fee_ton),
        position: r.position,
        taps: r.taps,
        prizeTon: parseFloat(r.prize_ton) || 0,
        mysteryBox: r.mystery_box_awarded,
        timestamp: parseInt(r.created_at)
      })),
      stats: {
        totalRaces: parseInt(statsResult.rows[0]?.total_races) || 0,
        wins: parseInt(statsResult.rows[0]?.wins) || 0,
        totalWon: parseFloat(statsResult.rows[0]?.total_won) || 0,
        mysteryBoxes: parseInt(statsResult.rows[0]?.mystery_boxes) || 0
      }
    });
  } catch (error) {
    console.error('Get history error:', error);
    res.status(500).json({ error: 'Failed to get history' });
  }
});

// ============================================
// Helper: Start the race
// ============================================
async function startRace(entryFeeTon: number) {
  const lobby = activeLobbies.get(entryFeeTon);
  if (!lobby || lobby.status !== 'countdown') return;

  lobby.status = 'racing';
  lobby.raceStartedAt = Date.now();
  lobby.raceEndsAt = Date.now() + (RACE_DURATION_SECONDS * 1000);

  console.log(`🏁 Race started! ${lobby.players.length} players, ${entryFeeTon} TON entry`);

  // Schedule race end
  setTimeout(() => endRace(entryFeeTon), RACE_DURATION_SECONDS * 1000);
}

// ============================================
// Helper: End the race and distribute prizes
// 🔒 PROTECTED: Only verified participants can win
// ============================================
async function endRace(entryFeeTon: number) {
  const lobby = activeLobbies.get(entryFeeTon);
  if (!lobby || lobby.status !== 'racing') return;

  lobby.status = 'finished';

  // 🧹 CLEANUP: Clear tap rate limiting data for all players in this race
  for (const player of lobby.players) {
    lastTapTime.delete(player.telegramId);
    tapCountThisSecond.delete(player.telegramId);
  }

  const playerCount = lobby.players.length;
  
  // 🔒 VALIDATION: Must have at least 2 players for a valid race
  if (playerCount < 2) {
    console.log(`⚠️ Race cancelled - not enough players (${playerCount})`);
    // TODO: Refund players if race is cancelled
    return;
  }

  const totalPot = entryFeeTon * playerCount;
  const winnerPrize = totalPot * (WINNER_PERCENTAGE / 100);
  const conservationShare = totalPot * (CONSERVATION_PERCENTAGE / 100);
  const businessShare = totalPot * (BUSINESS_PERCENTAGE / 100);

  // Sort by taps (descending)
  const sorted = [...lobby.players].sort((a, b) => b.taps - a.taps);

  // 🔒 VALIDATION: Winner must have txHash (paid entry) or be on testnet
  const winner = sorted[0];
  const isMainnet = process.env.TON_NETWORK === 'mainnet';
  
  if (isMainnet && !winner.txHash) {
    console.error(`🚨 SECURITY: Winner ${winner.telegramId} has no payment txHash! Investigating...`);
    // Don't pay out - this shouldn't happen on mainnet
    return;
  }

  // 🔒 VALIDATION: Verify winner was actually in this lobby's player list
  const winnerInLobby = lobby.players.find(p => p.telegramId === winner.telegramId);
  if (!winnerInLobby) {
    console.error(`🚨 SECURITY: Winner ${winner.telegramId} not found in lobby! Possible tampering.`);
    return;
  }

  console.log(`🏆 Race ${lobby.id} finished! Winner: ${winner.username} (${winner.taps} taps)`);
  console.log(`   Players: ${playerCount}, Pot: ${totalPot} TON, Prize: ${winnerPrize} TON`);

  // Record race in database
  try {
    await query(`
      INSERT INTO ton_races (entry_fee_ton, status, player_count, pot_amount_ton, winner_telegram_id, winner_prize_ton, conservation_amount_ton, business_amount_ton, race_started_at, race_ended_at, created_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
    `, [entryFeeTon, 'finished', playerCount, totalPot, sorted[0].telegramId, winnerPrize, conservationShare, businessShare, lobby.raceStartedAt, Date.now(), lobby.createdAt]);

    // Record individual results and award mystery boxes
    for (let i = 0; i < sorted.length; i++) {
      const player = sorted[i];
      const position = i + 1;
      const prizeTon = position === 1 ? winnerPrize : 0;
      
      // Mystery box: Top 3 always get one, 4-10 have 20% chance
      const getMysteryBox = position <= 3 || (position <= 10 && Math.random() < 0.2);

      await query(`
        INSERT INTO race_results_ton (telegram_id, username, position, taps, prize_ton, mystery_box_awarded, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
      `, [player.telegramId, player.username, position, player.taps, prizeTon, getMysteryBox, Date.now()]);

      // Award mystery box (record it for the player to claim)
      if (getMysteryBox) {
        await query(`
          INSERT INTO mystery_box_rewards (telegram_id, source, source_id, box_type, created_at, claimed)
          VALUES ($1, 'race', $2, $3, $4, false)
        `, [player.telegramId, lobby.id, position <= 3 ? 'rare' : 'common', Date.now()]);
      }
    }

    // Update conservation fund
    await query(`
      UPDATE conservation_fund 
      SET total_usd = total_usd + $1, last_updated = $2
      WHERE id = 1
    `, [conservationShare * 5, Date.now()]); // Assuming 1 TON ≈ $5 USD

    // Send winner their TON prize
    const winner = sorted[0];
    console.log(`🏆 Race winner: ${winner.username} with ${winner.taps} taps! Prize: ${winnerPrize} TON`);

    // Get winner's wallet address
    const walletResult = await query(`
      SELECT ton_wallet_address FROM players WHERE telegram_id = $1
    `, [winner.telegramId]);

    const winnerWallet = walletResult.rows[0]?.ton_wallet_address;
    const conservationWallet = process.env.CONSERVATION_WALLET_ADDRESS;
    const businessWallet = await tonWallet.getWalletAddress(); // Operations wallet gets business share

    // 🎰 USE JACKPOT WALLET FOR ALL PAYOUTS (50/30/20 split)
    if (winnerWallet && conservationWallet && businessWallet && totalPot > 0.1) {
      console.log(`💰 Distributing pot from Jackpot Wallet...`);
      console.log(`   Winner (50%): ${winnerPrize} TON → ${winnerWallet}`);
      console.log(`   Conservation (30%): ${conservationShare} TON → ${conservationWallet}`);
      console.log(`   Business (20%): ${businessShare} TON → ${businessWallet}`);

      // Initialize jackpot wallet
      await jackpotWallet.initialize();

      // Check jackpot balance
      const jackpotBalance = await jackpotWallet.getBalance();
      console.log(`   Jackpot Balance: ${jackpotBalance} TON`);

      if (jackpotBalance >= totalPot) {
        // Use jackpot wallet to distribute
        const distribution = await jackpotWallet.distributeRacePot(
          winnerWallet,
          conservationWallet,
          businessWallet,
          totalPot,
          lobby.id,
          winner.telegramId
        );

        if (distribution.success) {
          console.log(`✅ All payouts successful from Jackpot!`);
          
          await query(`
            UPDATE ton_races 
            SET winner_payout_sent = true, winner_payout_tx = $1,
                conservation_payout_sent = true, conservation_payout_tx = $2
            WHERE id = $3
          `, [
            distribution.winnerResult?.txHash || 'sent',
            distribution.conservationResult?.txHash || 'sent',
            lobby.id
          ]);
        } else {
          console.error(`❌ Jackpot distribution failed: ${distribution.error}`);
          
          // Fallback: send from operations wallet
          if (distribution.winnerResult && !distribution.winnerResult.success) {
            const fallback = await tonWallet.sendTon(winnerWallet, winnerPrize, `🏆 Race Winner!`);
            if (fallback.success) console.log(`✅ Fallback winner payout successful`);
          }
        }
      } else {
        console.warn(`⚠️ Jackpot balance (${jackpotBalance}) < pot (${totalPot}) - using operations wallet`);
        
        // Fallback to operations wallet
        const winnerResult = await tonWallet.sendTon(winnerWallet, winnerPrize, `🏆 Race Winner!`);
        if (winnerResult.success) {
          console.log(`💰 Sent ${winnerPrize} TON to winner via operations wallet`);
          await query(`UPDATE ton_races SET winner_payout_sent = true WHERE id = $1`, [lobby.id]);
        }

        if (conservationWallet) {
          const consResult = await tonWallet.sendTon(conservationWallet, conservationShare, `🌿 Conservation Fund`);
          if (consResult.success) {
            console.log(`🌿 Sent ${conservationShare} TON to conservation`);
            await query(`UPDATE ton_races SET conservation_payout_sent = true WHERE id = $1`, [lobby.id]);
          }
        }
      }
    } else if (!winnerWallet) {
      console.log(`Winner ${winner.username} has no wallet connected - prize held in escrow`);
    } else {
      console.warn(`⚠️ Missing wallet addresses for payout`);
    }

  } catch (error) {
    console.error('Error ending race:', error);
  }

  // Create new lobby for this tier after 30 seconds
  setTimeout(() => {
    const currentLobby = activeLobbies.get(entryFeeTon);
    if (currentLobby?.id === lobby.id) {
      activeLobbies.delete(entryFeeTon);
      getOrCreateLobby(entryFeeTon);
    }
  }, 30000);
}

// ============================================
// GET /api/ton-racing/my-history/:telegramId
// Get user's race history, wins, and earnings
// ============================================
router.get('/my-history/:telegramId', async (req: Request, res: Response) => {
  try {
    const { telegramId } = req.params;
    const limit = parseInt(req.query.limit as string) || 20;

    // Get race results for this user
    const resultsQuery = await query(`
      SELECT 
        r.telegram_id,
        r.username,
        r.position,
        r.taps,
        r.prize_ton,
        r.mystery_box_awarded,
        r.created_at,
        t.entry_fee_ton,
        t.player_count,
        t.pot_amount_ton
      FROM race_results_ton r
      LEFT JOIN ton_races t ON r.created_at BETWEEN t.race_started_at AND t.race_ended_at + 60000
      WHERE r.telegram_id = $1
      ORDER BY r.created_at DESC
      LIMIT $2
    `, [telegramId, limit]);

    // Calculate stats
    const races = resultsQuery.rows;
    const totalRaces = races.length;
    const wins = races.filter(r => r.position === 1).length;
    const totalEarnings = races.reduce((sum, r) => sum + (parseFloat(r.prize_ton) || 0), 0);
    const totalTaps = races.reduce((sum, r) => sum + (r.taps || 0), 0);
    const mysteryBoxes = races.filter(r => r.mystery_box_awarded).length;

    // Best finish
    const bestPosition = races.length > 0 ? Math.min(...races.map(r => r.position)) : null;

    // Win rate
    const winRate = totalRaces > 0 ? ((wins / totalRaces) * 100).toFixed(1) : '0';

    res.json({
      success: true,
      stats: {
        totalRaces,
        wins,
        winRate: `${winRate}%`,
        totalEarnings: totalEarnings.toFixed(4),
        totalTaps,
        mysteryBoxes,
        bestPosition
      },
      history: races.map(r => ({
        position: r.position,
        taps: r.taps,
        prizeTon: parseFloat(r.prize_ton) || 0,
        entryFeeTon: parseFloat(r.entry_fee_ton) || 0,
        playerCount: r.player_count || 0,
        potAmountTon: parseFloat(r.pot_amount_ton) || 0,
        mysteryBoxAwarded: r.mystery_box_awarded,
        date: new Date(parseInt(r.created_at)).toISOString()
      }))
    });
  } catch (error) {
    console.error('Get race history error:', error);
    res.status(500).json({ error: 'Failed to get race history' });
  }
});

// ============================================
// GET /api/ton-racing/leaderboard
// Get global racing leaderboard
// ============================================
router.get('/leaderboard', async (req: Request, res: Response) => {
  try {
    const period = req.query.period || 'all'; // 'day', 'week', 'month', 'all'
    
    let timeFilter = '';
    if (period === 'day') {
      timeFilter = `AND r.created_at > ${Date.now() - 86400000}`;
    } else if (period === 'week') {
      timeFilter = `AND r.created_at > ${Date.now() - 604800000}`;
    } else if (period === 'month') {
      timeFilter = `AND r.created_at > ${Date.now() - 2592000000}`;
    }

    const leaderboardQuery = await query(`
      SELECT 
        r.telegram_id,
        r.username,
        COUNT(*) as total_races,
        SUM(CASE WHEN r.position = 1 THEN 1 ELSE 0 END) as wins,
        SUM(r.prize_ton) as total_earnings,
        SUM(r.taps) as total_taps
      FROM race_results_ton r
      WHERE 1=1 ${timeFilter}
      GROUP BY r.telegram_id, r.username
      ORDER BY total_earnings DESC
      LIMIT 50
    `);

    res.json({
      success: true,
      period,
      leaderboard: leaderboardQuery.rows.map((row, index) => ({
        rank: index + 1,
        telegramId: row.telegram_id,
        username: row.username,
        totalRaces: parseInt(row.total_races),
        wins: parseInt(row.wins),
        winRate: ((parseInt(row.wins) / parseInt(row.total_races)) * 100).toFixed(1) + '%',
        totalEarnings: parseFloat(row.total_earnings || 0).toFixed(4),
        totalTaps: parseInt(row.total_taps)
      }))
    });
  } catch (error) {
    console.error('Get leaderboard error:', error);
    res.status(500).json({ error: 'Failed to get leaderboard' });
  }
});

export default router;
