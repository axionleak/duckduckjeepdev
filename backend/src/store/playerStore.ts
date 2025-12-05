// Duck Duck Jeep - Player Store (Database-backed)

import { v4 as uuidv4 } from 'uuid';
import { query } from '../db/index.js';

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
  unlockedDucks: string[];
  unlockedTracks: string[];
  duckData: Record<string, any>;
  jeepData: Record<string, any>;
  referralCode: string;
  referredBy: string | null;
  referralCount: number;
  referralEarnings: number;
  createdAt: number;
  lastActive: number;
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
}

// Convert database row to Player object
function rowToPlayer(row: any): Player {
  return {
    id: row.id,
    telegramId: row.telegram_id,
    username: row.username || `Player${row.telegram_id}`,
    quackBalance: parseInt(row.quack_balance) || 0,
    totalEarned: parseInt(row.total_earned) || 0,
    totalSpentStars: parseInt(row.total_spent_stars) || 0,
    energy: parseInt(row.energy) || 1000,
    maxEnergy: parseInt(row.max_energy) || 1000,
    energyRegenRate: parseFloat(row.energy_regen_rate) || 1,
    lastEnergyUpdate: parseInt(row.last_energy_update) || Date.now(),
    passiveIncomeRate: parseFloat(row.passive_income_rate) || 0,
    lastPassiveCollection: parseInt(row.last_passive_collection) || Date.now(),
    selectedDuckId: row.selected_duck_id || 'snowbird',
    selectedJeepId: row.selected_jeep_id || 'starter',
    selectedTrackId: row.selected_track_id || 'moab',
    unlockedDucks: row.unlocked_ducks || ['snowbird'],
    unlockedTracks: row.unlocked_tracks || ['moab'],
    duckData: row.duck_data || {},
    jeepData: row.jeep_data || { engineLevel: 1, suspensionLevel: 1, tiresLevel: 1, armorLevel: 1 },
    referralCode: row.referral_code,
    referredBy: row.referred_by,
    referralCount: parseInt(row.referral_count) || 0,
    referralEarnings: parseInt(row.referral_earnings) || 0,
    createdAt: parseInt(row.created_at) || Date.now(),
    lastActive: parseInt(row.last_active) || Date.now(),
    premium: {
      active: row.premium_active || false,
      expiresAt: row.premium_expires_at ? parseInt(row.premium_expires_at) : null,
      isLifetime: row.premium_is_lifetime || false,
    },
    boost: {
      active: row.boost_active || false,
      multiplier: parseFloat(row.boost_multiplier) || 1,
      expiresAt: row.boost_expires_at ? parseInt(row.boost_expires_at) : null,
    },
  };
}

// Get player by Telegram ID
export async function getPlayerByTelegramId(telegramId: string | number): Promise<Player | null> {
  try {
    const result = await query('SELECT * FROM players WHERE telegram_id = $1', [String(telegramId)]);
    if (result.rows.length === 0) return null;
    return rowToPlayer(result.rows[0]);
  } catch (error) {
    console.error('Error getting player:', error);
    return null;
  }
}

// Get player by player ID
export async function getPlayer(playerId: string): Promise<Player | null> {
  try {
    const result = await query('SELECT * FROM players WHERE id = $1', [playerId]);
    if (result.rows.length === 0) return null;
    return rowToPlayer(result.rows[0]);
  } catch (error) {
    console.error('Error getting player:', error);
    return null;
  }
}

// Create or get player
export async function getOrCreatePlayer(telegramId: string | number, username?: string, referralCode?: string): Promise<Player> {
  const tid = String(telegramId);
  
  // Try to get existing player
  let player = await getPlayerByTelegramId(tid);
  if (player) {
    // Update last active
    await query('UPDATE players SET last_active = $1 WHERE telegram_id = $2', [Date.now(), tid]);
    player.lastActive = Date.now();
    return player;
  }

  // Create new player
  const playerId = `player_${tid}`;
  const refCode = uuidv4().substring(0, 8).toUpperCase();
  const now = Date.now();

  try {
    await query(`
      INSERT INTO players (
        id, telegram_id, username, quack_balance, total_earned, total_spent_stars,
        energy, max_energy, energy_regen_rate, last_energy_update,
        passive_income_rate, last_passive_collection,
        selected_duck_id, selected_jeep_id, selected_track_id,
        referral_code, referred_by, referral_count, referral_earnings,
        premium_active, premium_expires_at, premium_is_lifetime,
        boost_active, boost_multiplier, boost_expires_at,
        created_at, last_active
      ) VALUES (
        $1, $2, $3, 100, 100, 0,
        1000, 1000, 1, $4,
        0, $4,
        'snowbird', 'starter', 'moab',
        $5, $6, 0, 0,
        false, NULL, false,
        false, 1, NULL,
        $4, $4
      )
    `, [playerId, tid, username || `Player${tid}`, now, refCode, referralCode || null]);

    console.log(`🦆 New player created: ${username || tid} (${tid})`);

    // Handle referral bonus
    if (referralCode) {
      const referrer = await query('SELECT * FROM players WHERE referral_code = $1', [referralCode]);
      if (referrer.rows.length > 0) {
        const referrerId = referrer.rows[0].id;
        await query(`
          UPDATE players SET 
            referral_count = referral_count + 1,
            quack_balance = quack_balance + 500,
            referral_earnings = referral_earnings + 500
          WHERE id = $1
        `, [referrerId]);
        await query(`
          UPDATE players SET quack_balance = quack_balance + 500, total_earned = total_earned + 500
          WHERE telegram_id = $1
        `, [tid]);
      }
    }

    return (await getPlayerByTelegramId(tid))!;
  } catch (error) {
    console.error('Error creating player:', error);
    throw error;
  }
}

