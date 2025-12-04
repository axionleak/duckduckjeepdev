// Duck Duck Jeep - Player Store (Shared State)
// This provides a central store for player data that can be accessed by both routes and bot

import { v4 as uuidv4 } from 'uuid';

export interface Player {
  id: string;
  telegramId: string;
  username: string;
  quackBalance: number;
  totalEarned: number;
  totalSpentStars: number;
  energy: number;
  maxEnergy: number;
  energyRegenRate: number;
  lastEnergyUpdate: number;
  passiveIncomeRate: number;
  lastPassiveCollection: number;
  selectedDuckId: string;
  selectedJeepId: string;
  selectedTrackId: string;
  referralCode: string;
  referredBy: string | null;
  referralCount: number;
  referralEarnings: number;
  createdAt: number;
  lastActive: number;
  ducks: Record<string, any>;
  jeep: {
    engineLevel: number;
    suspensionLevel: number;
    tiresLevel: number;
    armorLevel: number;
    liftKit: boolean;
    winch: boolean;
    lightBar: boolean;
  };
  tracks: Record<string, any>;
  // Premium & Boost status
  premium: {
    active: boolean;
    expiresAt: number | null;
    isLifetime: boolean;
  };
  boost: {
    active: boolean;
    multiplier: number;
    expiresAt: number | null;
  };
  purchases: Array<{
    itemId: string;
    starsSpent: number;
    timestamp: number;
    telegramPaymentId: string;
  }>;
}

// In-memory storage (replace with database in production)
const players = new Map<string, Player>();

// Get player by Telegram ID
export function getPlayerByTelegramId(telegramId: string | number): Player | undefined {
  const playerId = `player_${telegramId}`;
  return players.get(playerId);
}

// Get player by player ID
export function getPlayer(playerId: string): Player | undefined {
  return players.get(playerId);
}

// Create or get player
export function getOrCreatePlayer(telegramId: string | number, username?: string, referralCode?: string): Player {
  const playerId = `player_${telegramId}`;
  let player = players.get(playerId);

  if (!player) {
    player = {
      id: playerId,
      telegramId: String(telegramId),
      username: username || `Player${telegramId}`,
      quackBalance: 100,
      totalEarned: 100,
      totalSpentStars: 0,
      energy: 1000,
      maxEnergy: 1000,
      energyRegenRate: 1,
      lastEnergyUpdate: Date.now(),
      passiveIncomeRate: 0,
      lastPassiveCollection: Date.now(),
      selectedDuckId: 'snowbird',
      selectedJeepId: 'starter',
      selectedTrackId: 'moab',
      referralCode: uuidv4().substring(0, 8).toUpperCase(),
      referredBy: referralCode || null,
      referralCount: 0,
      referralEarnings: 0,
      createdAt: Date.now(),
      lastActive: Date.now(),
      ducks: {},
      jeep: {
        engineLevel: 1,
        suspensionLevel: 1,
        tiresLevel: 1,
        armorLevel: 1,
        liftKit: false,
        winch: false,
        lightBar: false,
      },
      tracks: {},
      premium: {
        active: false,
        expiresAt: null,
        isLifetime: false,
      },
      boost: {
        active: false,
        multiplier: 1,
        expiresAt: null,
      },
      purchases: [],
    };

    players.set(playerId, player);

    // Handle referral bonus
    if (referralCode) {
      const referrer = Array.from(players.values()).find(p => p.referralCode === referralCode);
      if (referrer) {
        referrer.referralCount += 1;
        referrer.quackBalance += 500;
        referrer.referralEarnings += 500;
        player.quackBalance += 500;
        player.totalEarned += 500;
      }
    }

    console.log(`🦆 New player created: ${player.username} (${telegramId})`);
  }

  return player;
}

// Update player
export function updatePlayer(playerId: string, updates: Partial<Player>): Player | undefined {
  const player = players.get(playerId);
  if (player) {
    Object.assign(player, updates);
    players.set(playerId, player);
  }
  return player;
}

// Add coins to player
export function addCoins(telegramId: string | number, amount: number, starsSpent: number, paymentId: string): Player | undefined {
  const player = getOrCreatePlayer(telegramId);
  
  player.quackBalance += amount;
  player.totalEarned += amount;
  player.totalSpentStars += starsSpent;
  player.purchases.push({
    itemId: `coins_${amount}`,
    starsSpent,
    timestamp: Date.now(),
    telegramPaymentId: paymentId,
  });

  console.log(`💰 Added ${amount} coins to player ${telegramId}. New balance: ${player.quackBalance}`);
  return player;
}

// Activate boost for player
export function activateBoost(telegramId: string | number, multiplier: number, durationMs: number, starsSpent: number, paymentId: string): Player | undefined {
  const player = getOrCreatePlayer(telegramId);
  
  player.boost = {
    active: true,
    multiplier,
    expiresAt: Date.now() + durationMs,
  };
  player.totalSpentStars += starsSpent;
  player.purchases.push({
    itemId: `boost_${multiplier}x`,
    starsSpent,
    timestamp: Date.now(),
    telegramPaymentId: paymentId,
  });

  console.log(`⚡ Activated ${multiplier}x boost for player ${telegramId} until ${new Date(player.boost.expiresAt!).toISOString()}`);
  return player;
}

// Activate premium for player
export function activatePremium(telegramId: string | number, days: number, starsSpent: number, paymentId: string): Player | undefined {
  const player = getOrCreatePlayer(telegramId);
  
  const isLifetime = days >= 36500;
  player.premium = {
    active: true,
    expiresAt: isLifetime ? null : Date.now() + days * 24 * 60 * 60 * 1000,
    isLifetime,
  };
  player.totalSpentStars += starsSpent;
  player.purchases.push({
    itemId: isLifetime ? 'premium_lifetime' : `premium_${days}d`,
    starsSpent,
    timestamp: Date.now(),
    telegramPaymentId: paymentId,
  });

  console.log(`⭐ Activated premium for player ${telegramId}${isLifetime ? ' (LIFETIME)' : ` for ${days} days`}`);
  return player;
}

// Check and update boost/premium status
export function refreshPlayerStatus(player: Player): void {
  const now = Date.now();
  
  // Check boost expiry
  if (player.boost.active && player.boost.expiresAt && now > player.boost.expiresAt) {
    player.boost = { active: false, multiplier: 1, expiresAt: null };
    console.log(`⚡ Boost expired for player ${player.telegramId}`);
  }
  
  // Check premium expiry (unless lifetime)
  if (player.premium.active && !player.premium.isLifetime && player.premium.expiresAt && now > player.premium.expiresAt) {
    player.premium = { active: false, expiresAt: null, isLifetime: false };
    console.log(`⭐ Premium expired for player ${player.telegramId}`);
  }
}

// Get all players (for leaderboard etc)
export function getAllPlayers(): Player[] {
  return Array.from(players.values());
}

// Get player count
export function getPlayerCount(): number {
  return players.size;
}

export default {
  getPlayerByTelegramId,
  getPlayer,
  getOrCreatePlayer,
  updatePlayer,
  addCoins,
  activateBoost,
  activatePremium,
  refreshPlayerStatus,
  getAllPlayers,
  getPlayerCount,
};
