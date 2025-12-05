"use strict";
// Duck Duck Jeep - Airdrop Routes (Database-backed)
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const index_js_1 = require("../db/index.js");
const router = (0, express_1.Router)();
// Airdrop tiers based on activity
const AIRDROP_TIERS = {
    diamond: { minPoints: 100000, multiplier: 5, name: 'Diamond Duck', icon: '💎' },
    platinum: { minPoints: 50000, multiplier: 3, name: 'Platinum Duck', icon: '🌟' },
    gold: { minPoints: 25000, multiplier: 2, name: 'Gold Duck', icon: '🥇' },
    silver: { minPoints: 10000, multiplier: 1.5, name: 'Silver Duck', icon: '🥈' },
    bronze: { minPoints: 0, multiplier: 1, name: 'Bronze Duckling', icon: '🥉' },
};
// Points calculation weights
const POINT_WEIGHTS = {
    totalEarned: 0.001, // 1 point per 1000 quack earned
    tasksCompleted: 100, // 100 points per task
    referrals: 500, // 500 points per referral
    daysActive: 50, // 50 points per day played
    premium: 2000, // 2000 bonus for premium
};
function calculateTier(points) {
    for (const [tier, data] of Object.entries(AIRDROP_TIERS)) {
        if (points >= data.minPoints) {
            return { tier, data };
        }
    }
    return { tier: 'bronze', data: AIRDROP_TIERS.bronze };
}
// GET /api/airdrop/:telegramId - Get airdrop eligibility
router.get('/:telegramId', async (req, res) => {
    try {
        const { telegramId } = req.params;
        // Get player data
        const playerResult = await (0, index_js_1.query)('SELECT total_earned, referral_count, premium_active, created_at FROM players WHERE telegram_id = $1', [telegramId]);
        if (playerResult.rows.length === 0) {
            return res.status(404).json({ error: 'Player not found' });
        }
        const player = playerResult.rows[0];
        // Get tasks completed count
        const tasksResult = await (0, index_js_1.query)('SELECT COUNT(*) as count FROM tasks_completed WHERE telegram_id = $1', [telegramId]);
        const tasksCompleted = parseInt(tasksResult.rows[0]?.count) || 0;
        // Get previous claims
        const claimsResult = await (0, index_js_1.query)('SELECT phase, amount, claimed_at FROM airdrop_claims WHERE telegram_id = $1', [telegramId]);
        const claims = claimsResult.rows;
        // Calculate points
        const totalEarned = parseInt(player.total_earned) || 0;
        const referrals = parseInt(player.referral_count) || 0;
        const daysActive = Math.floor((Date.now() - parseInt(player.created_at)) / 86400000);
        const isPremium = player.premium_active;
        const points = Math.floor(totalEarned * POINT_WEIGHTS.totalEarned +
            tasksCompleted * POINT_WEIGHTS.tasksCompleted +
            referrals * POINT_WEIGHTS.referrals +
            daysActive * POINT_WEIGHTS.daysActive +
            (isPremium ? POINT_WEIGHTS.premium : 0));
        const { tier, data: tierData } = calculateTier(points);
        // Estimated tokens (example: 1 point = 10 tokens, multiplied by tier)
        const baseTokens = points * 10;
        const estimatedTokens = Math.floor(baseTokens * tierData.multiplier);
        // Update eligibility in database
        await (0, index_js_1.query)(`
      INSERT INTO airdrop_eligibility (telegram_id, total_tasks_completed, total_referrals, total_earned, tier, estimated_tokens, last_calculated)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      ON CONFLICT (telegram_id)
      DO UPDATE SET total_tasks_completed = $2, total_referrals = $3, total_earned = $4, tier = $5, estimated_tokens = $6, last_calculated = $7
    `, [telegramId, tasksCompleted, referrals, totalEarned, tier, estimatedTokens, Date.now()]);
        res.json({
            success: true,
            eligibility: {
                points,
                tier,
                tierName: tierData.name,
                tierIcon: tierData.icon,
                multiplier: tierData.multiplier,
                estimatedTokens,
                breakdown: {
                    fromEarnings: Math.floor(totalEarned * POINT_WEIGHTS.totalEarned),
                    fromTasks: tasksCompleted * POINT_WEIGHTS.tasksCompleted,
                    fromReferrals: referrals * POINT_WEIGHTS.referrals,
                    fromActivity: daysActive * POINT_WEIGHTS.daysActive,
                    fromPremium: isPremium ? POINT_WEIGHTS.premium : 0,
                },
                nextTier: getNextTier(tier),
                pointsToNextTier: getPointsToNextTier(points, tier),
            },
            claims: claims.map(c => ({
                phase: c.phase,
                amount: parseInt(c.amount),
                claimedAt: parseInt(c.claimed_at),
            })),
        });
    }
    catch (error) {
        console.error('Get airdrop error:', error);
        res.status(500).json({ error: 'Failed to get airdrop data' });
    }
});
// POST /api/airdrop/claim - Claim airdrop (when available)
router.post('/claim', async (req, res) => {
    try {
        const { telegramId, phase, walletAddress } = req.body;
        if (!telegramId || !phase) {
            return res.status(400).json({ error: 'telegramId and phase required' });
        }
        if (!walletAddress) {
            return res.status(400).json({ error: 'Wallet address required' });
        }
        // Check if already claimed
        const existingResult = await (0, index_js_1.query)('SELECT id FROM airdrop_claims WHERE telegram_id = $1 AND phase = $2', [telegramId, phase]);
        if (existingResult.rows.length > 0) {
            return res.status(400).json({ error: 'Already claimed for this phase' });
        }
        // Get eligibility
        const eligibilityResult = await (0, index_js_1.query)('SELECT estimated_tokens FROM airdrop_eligibility WHERE telegram_id = $1', [telegramId]);
        if (eligibilityResult.rows.length === 0) {
            return res.status(400).json({ error: 'Not eligible for airdrop' });
        }
        const amount = parseInt(eligibilityResult.rows[0].estimated_tokens) || 0;
        // Record claim with wallet address
        await (0, index_js_1.query)('INSERT INTO airdrop_claims (telegram_id, phase, amount, wallet_address, claimed_at) VALUES ($1, $2, $3, $4, $5)', [telegramId, phase, amount, walletAddress, Date.now()]);
        // Also update player's wallet address for future distributions
        await (0, index_js_1.query)('UPDATE players SET ton_wallet_address = $1 WHERE telegram_id = $2', [walletAddress, telegramId]);
        console.log(`🎁 Airdrop claimed: ${telegramId} - Phase ${phase} - ${amount} tokens - Wallet: ${walletAddress.slice(0, 10)}...`);
        res.json({
            success: true,
            claimed: amount,
            phase,
            message: `Claimed ${amount.toLocaleString()} $QUACK tokens!`,
        });
    }
    catch (error) {
        console.error('Claim airdrop error:', error);
        res.status(500).json({ error: 'Failed to claim airdrop' });
    }
});
// GET /api/airdrop/stats - Global airdrop statistics
router.get('/stats/global', async (_req, res) => {
    try {
        const statsResult = await (0, index_js_1.query)(`
      SELECT 
        COUNT(*) as total_eligible,
        SUM(estimated_tokens) as total_tokens,
        AVG(estimated_tokens) as avg_tokens
      FROM airdrop_eligibility
    `);
        const tierResult = await (0, index_js_1.query)(`
      SELECT tier, COUNT(*) as count
      FROM airdrop_eligibility
      GROUP BY tier
    `);
        const stats = statsResult.rows[0];
        const tierDistribution = {};
        tierResult.rows.forEach(r => {
            tierDistribution[r.tier] = parseInt(r.count);
        });
        res.json({
            success: true,
            stats: {
                totalEligible: parseInt(stats.total_eligible) || 0,
                totalTokens: parseInt(stats.total_tokens) || 0,
                avgTokens: Math.floor(parseFloat(stats.avg_tokens) || 0),
                tierDistribution,
            },
        });
    }
    catch (error) {
        console.error('Get airdrop stats error:', error);
        res.status(500).json({ error: 'Failed to get stats' });
    }
});
function getNextTier(currentTier) {
    const tierOrder = ['bronze', 'silver', 'gold', 'platinum', 'diamond'];
    const idx = tierOrder.indexOf(currentTier);
    return idx < tierOrder.length - 1 ? tierOrder[idx + 1] : null;
}
function getPointsToNextTier(points, currentTier) {
    const nextTier = getNextTier(currentTier);
    if (!nextTier)
        return 0;
    const tierData = AIRDROP_TIERS[nextTier];
    return Math.max(0, tierData.minPoints - points);
}
exports.default = router;
//# sourceMappingURL=airdrop.js.map