// Add coins to player
export async function addCoins(telegramId: string | number, amount: number, starsSpent: number, paymentId: string): Promise<Player | null> {
  const tid = String(telegramId);
  
  try {
    const player = await getOrCreatePlayer(tid);
    
    await query(`
      UPDATE players SET 
        quack_balance = quack_balance + $1,
        total_earned = total_earned + $1,
        total_spent_stars = total_spent_stars + $2
      WHERE telegram_id = $3
    `, [amount, starsSpent, tid]);

    await query(`
      INSERT INTO purchases (player_id, telegram_id, item_id, stars_spent, telegram_payment_id, created_at)
      VALUES ($1, $2, $3, $4, $5, $6)
    `, [player.id, tid, `coins_${amount}`, starsSpent, paymentId, Date.now()]);

    console.log(`💰 Added ${amount} coins to player ${tid}. Stars spent: ${starsSpent}`);
    
    return await getPlayerByTelegramId(tid);
  } catch (error) {
    console.error('Error adding coins:', error);
    return null;
  }
}

// Activate boost for player
export async function activateBoost(telegramId: string | number, multiplier: number, durationMs: number, starsSpent: number, paymentId: string): Promise<Player | null> {
  const tid = String(telegramId);
  const expiresAt = Date.now() + durationMs;
  
  try {
    const player = await getOrCreatePlayer(tid);
    
    await query(`
      UPDATE players SET 
        boost_active = true,
        boost_multiplier = $1,
        boost_expires_at = $2,
        total_spent_stars = total_spent_stars + $3
      WHERE telegram_id = $4
    `, [multiplier, expiresAt, starsSpent, tid]);

    await query(`
      INSERT INTO purchases (player_id, telegram_id, item_id, stars_spent, telegram_payment_id, created_at)
      VALUES ($1, $2, $3, $4, $5, $6)
    `, [player.id, tid, `boost_${multiplier}x`, starsSpent, paymentId, Date.now()]);

    console.log(`⚡ Activated ${multiplier}x boost for player ${tid}`);
    
    return await getPlayerByTelegramId(tid);
  } catch (error) {
    console.error('Error activating boost:', error);
    return null;
  }
}

// Activate premium for player
export async function activatePremium(telegramId: string | number, days: number, starsSpent: number, paymentId: string): Promise<Player | null> {
  const tid = String(telegramId);
  const isLifetime = days >= 36500;
  const expiresAt = isLifetime ? null : Date.now() + days * 24 * 60 * 60 * 1000;
  
  try {
    const player = await getOrCreatePlayer(tid);
    
    await query(`
      UPDATE players SET 
        premium_active = true,
        premium_expires_at = $1,
        premium_is_lifetime = $2,
        total_spent_stars = total_spent_stars + $3
      WHERE telegram_id = $4
    `, [expiresAt, isLifetime, starsSpent, tid]);

    await query(`
      INSERT INTO purchases (player_id, telegram_id, item_id, stars_spent, telegram_payment_id, created_at)
      VALUES ($1, $2, $3, $4, $5, $6)
    `, [player.id, tid, isLifetime ? 'premium_lifetime' : `premium_${days}d`, starsSpent, paymentId, Date.now()]);

    console.log(`⭐ Activated premium for player ${tid}${isLifetime ? ' (LIFETIME)' : ''}`);
    
    return await getPlayerByTelegramId(tid);
  } catch (error) {
    console.error('Error activating premium:', error);
    return null;
  }
}

// Get all players (for leaderboard)
export async function getAllPlayers(): Promise<Player[]> {
  try {
    const result = await query('SELECT * FROM players ORDER BY quack_balance DESC LIMIT 100');
    return result.rows.map(rowToPlayer);
  } catch (error) {
    console.error('Error getting all players:', error);
    return [];
  }
}

// Get player count
export async function getPlayerCount(): Promise<number> {
  try {
    const result = await query('SELECT COUNT(*) as count FROM players');
    return parseInt(result.rows[0].count) || 0;
  } catch (error) {
    console.error('Error getting player count:', error);
    return 0;
  }
}

export default {
  getPlayerByTelegramId,
  getPlayer,
  getOrCreatePlayer,
  addCoins,
  activateBoost,
  activatePremium,
  getAllPlayers,
  getPlayerCount,
};
