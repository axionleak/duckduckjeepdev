"use strict";
// Duck Duck Jeep - Leaderboard Routes (Database-backed)
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const index_js_1 = require("../db/index.js");
const router = (0, express_1.Router)();
// Rank thresholds
const RANKS = [
    { name: 'Diamond Duck', minQuack: 10000000, icon: '💎' },
    { name: 'Platinum Duck', minQuack: 1000000, icon: '🌟' },
    { name: 'Gold Duck', minQuack: 100000, icon: '🥇' },
    { name: 'Silver Duck', minQuack: 10000, icon: '🥈' },
    { name: 'Bronze Duckling', minQuack: 0, icon: '🥉' }
];
// Weekly prizes for top players
const WEEKLY_PRIZES = [
    { rank: 1, coins: 50000000, quack: 100000, title: '🏆 Champion Duck' },
    { rank: 2, coins: 25000000, quack: 50000, title: '🥈 Elite Duck' },
    { rank: 3, coins: 10000000, quack: 25000, title: '🥉 Master Duck' },
    { rank: 5, coins: 5000000, quack: 10000, title: 'Top 5' },
    { rank: 10, coins: 2500000, quack: 5000, title: 'Top 10' },
    { rank: 25, coins: 1000000, quack: 2000, title: 'Top 25' },
    { rank: 50, coins: 500000, quack: 1000, title: 'Top 50' },
    { rank: 100, coins: 250000, quack: 500, title: 'Top 100' },
];
function calculateRank(quack) {
    for (const rank of RANKS) {
        if (quack >= rank.minQuack) {
            return { name: rank.name, icon: rank.icon };
        }
    }
    return { name: 'Bronze Duckling', icon: '🥉' };
}
// GET /api/leaderboard/global - Get global leaderboard from database
// Uses total_taps for fair competition (bonuses don't count)
router.get('/global', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 100;
        const offset = parseInt(req.query.offset) || 0;
        const result = await (0, index_js_1.query)(`
      SELECT 
        id, telegram_id, username, quack_balance, 
        total_taps, total_earned, selected_duck_id, last_active
      FROM players 
      ORDER BY total_taps DESC 
      LIMIT $1 OFFSET $2
    `, [limit, offset]);
        const leaderboard = result.rows.map((row, index) => {
            const totalTaps = parseInt(row.total_taps) || 0;
            const rank = calculateRank(totalTaps);
            return {
                position: index + 1 + offset,
                playerId: row.id,
                telegramId: row.telegram_id,
                username: row.username || `Duck${row.telegram_id?.slice(0, 6)}`,
                totalQuack: totalTaps, // For display purposes
                totalTaps,
                rank: rank.name,
                rankIcon: rank.icon,
                duck: row.selected_duck_id || 'snowbird',
            };
        });
        // Get total count
        const countResult = await (0, index_js_1.query)('SELECT COUNT(*) FROM players');
        const total = parseInt(countResult.rows[0]?.count) || 0;
        res.json({
            success: true,
            leaderboard,
            total,
        });
    }
    catch (error) {
        console.error('Leaderboard error:', error);
        res.status(500).json({ error: 'Failed to get leaderboard' });
    }
});
// GET /api/leaderboard/player/:telegramId - Get player's rank
router.get('/player/:telegramId', async (req, res) => {
    try {
        const { telegramId } = req.params;
        // Get player's position using a subquery (ranked by total_taps)
        const result = await (0, index_js_1.query)(`
      WITH ranked AS (
        SELECT 
          telegram_id, username, total_taps, quack_balance,
          ROW_NUMBER() OVER (ORDER BY total_taps DESC) as position
        FROM players
      )
      SELECT * FROM ranked WHERE telegram_id = $1
    `, [telegramId]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Player not found' });
        }
        const player = result.rows[0];
        const position = parseInt(player.position);
        const totalTaps = parseInt(player.total_taps) || 0;
        const rank = calculateRank(totalTaps);
        // Get nearby players
        const nearbyResult = await (0, index_js_1.query)(`
      WITH ranked AS (
        SELECT 
          telegram_id, username, total_taps, selected_duck_id,
          ROW_NUMBER() OVER (ORDER BY total_taps DESC) as position
        FROM players
      )
      SELECT * FROM ranked 
      WHERE position BETWEEN $1 AND $2
      ORDER BY position
    `, [Math.max(1, position - 2), position + 2]);
        const nearbyPlayers = nearbyResult.rows.map(row => ({
            position: parseInt(row.position),
            username: row.username,
            totalQuack: parseInt(row.total_taps) || 0,
            totalTaps: parseInt(row.total_taps) || 0,
            duck: row.selected_duck_id || 'snowbird',
            isCurrentUser: row.telegram_id === telegramId,
        }));
        res.json({
            success: true,
            player: {
                position,
                username: player.username,
                totalQuack: totalTaps,
                totalTaps,
                rank: rank.name,
                rankIcon: rank.icon,
            },
            nearbyPlayers,
        });
    }
    catch (error) {
        console.error('Get player rank error:', error);
        res.status(500).json({ error: 'Failed to get player rank' });
    }
});
// GET /api/leaderboard/weekly - Get weekly leaderboard
router.get('/weekly', async (req, res) => {
    try {
        const result = await (0, index_js_1.query)(`
      SELECT 
        id, telegram_id, username, total_earned, 
        selected_duck_id
      FROM players 
      ORDER BY total_earned DESC 
      LIMIT 100
    `);
        const leaderboard = result.rows.map((row, index) => {
            const weeklyEarned = parseInt(row.total_earned) || 0;
            const rank = calculateRank(weeklyEarned);
            return {
                position: index + 1,
                playerId: row.id,
                username: row.username,
                weeklyEarned,
                rank: rank.name,
                duck: row.selected_duck_id || 'snowbird',
            };
        });
        // Calculate time until Sunday midnight UTC
        const now = new Date();
        const dayOfWeek = now.getUTCDay();
        const daysUntilSunday = dayOfWeek === 0 ? 0 : 7 - dayOfWeek;
        const sunday = new Date(now);
        sunday.setUTCDate(now.getUTCDate() + daysUntilSunday);
        sunday.setUTCHours(23, 59, 59, 999);
        const resetsIn = sunday.getTime() - now.getTime();
        res.json({
            success: true,
            leaderboard,
            prizes: WEEKLY_PRIZES,
            resetsIn,
        });
    }
    catch (error) {
        console.error('Weekly leaderboard error:', error);
        res.status(500).json({ error: 'Failed to get weekly leaderboard' });
    }
});
// GET /api/leaderboard/stats - Get overall game stats
router.get('/stats', async (req, res) => {
    try {
        const statsResult = await (0, index_js_1.query)(`
      SELECT 
        COUNT(*) as total_players,
        SUM(quack_balance) as total_quack,
        SUM(total_earned) as total_mined,
        AVG(quack_balance) as avg_quack
      FROM players
    `);
        const stats = statsResult.rows[0];
        // Get rank distribution
        const rankResult = await (0, index_js_1.query)(`
      SELECT 
        CASE 
          WHEN quack_balance >= 10000000 THEN 'Diamond Duck'
          WHEN quack_balance >= 1000000 THEN 'Platinum Duck'
          WHEN quack_balance >= 100000 THEN 'Gold Duck'
          WHEN quack_balance >= 10000 THEN 'Silver Duck'
          ELSE 'Bronze Duckling'
        END as rank,
        COUNT(*) as count
      FROM players
      GROUP BY rank
    `);
        const rankDistribution = {};
        rankResult.rows.forEach(row => {
            rankDistribution[row.rank] = parseInt(row.count);
        });
        res.json({
            success: true,
            stats: {
                totalPlayers: parseInt(stats.total_players) || 0,
                totalQuack: parseInt(stats.total_quack) || 0,
                totalMined: parseInt(stats.total_mined) || 0,
                averageQuack: Math.floor(parseFloat(stats.avg_quack) || 0),
                rankDistribution,
            },
        });
    }
    catch (error) {
        console.error('Game stats error:', error);
        res.status(500).json({ error: 'Failed to get game stats' });
    }
});
// GET /api/leaderboard/prizes - Get prize information
router.get('/prizes', (_req, res) => {
    const now = new Date();
    // Calculate time until daily reset (midnight UTC)
    const nextMidnight = new Date(now);
    nextMidnight.setUTCHours(24, 0, 0, 0);
    const dailyResetIn = nextMidnight.getTime() - now.getTime();
    // Calculate time until weekly reset (Sunday midnight UTC)
    const dayOfWeek = now.getUTCDay();
    const daysUntilSunday = dayOfWeek === 0 ? 0 : 7 - dayOfWeek;
    const nextSunday = new Date(now);
    nextSunday.setUTCDate(now.getUTCDate() + daysUntilSunday);
    nextSunday.setUTCHours(23, 59, 59, 999);
    const weeklyResetIn = nextSunday.getTime() - now.getTime();
    res.json({
        success: true,
        prizes: {
            weeklyResetIn,
            dailyResetIn,
        },
    });
});
// GET /api/leaderboard/friends/:telegramId - Get friends leaderboard
// Shows the player and all their referrals
router.get('/friends/:telegramId', async (req, res) => {
    try {
        const { telegramId } = req.params;
        // Get the player's referral code
        const playerResult = await (0, index_js_1.query)(`
      SELECT referral_code FROM players WHERE telegram_id = $1
    `, [telegramId]);
        if (playerResult.rows.length === 0) {
            return res.status(404).json({ error: 'Player not found' });
        }
        const referralCode = playerResult.rows[0].referral_code;
        // Get all players who were referred by this user OR the user themselves
        const result = await (0, index_js_1.query)(`
      SELECT 
        telegram_id, username, total_taps, quack_balance, selected_duck_id
      FROM players 
      WHERE referred_by = $1 OR telegram_id = $2
      ORDER BY total_taps DESC
      LIMIT 100
    `, [referralCode, telegramId]);
        const leaderboard = result.rows.map((row, index) => {
            const totalTaps = parseInt(row.total_taps) || 0;
            const rank = calculateRank(totalTaps);
            return {
                position: index + 1,
                telegramId: row.telegram_id,
                username: row.username || `Duck${row.telegram_id?.slice(0, 6)}`,
                totalQuack: totalTaps,
                totalTaps,
                rank: rank.name,
                rankIcon: rank.icon,
                duck: row.selected_duck_id || 'snowbird',
                isCurrentUser: row.telegram_id === telegramId,
            };
        });
        res.json({
            success: true,
            leaderboard,
            total: leaderboard.length,
            message: leaderboard.length <= 1
                ? 'Invite friends to see them on your leaderboard!'
                : null,
        });
    }
    catch (error) {
        console.error('Friends leaderboard error:', error);
        res.status(500).json({ error: 'Failed to get friends leaderboard' });
    }
});
exports.default = router;
//# sourceMappingURL=leaderboard.js.map