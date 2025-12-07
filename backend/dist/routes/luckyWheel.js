"use strict";
// Duck Duck Jeep - Duck Lottery Routes
// Minimum 50 players, no maximum - Ready + Countdown system
// 50/30/20 split: Winner / Conservation / Business
// CRITICAL: Pool tracks NET value (70% of Stars) - what we actually receive after Telegram's cut
// This ensures we NEVER pay out more than we received
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const index_js_1 = require("../db/index.js");
const tonWallet_js_1 = __importStar(require("../services/tonWallet.js"));
const gameConfig_js_1 = require("../config/gameConfig.js");
const router = (0, express_1.Router)();
// Lottery configuration from centralized gameConfig.ts
const MIN_PLAYERS = gameConfig_js_1.LOTTERY_MIN_PLAYERS;
const READY_THRESHOLD = gameConfig_js_1.LOTTERY_READY_THRESHOLD;
const COUNTDOWN_SECONDS = gameConfig_js_1.LOTTERY_COUNTDOWN_SECONDS;
const MIN_READY_PLAYERS = gameConfig_js_1.LOTTERY_MIN_READY_PLAYERS;
const SPIN_COST_STARS = gameConfig_js_1.LOTTERY_ENTRY_COST_STARS;
// ============================================
// GET /api/lucky-wheel/status/:telegramId
// Get current lottery round status
// ============================================
router.get('/status/:telegramId', async (req, res) => {
    try {
        const { telegramId } = req.params;
        // Get current active round (or countdown)
        const roundResult = await (0, index_js_1.query)(`
      SELECT id, total_entries, pool_amount, status, ready_count, countdown_started_at, created_at
      FROM lottery_rounds
      WHERE status IN ('active', 'countdown')
      ORDER BY created_at DESC
      LIMIT 1
    `);
        let currentRound = roundResult.rows[0];
        // If no active round, create one
        if (!currentRound) {
            const newRoundResult = await (0, index_js_1.query)(`
        INSERT INTO lottery_rounds (total_entries, pool_amount, status, ready_count, created_at)
        VALUES (0, 0, 'active', 0, $1)
        RETURNING id, total_entries, pool_amount, status, ready_count, countdown_started_at, created_at
      `, [Date.now()]);
            currentRound = newRoundResult.rows[0];
        }
        // Check if player has entered this round and if they're ready
        const entryResult = await (0, index_js_1.query)(`
      SELECT id, entry_count, is_ready FROM lottery_entries
      WHERE round_id = $1 AND telegram_id = $2
    `, [currentRound.id, telegramId]);
        const hasEntered = entryResult.rows.length > 0;
        const playerEntries = parseInt(entryResult.rows[0]?.entry_count) || 0;
        const playerIsReady = entryResult.rows[0]?.is_ready || false;
        // Get all participants in this round
        const participantsResult = await (0, index_js_1.query)(`
      SELECT 
        le.telegram_id,
        le.entry_count,
        le.is_ready,
        p.username
      FROM lottery_entries le
      JOIN players p ON p.telegram_id = le.telegram_id
      WHERE le.round_id = $1
      ORDER BY le.entry_count DESC
      LIMIT 50
    `, [currentRound.id]);
        // Get player's lottery history
        const historyResult = await (0, index_js_1.query)(`
      SELECT 
        lr.id as round_id,
        lr.pool_amount,
        lr.winner_telegram_id,
        lr.winner_amount,
        lr.completed_at,
        (lr.winner_telegram_id = $1) as is_winner
      FROM lottery_rounds lr
      WHERE lr.status = 'completed'
      AND EXISTS (
        SELECT 1 FROM lottery_entries le 
        WHERE le.round_id = lr.id AND le.telegram_id = $1
      )
      ORDER BY lr.completed_at DESC
      LIMIT 10
    `, [telegramId]);
        // Get player's total wins
        const winsResult = await (0, index_js_1.query)(`
      SELECT COUNT(*) as win_count, COALESCE(SUM(winner_amount), 0) as total_won
      FROM lottery_rounds
      WHERE winner_telegram_id = $1
    `, [telegramId]);
        const totalEntries = parseInt(currentRound.total_entries) || 0;
        const poolAmount = parseInt(currentRound.pool_amount) || 0;
        const potentialWinnings = Math.floor(poolAmount * (gameConfig_js_1.WINNER_PERCENTAGE / 100));
        const entriesNeeded = Math.max(0, MIN_PLAYERS - totalEntries);
        const readyCount = parseInt(currentRound.ready_count) || 0;
        // Calculate ready percentage and countdown status
        const readyPercentage = totalEntries > 0 ? (readyCount / totalEntries) * 100 : 0;
        const canStartCountdown = totalEntries >= MIN_PLAYERS &&
            (readyPercentage >= READY_THRESHOLD || readyCount >= MIN_READY_PLAYERS);
        // Calculate countdown remaining time
        let countdownRemaining = null;
        let countdownEndsAt = null;
        if (currentRound.status === 'countdown' && currentRound.countdown_started_at) {
            countdownEndsAt = parseInt(currentRound.countdown_started_at) + (COUNTDOWN_SECONDS * 1000);
            countdownRemaining = Math.max(0, Math.floor((countdownEndsAt - Date.now()) / 1000));
        }
        res.json({
            success: true,
            round: {
                id: currentRound.id,
                totalEntries,
                poolAmount,
                potentialWinnings,
                entriesNeeded,
                isReady: totalEntries >= MIN_PLAYERS,
                minPlayers: MIN_PLAYERS,
                spinCost: SPIN_COST_STARS,
                winnerPercentage: gameConfig_js_1.WINNER_PERCENTAGE,
                // New ready/countdown fields
                readyCount,
                readyPercentage: readyPercentage.toFixed(1),
                readyThreshold: READY_THRESHOLD,
                minReadyPlayers: MIN_READY_PLAYERS,
                canStartCountdown,
                status: currentRound.status,
                countdownSeconds: COUNTDOWN_SECONDS,
                countdownRemaining,
                countdownEndsAt,
            },
            player: {
                hasEntered,
                entryCount: playerEntries,
                isReady: playerIsReady,
                winChance: totalEntries > 0 ? ((playerEntries / totalEntries) * 100).toFixed(2) : '0',
            },
            participants: participantsResult.rows.map(p => ({
                telegramId: p.telegram_id,
                username: p.username || `Duck${p.telegram_id?.slice(0, 6)}`,
                entries: parseInt(p.entry_count),
                isReady: p.is_ready || false,
            })),
            history: historyResult.rows.map(h => ({
                roundId: h.round_id,
                poolAmount: parseInt(h.pool_amount),
                winnerAmount: parseInt(h.winner_amount),
                completedAt: parseInt(h.completed_at),
                isWinner: h.is_winner,
            })),
            stats: {
                totalWins: parseInt(winsResult.rows[0]?.win_count) || 0,
                totalWon: parseInt(winsResult.rows[0]?.total_won) || 0,
            },
        });
    }
    catch (error) {
        console.error('Get lottery status error:', error);
        res.status(500).json({ error: 'Failed to get lottery status' });
    }
});
// ============================================
// GET /api/lucky-wheel/price
// Get current TON price and conversion rates (for frontend display)
// ============================================
router.get('/price', async (req, res) => {
    try {
        const priceData = await (0, tonWallet_js_1.getTonPrice)();
        // If price fetch fails, return error
        if (!priceData) {
            return res.status(503).json({
                error: 'Unable to fetch TON price from TONAPI',
                message: 'Price data temporarily unavailable. Please try again.'
            });
        }
        // Calculate example conversions
        const example100Stars = await (0, tonWallet_js_1.convertStarsToTon)(100);
        const example1000Stars = await (0, tonWallet_js_1.convertStarsToTon)(1000);
        // Handle null conversions
        if (!example100Stars || !example1000Stars) {
            return res.status(503).json({
                error: 'Unable to calculate conversion',
                message: 'Price data temporarily unavailable. Please try again.'
            });
        }
        res.json({
            tonPrice: priceData.tonUsdPrice,
            source: priceData.source,
            starUsdValue: gameConfig_js_1.STAR_USD_VALUE,
            examples: {
                stars100: {
                    stars: 100,
                    usd: example100Stars.usdValue,
                    ton: example100Stars.tonAmount,
                },
                stars1000: {
                    stars: 1000,
                    usd: example1000Stars.usdValue,
                    ton: example1000Stars.tonAmount,
                },
            },
            message: `1⭐ = $${gameConfig_js_1.STAR_USD_VALUE} | 1 TON = $${priceData.tonUsdPrice.toFixed(2)}`,
        });
    }
    catch (error) {
        console.error('Get price error:', error);
        res.status(500).json({ error: 'Failed to get price data' });
    }
});
// ============================================
// POST /api/lucky-wheel/create-invoice
// Create a Stars payment invoice for lottery entries
// REQUIRES wallet to be connected for payout eligibility
// ============================================
router.post('/create-invoice', async (req, res) => {
    try {
        const { telegramId, entries = 1 } = req.body;
        if (!telegramId) {
            return res.status(400).json({ error: 'Missing telegramId' });
        }
        if (entries < 1 || entries > 10) {
            return res.status(400).json({ error: 'Entries must be between 1 and 10' });
        }
        // ============================================
        // REQUIRE WALLET TO BE CONNECTED
        // User must have a TON wallet to receive winnings
        // ============================================
        const walletCheck = await (0, index_js_1.query)(`
      SELECT ton_wallet_address FROM players WHERE telegram_id = $1
    `, [telegramId]);
        const hasWallet = walletCheck.rows[0]?.ton_wallet_address;
        if (!hasWallet) {
            return res.status(400).json({
                error: 'Wallet required',
                message: 'Please connect your TON wallet first to receive potential winnings!',
                code: 'WALLET_REQUIRED'
            });
        }
        const totalCost = SPIN_COST_STARS * entries;
        const invoiceId = `lottery_${telegramId}_${entries}_${Date.now()}`;
        // Create invoice link using Telegram Bot API
        const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
        if (!BOT_TOKEN) {
            return res.status(500).json({ error: 'Bot token not configured' });
        }
        const invoicePayload = JSON.stringify({
            type: 'lottery_entry',
            telegramId,
            entries,
            invoiceId,
            timestamp: Date.now(),
        });
        const response = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/createInvoiceLink`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                title: `🦆 Duck Lottery - ${entries} ${entries === 1 ? 'Entry' : 'Entries'}`,
                description: `Enter the Duck Lottery! Winner takes 50%, 30% to conservation, 20% to operations.`,
                payload: invoicePayload,
                currency: 'XTR', // Telegram Stars
                prices: [
                    {
                        label: `${entries} Lottery ${entries === 1 ? 'Entry' : 'Entries'}`,
                        amount: totalCost,
                    },
                ],
                provider_token: '', // Empty for Stars payments
            }),
        });
        const data = await response.json();
        if (!data.ok) {
            console.error('Failed to create invoice:', data);
            return res.status(500).json({ error: data.description || 'Failed to create invoice' });
        }
        res.json({
            success: true,
            invoiceId,
            invoiceLink: data.result, // This is the URL to open with openInvoice
            starsPrice: totalCost,
            entries,
        });
    }
    catch (error) {
        console.error('Error creating lottery invoice:', error);
        res.status(500).json({ error: 'Failed to create invoice' });
    }
});
// ============================================
// POST /api/lucky-wheel/enter
// Enter the current lottery round (called after payment verified)
// ============================================
router.post('/enter', async (req, res) => {
    try {
        const { telegramId, entries = 1 } = req.body;
        if (!telegramId) {
            return res.status(400).json({ error: 'Missing telegramId' });
        }
        if (entries < 1 || entries > 10) {
            return res.status(400).json({ error: 'Entries must be between 1 and 10' });
        }
        const totalCost = SPIN_COST_STARS * entries;
        // Get current active round
        const roundResult = await (0, index_js_1.query)(`
      SELECT id, total_entries, pool_amount, status
      FROM lottery_rounds
      WHERE status = 'active'
      ORDER BY created_at DESC
      LIMIT 1
    `);
        let round = roundResult.rows[0];
        // Create round if none exists
        if (!round) {
            const newRound = await (0, index_js_1.query)(`
        INSERT INTO lottery_rounds (total_entries, pool_amount, status, created_at)
        VALUES (0, 0, 'active', $1)
        RETURNING id, total_entries, pool_amount, status
      `, [Date.now()]);
            round = newRound.rows[0];
        }
        // Add entry (upsert)
        await (0, index_js_1.query)(`
      INSERT INTO lottery_entries (round_id, telegram_id, entry_count, created_at)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (round_id, telegram_id)
      DO UPDATE SET entry_count = lottery_entries.entry_count + $3
    `, [round.id, telegramId, entries, Date.now()]);
        // Update round totals
        // 🔒 CRITICAL: Track NET value (70% of Stars) - what we actually receive after Telegram's 30% cut
        // This ensures we NEVER pay out more than we received from Telegram
        // Example: Player pays 10 Stars → Telegram takes 30% → We receive 7 Stars worth
        // Pool tracks: 7 Stars * 100 = 700 QUACK (not 1000)
        const netStars = totalCost * gameConfig_js_1.TELEGRAM_REVENUE_SHARE; // What we actually receive
        const poolIncrease = Math.floor(netStars * 100); // Convert NET stars to QUACK equivalent
        console.log(`💰 Lottery pool: ${totalCost} Stars paid → ${netStars.toFixed(2)} Stars NET (${gameConfig_js_1.TELEGRAM_REVENUE_SHARE * 100}% after Telegram cut) → ${poolIncrease} QUACK added`);
        await (0, index_js_1.query)(`
      UPDATE lottery_rounds 
      SET total_entries = total_entries + $1, pool_amount = pool_amount + $2
      WHERE id = $3
      RETURNING total_entries, pool_amount
    `, [entries, poolIncrease, round.id]);
        // Get updated round info
        const updatedRound = await (0, index_js_1.query)(`
      SELECT total_entries, pool_amount FROM lottery_rounds WHERE id = $1
    `, [round.id]);
        const totalEntries = parseInt(updatedRound.rows[0].total_entries);
        const poolAmount = parseInt(updatedRound.rows[0].pool_amount);
        console.log(`🎰 Lottery entry: ${telegramId} bought ${entries} entries. Round ${round.id}: ${totalEntries}/${MIN_PLAYERS} entries, Pool: ${poolAmount} QUACK`);
        // No auto-draw here - spin only happens after ready + countdown
        res.json({
            success: true,
            entriesAdded: entries,
            starsCost: totalCost,
            round: {
                totalEntries,
                poolAmount,
                potentialWinnings: Math.floor(poolAmount * (gameConfig_js_1.WINNER_PERCENTAGE / 100)),
                isReady: totalEntries >= MIN_PLAYERS,
            },
        });
    }
    catch (error) {
        console.error('Enter lottery error:', error);
        res.status(500).json({ error: 'Failed to enter lottery' });
    }
});
// ============================================
// POST /api/lucky-wheel/ready
// Mark player as ready to watch the spin
// ============================================
router.post('/ready', async (req, res) => {
    try {
        const { telegramId } = req.body;
        if (!telegramId) {
            return res.status(400).json({ error: 'Missing telegramId' });
        }
        // Get current active round
        const roundResult = await (0, index_js_1.query)(`
      SELECT id, total_entries, pool_amount, status, ready_count
      FROM lottery_rounds
      WHERE status IN ('active', 'countdown')
      ORDER BY created_at DESC
      LIMIT 1
    `);
        const round = roundResult.rows[0];
        if (!round) {
            return res.status(400).json({ error: 'No active lottery round' });
        }
        // Check if player has entered
        const entryResult = await (0, index_js_1.query)(`
      SELECT id, is_ready FROM lottery_entries
      WHERE round_id = $1 AND telegram_id = $2
    `, [round.id, telegramId]);
        if (entryResult.rows.length === 0) {
            return res.status(400).json({ error: 'You must enter the lottery first' });
        }
        const entry = entryResult.rows[0];
        if (entry.is_ready) {
            return res.json({ success: true, message: 'Already marked as ready', alreadyReady: true });
        }
        // Mark player as ready
        await (0, index_js_1.query)(`
      UPDATE lottery_entries SET is_ready = true WHERE id = $1
    `, [entry.id]);
        // Increment ready count on round
        const updatedRound = await (0, index_js_1.query)(`
      UPDATE lottery_rounds 
      SET ready_count = ready_count + 1
      WHERE id = $1
      RETURNING total_entries, ready_count, status
    `, [round.id]);
        const totalEntries = parseInt(updatedRound.rows[0].total_entries);
        const readyCount = parseInt(updatedRound.rows[0].ready_count);
        const currentStatus = updatedRound.rows[0].status;
        const readyPercentage = totalEntries > 0 ? (readyCount / totalEntries) * 100 : 0;
        console.log(`🙋 Player ${telegramId} ready! ${readyCount}/${totalEntries} ready (${readyPercentage.toFixed(1)}%)`);
        // Check if we should start countdown
        let countdownStarted = false;
        let countdownEndsAt = null;
        if (currentStatus === 'active' && totalEntries >= MIN_PLAYERS) {
            // Start countdown if 80% ready OR 40+ ready
            if (readyPercentage >= READY_THRESHOLD || readyCount >= MIN_READY_PLAYERS) {
                const now = Date.now();
                countdownEndsAt = now + (COUNTDOWN_SECONDS * 1000);
                await (0, index_js_1.query)(`
          UPDATE lottery_rounds 
          SET status = 'countdown', countdown_started_at = $1
          WHERE id = $2
        `, [now, round.id]);
                countdownStarted = true;
                console.log(`⏱️ Countdown started! Spin at ${new Date(countdownEndsAt).toISOString()}`);
                // Schedule the draw
                setTimeout(async () => {
                    try {
                        await triggerDraw(round.id);
                    }
                    catch (e) {
                        console.error('Scheduled draw failed:', e);
                    }
                }, COUNTDOWN_SECONDS * 1000);
            }
        }
        res.json({
            success: true,
            message: 'Marked as ready!',
            readyCount,
            totalEntries,
            readyPercentage: readyPercentage.toFixed(1),
            countdownStarted,
            countdownEndsAt,
        });
    }
    catch (error) {
        console.error('Mark ready error:', error);
        res.status(500).json({ error: 'Failed to mark as ready' });
    }
});
// ============================================
// POST /api/lucky-wheel/draw
// Manually trigger draw (admin only or auto when MIN_PLAYERS reached)
// ============================================
router.post('/draw', async (req, res) => {
    try {
        const { roundId, adminKey } = req.body;
        // Only allow admin or automated triggers
        if (adminKey !== process.env.ADMIN_KEY && !req.body.automated) {
            return res.status(403).json({ error: 'Unauthorized' });
        }
        const result = await triggerDraw(roundId);
        res.json(result);
    }
    catch (error) {
        console.error('Draw error:', error);
        res.status(500).json({ error: error.message || 'Failed to execute draw' });
    }
});
// ============================================
// Helper: Trigger lottery draw
// ============================================
async function triggerDraw(roundId) {
    // Get round info
    const roundResult = await (0, index_js_1.query)(`
    SELECT id, total_entries, pool_amount, status
    FROM lottery_rounds
    WHERE id = $1
  `, [roundId]);
    if (roundResult.rows.length === 0) {
        throw new Error('Round not found');
    }
    const round = roundResult.rows[0];
    if (round.status !== 'active') {
        throw new Error('Round is not active');
    }
    if (parseInt(round.total_entries) < MIN_PLAYERS) {
        throw new Error(`Not enough entries. Need ${MIN_PLAYERS}, have ${round.total_entries}`);
    }
    // Get all entries for weighted random selection
    const entriesResult = await (0, index_js_1.query)(`
    SELECT telegram_id, entry_count
    FROM lottery_entries
    WHERE round_id = $1
  `, [roundId]);
    if (entriesResult.rows.length === 0) {
        throw new Error('No entries found');
    }
    // Build weighted selection array
    const weightedPool = [];
    entriesResult.rows.forEach(entry => {
        const count = parseInt(entry.entry_count);
        for (let i = 0; i < count; i++) {
            weightedPool.push(entry.telegram_id);
        }
    });
    // Random selection
    const winnerIndex = Math.floor(Math.random() * weightedPool.length);
    const winnerId = weightedPool[winnerIndex];
    // Calculate winnings (50/30/20 split)
    const poolAmount = parseInt(round.pool_amount);
    const winnerAmount = Math.floor(poolAmount * (gameConfig_js_1.WINNER_PERCENTAGE / 100));
    const conservationAmount = Math.floor(poolAmount * (gameConfig_js_1.CONSERVATION_PERCENTAGE / 100));
    const businessAmount = poolAmount - winnerAmount - conservationAmount;
    // Update round as completed
    await (0, index_js_1.query)(`
    UPDATE lottery_rounds
    SET 
      status = 'completed',
      winner_telegram_id = $1,
      winner_amount = $2,
      house_amount = $3,
      completed_at = $4
    WHERE id = $5
  `, [winnerId, winnerAmount, businessAmount + conservationAmount, Date.now(), roundId]);
    // Add winnings to winner's balance
    await (0, index_js_1.query)(`
    UPDATE players
    SET 
      quack_balance = quack_balance + $1,
      total_earned = total_earned + $1
    WHERE telegram_id = $2
  `, [winnerAmount, winnerId]);
    // Conservation portion goes to conservation fund
    await (0, index_js_1.query)(`
    UPDATE conservation_fund 
    SET total_usd = total_usd + $1, last_updated = $2
    WHERE id = 1
  `, [conservationAmount * 0.01, Date.now()]); // Convert to USD estimate
    // Business portion goes to business revenue
    await (0, index_js_1.query)(`
    INSERT INTO payout_pool (source, amount, created_at)
    VALUES ('lottery', $1, $2)
  `, [businessAmount, Date.now()]);
    console.log(`🎰 Lottery prize split: Winner ${winnerAmount} (50%), Conservation ${conservationAmount} (30%), Business ${businessAmount} (20%)`);
    // Get winner info including wallet address
    const winnerResult = await (0, index_js_1.query)(`
    SELECT username, ton_wallet_address FROM players WHERE telegram_id = $1
  `, [winnerId]);
    const winnerUsername = winnerResult.rows[0]?.username || `Duck${winnerId.slice(0, 6)}`;
    const winnerWallet = winnerResult.rows[0]?.ton_wallet_address;
    // ============================================
    // INSTANT TON PAYOUT TO WINNER!
    // ============================================
    let tonPayout = {
        enabled: (0, tonWallet_js_1.isInstantPayoutEnabled)(),
        sent: false,
        txHash: null,
        tonAmount: null,
        error: null,
    };
    if (tonPayout.enabled && winnerWallet) {
        try {
            // Convert Stars winnings to TON and send instantly
            // Pool is in QUACK (1 star = 100 QUACK), so convert back
            const starsWon = Math.floor(winnerAmount / 100); // Convert QUACK back to Stars
            const result = await tonWallet_js_1.default.sendLotteryWinnings(winnerWallet, starsWon, roundId);
            if (result.success) {
                tonPayout.sent = true;
                tonPayout.txHash = result.txHash || null;
                tonPayout.tonAmount = result.amount || null;
                console.log(`💰 INSTANT PAYOUT: Sent ${result.amount} TON to ${winnerWallet}`);
                // Record the COMPLETED payout
                await (0, index_js_1.query)(`
          INSERT INTO payouts (telegram_id, amount_stars, ton_wallet_address, status, payout_type, created_at)
          VALUES ($1, $2, $3, 'completed', 'lottery', $4)
        `, [winnerId, starsWon, winnerWallet, Date.now()]);
            }
            else {
                tonPayout.error = result.error || 'Unknown error';
                console.error(`❌ Payout failed: ${result.error}`);
                // ============================================
                // QUEUE FOR AUTO-RETRY: Create pending payout
                // The auto-retry system will pick this up
                // ============================================
                await (0, index_js_1.query)(`
          INSERT INTO payouts (telegram_id, amount_stars, ton_wallet_address, status, payout_type, error_message, round_id, created_at)
          VALUES ($1, $2, $3, 'pending', 'lottery', $4, $5, $6)
        `, [winnerId, starsWon, winnerWallet, result.error, roundId, Date.now()]);
                console.log(`📋 Payout queued for auto-retry: ${starsWon} stars to ${winnerWallet}`);
            }
        }
        catch (e) {
            tonPayout.error = e.message;
            console.error(`❌ Payout exception:`, e);
            // Queue for retry even on exception
            const starsWon = Math.floor(winnerAmount / 100);
            await (0, index_js_1.query)(`
        INSERT INTO payouts (telegram_id, amount_stars, ton_wallet_address, status, payout_type, error_message, round_id, created_at)
        VALUES ($1, $2, $3, 'pending', 'lottery', $4, $5, $6)
      `, [winnerId, starsWon, winnerWallet, e.message, roundId, Date.now()]);
            console.log(`📋 Payout queued for auto-retry after exception`);
        }
    }
    else if (!winnerWallet) {
        tonPayout.error = 'Winner has no wallet connected';
        console.log(`⚠️ Winner ${winnerId} has no TON wallet - THIS SHOULD NOT HAPPEN (wallet required to enter)`);
        // Still queue it - they might add wallet later
        const starsWon = Math.floor(winnerAmount / 100);
        await (0, index_js_1.query)(`
      INSERT INTO payouts (telegram_id, amount_stars, ton_wallet_address, status, payout_type, error_message, round_id, created_at)
      VALUES ($1, $2, $3, 'pending', 'lottery', $4, $5, $6)
    `, [winnerId, starsWon, null, 'No wallet connected', roundId, Date.now()]);
    }
    // Create new round
    await (0, index_js_1.query)(`
    INSERT INTO lottery_rounds (total_entries, pool_amount, status, created_at)
    VALUES (0, 0, 'active', $1)
  `, [Date.now()]);
    console.log(`🎉 LOTTERY WINNER: ${winnerUsername} (${winnerId}) won ${winnerAmount} QUACK from pool of ${poolAmount}!`);
    if (tonPayout.sent) {
        console.log(`💰 TON sent: ${tonPayout.tonAmount} TON to ${winnerWallet}`);
    }
    return {
        success: true,
        winner: {
            telegramId: winnerId,
            username: winnerUsername,
            amount: winnerAmount,
            walletAddress: winnerWallet || null,
        },
        payout: tonPayout,
        round: {
            id: roundId,
            poolAmount,
            winnerAmount,
            conservationAmount,
            businessAmount,
            totalEntries: parseInt(round.total_entries),
        },
    };
}
// ============================================
// GET /api/lucky-wheel/history
// Get recent lottery winners
// ============================================
router.get('/history', async (_req, res) => {
    try {
        const result = await (0, index_js_1.query)(`
      SELECT 
        lr.id,
        lr.pool_amount,
        lr.winner_telegram_id,
        lr.winner_amount,
        lr.total_entries,
        lr.completed_at,
        p.username as winner_username
      FROM lottery_rounds lr
      LEFT JOIN players p ON p.telegram_id = lr.winner_telegram_id
      WHERE lr.status = 'completed'
      ORDER BY lr.completed_at DESC
      LIMIT 20
    `);
        res.json({
            success: true,
            history: result.rows.map(r => ({
                roundId: r.id,
                poolAmount: parseInt(r.pool_amount),
                winnerAmount: parseInt(r.winner_amount),
                totalEntries: parseInt(r.total_entries),
                completedAt: parseInt(r.completed_at),
                winner: {
                    telegramId: r.winner_telegram_id,
                    username: r.winner_username || `Duck${r.winner_telegram_id?.slice(0, 6)}`,
                },
            })),
        });
    }
    catch (error) {
        console.error('Get lottery history error:', error);
        res.status(500).json({ error: 'Failed to get lottery history' });
    }
});
// ============================================
// GET /api/lucky-wheel/wallet-status
// Get game wallet status (admin only)
// ============================================
router.get('/wallet-status', async (req, res) => {
    try {
        const { adminKey } = req.query;
        if (adminKey !== process.env.ADMIN_KEY) {
            return res.status(403).json({ error: 'Unauthorized' });
        }
        const enabled = (0, tonWallet_js_1.isInstantPayoutEnabled)();
        if (!enabled) {
            return res.json({
                success: true,
                enabled: false,
                message: 'TON_WALLET_MNEMONIC not configured - instant payouts disabled',
            });
        }
        const walletAddress = await tonWallet_js_1.default.getWalletAddress();
        const balance = await tonWallet_js_1.default.getBalance();
        res.json({
            success: true,
            enabled: true,
            wallet: {
                address: walletAddress,
                balance: balance.balanceTon,
                balanceNano: balance.balance,
            },
            network: process.env.TON_NETWORK === 'mainnet' ? 'mainnet' : 'testnet',
            starsToTonRate: parseFloat(process.env.STARS_TO_TON_RATE || '0.004'),
        });
    }
    catch (error) {
        console.error('Wallet status error:', error);
        res.status(500).json({ error: error.message || 'Failed to get wallet status' });
    }
});
exports.default = router;
//# sourceMappingURL=luckyWheel.js.map