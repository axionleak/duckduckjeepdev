"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const router = (0, express_1.Router)();
const leaderboardData = new Map();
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
    { rank: 4, coins: 5000000, quack: 10000, title: 'Top 5' },
    { rank: 5, coins: 5000000, quack: 10000, title: 'Top 5' },
    { rank: 6, coins: 2500000, quack: 5000, title: 'Top 10' },
    { rank: 7, coins: 2500000, quack: 5000, title: 'Top 10' },
    { rank: 8, coins: 2500000, quack: 5000, title: 'Top 10' },
    { rank: 9, coins: 2500000, quack: 5000, title: 'Top 10' },
    { rank: 10, coins: 2500000, quack: 5000, title: 'Top 10' },
    { rank: 25, coins: 1000000, quack: 2000, title: 'Top 25' },
    { rank: 50, coins: 500000, quack: 1000, title: 'Top 50' },
    { rank: 100, coins: 250000, quack: 500, title: 'Top 100' },
];
// Daily prizes (smaller but more frequent)
const DAILY_PRIZES = [
    { rank: 1, coins: 5000000, quack: 5000 },
    { rank: 2, coins: 2500000, quack: 2500 },
    { rank: 3, coins: 1000000, quack: 1000 },
    { rank: 10, coins: 500000, quack: 500 },
    { rank: 50, coins: 100000, quack: 100 },
];
function calculateRank(quack) {
    for (const rank of RANKS) {
        if (quack >= rank.minQuack) {
            return { name: rank.name, icon: rank.icon };
        }
    }
    return { name: 'Bronze Duckling', icon: '🥉' };
}
// POST /api/leaderboard/update - Update player's leaderboard entry
router.post('/update', (req, res) => {
    try {
        const { playerId, username, totalQuack, totalTaps, duck } = req.body;
        if (!playerId) {
            return res.status(400).json({ error: 'Player ID required' });
        }
        const rank = calculateRank(totalQuack || 0);
        leaderboardData.set(playerId, {
            playerId,
            username: username || `Duck${playerId.slice(0, 6)}`,
            totalQuack: totalQuack || 0,
            totalTaps: totalTaps || 0,
            rank: rank.name,
            duck: duck || 'snowbird',
            lastActive: Date.now()
        });
        res.json({
            success: true,
            rank: rank.name,
            rankIcon: rank.icon
        });
    }
    catch (error) {
        console.error('Leaderboard update error:', error);
        res.status(500).json({ error: 'Failed to update leaderboard' });
    }
});
// GET /api/leaderboard/global - Get global leaderboard
router.get('/global', (req, res) => {
    try {
        const { limit = 100, offset = 0 } = req.query;
        const sorted = Array.from(leaderboardData.values())
            .sort((a, b) => b.totalQuack - a.totalQuack)
            .slice(Number(offset), Number(offset) + Number(limit));
        // Add position to each entry
        const leaderboard = sorted.map((entry, index) => ({
            position: Number(offset) + index + 1,
            ...entry
        }));
        res.json({
            leaderboard,
            totalPlayers: leaderboardData.size,
            updatedAt: Date.now()
        });
    }
    catch (error) {
        console.error('Global leaderboard error:', error);
        res.status(500).json({ error: 'Failed to get leaderboard' });
    }
});
// GET /api/leaderboard/rank/:playerId - Get player's rank
router.get('/rank/:playerId', (req, res) => {
    try {
        const { playerId } = req.params;
        const sorted = Array.from(leaderboardData.values())
            .sort((a, b) => b.totalQuack - a.totalQuack);
        const position = sorted.findIndex(e => e.playerId === playerId) + 1;
        const player = leaderboardData.get(playerId);
        if (!player) {
            return res.json({
                position: 0,
                rank: 'Bronze Duckling',
                totalPlayers: leaderboardData.size,
                message: 'Player not found in leaderboard'
            });
        }
        // Get nearby players
        const startIdx = Math.max(0, position - 3);
        const nearby = sorted.slice(startIdx, startIdx + 5).map((entry, idx) => ({
            position: startIdx + idx + 1,
            ...entry
        }));
        res.json({
            position,
            rank: player.rank,
            totalQuack: player.totalQuack,
            totalTaps: player.totalTaps,
            totalPlayers: leaderboardData.size,
            nearbyPlayers: nearby
        });
    }
    catch (error) {
        console.error('Player rank error:', error);
        res.status(500).json({ error: 'Failed to get player rank' });
    }
});
// GET /api/leaderboard/top/:category - Get top players by category
router.get('/top/:category', (req, res) => {
    try {
        const { category } = req.params;
        const { limit = 10 } = req.query;
        let sorted;
        switch (category) {
            case 'taps':
                sorted = Array.from(leaderboardData.values())
                    .sort((a, b) => b.totalTaps - a.totalTaps);
                break;
            case 'quack':
            default:
                sorted = Array.from(leaderboardData.values())
                    .sort((a, b) => b.totalQuack - a.totalQuack);
        }
        const top = sorted.slice(0, Number(limit)).map((entry, index) => ({
            position: index + 1,
            ...entry
        }));
        res.json({
            category,
            leaderboard: top,
            totalPlayers: leaderboardData.size
        });
    }
    catch (error) {
        console.error('Top players error:', error);
        res.status(500).json({ error: 'Failed to get top players' });
    }
});
// GET /api/leaderboard/stats - Get overall game stats
router.get('/stats', (req, res) => {
    try {
        const players = Array.from(leaderboardData.values());
        const totalQuack = players.reduce((sum, p) => sum + p.totalQuack, 0);
        const totalTaps = players.reduce((sum, p) => sum + p.totalTaps, 0);
        // Count ranks
        const rankCounts = {};
        for (const player of players) {
            rankCounts[player.rank] = (rankCounts[player.rank] || 0) + 1;
        }
        // Count ducks
        const duckCounts = {};
        for (const player of players) {
            duckCounts[player.duck] = (duckCounts[player.duck] || 0) + 1;
        }
        res.json({
            totalPlayers: players.length,
            totalQuackMined: totalQuack,
            totalTaps,
            averageQuack: players.length ? Math.floor(totalQuack / players.length) : 0,
            rankDistribution: rankCounts,
            popularDucks: Object.entries(duckCounts)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 5)
                .map(([duck, count]) => ({ duck, count })),
            updatedAt: Date.now()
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
    const daysUntilSunday = 7 - dayOfWeek;
    const nextSunday = new Date(now);
    nextSunday.setUTCDate(now.getUTCDate() + daysUntilSunday);
    nextSunday.setUTCHours(23, 59, 59, 999);
    const weeklyResetIn = nextSunday.getTime() - now.getTime();
    res.json({
        success: true,
        data: {
            weekly: {
                prizes: WEEKLY_PRIZES,
                endsAt: nextSunday.toISOString(),
                endsIn: weeklyResetIn,
            },
            daily: {
                prizes: DAILY_PRIZES,
                endsAt: nextMidnight.toISOString(),
                endsIn: dailyResetIn,
            },
            totalPrizePool: {
                weekly: {
                    coins: WEEKLY_PRIZES.reduce((sum, p) => sum + p.coins, 0),
                    quack: WEEKLY_PRIZES.reduce((sum, p) => sum + p.quack, 0),
                },
                daily: {
                    coins: DAILY_PRIZES.reduce((sum, p) => sum + p.coins, 0),
                    quack: DAILY_PRIZES.reduce((sum, p) => sum + p.quack, 0),
                },
            },
        },
    });
});
// GET /api/leaderboard/player/:playerId/prizes - Get player's potential prizes
router.get('/player/:playerId/prizes', (req, res) => {
    const { playerId } = req.params;
    const sorted = Array.from(leaderboardData.values())
        .sort((a, b) => b.totalQuack - a.totalQuack);
    const position = sorted.findIndex(e => e.playerId === playerId) + 1;
    if (position === 0) {
        return res.json({
            success: true,
            data: {
                position: null,
                weeklyPrize: null,
                dailyPrize: null,
                nextPrizeAt: WEEKLY_PRIZES[WEEKLY_PRIZES.length - 1].rank,
            },
        });
    }
    // Find applicable prizes
    const weeklyPrize = WEEKLY_PRIZES.find(p => position <= p.rank);
    const dailyPrize = DAILY_PRIZES.find(p => position <= p.rank);
    // Find next prize tier
    const nextWeeklyPrize = WEEKLY_PRIZES.slice().reverse().find(p => p.rank < position);
    res.json({
        success: true,
        data: {
            position,
            weeklyPrize: weeklyPrize || null,
            dailyPrize: dailyPrize || null,
            nextPrizeAt: nextWeeklyPrize?.rank || null,
            coinsToNextPrize: nextWeeklyPrize
                ? (sorted[nextWeeklyPrize.rank - 1]?.totalQuack || 0) - (sorted[position - 1]?.totalQuack || 0)
                : null,
        },
    });
});
exports.default = router;
//# sourceMappingURL=leaderboard.js.map