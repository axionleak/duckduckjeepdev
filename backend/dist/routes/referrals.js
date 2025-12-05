"use strict";
// Duck Duck Jeep - Referral Routes (Database-backed)
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const index_js_1 = require("../db/index.js");
const router = (0, express_1.Router)();
// Referral bonus configuration
const REFERRAL_BONUS = {
    REFERRER: 1000, // Bonus for person who referred
    REFEREE: 500, // Bonus for new player who was referred
    PERCENTAGE: 10 // 10% of referee's earnings go to referrer
};
// GET /api/referrals/:telegramId - Get referral info for player
router.get('/:telegramId', async (req, res) => {
    try {
        const { telegramId } = req.params;
        const playerResult = await (0, index_js_1.query)(`
      SELECT id, telegram_id, username, referral_code, referred_by, 
             referral_count, referral_earnings
      FROM players 
      WHERE telegram_id = $1
    `, [telegramId]);
        if (playerResult.rows.length === 0) {
            return res.status(404).json({ error: 'Player not found' });
        }
        const player = playerResult.rows[0];
        // Get list of referred players
        const referralsResult = await (0, index_js_1.query)(`
      SELECT telegram_id, username, quack_balance, created_at
      FROM players 
      WHERE referred_by = $1
      ORDER BY created_at DESC
      LIMIT 50
    `, [player.referral_code]);
        const referrals = referralsResult.rows.map(row => ({
            username: row.username,
            quackEarned: parseInt(row.quack_balance) || 0,
            joinedAt: parseInt(row.created_at) || Date.now(),
        }));
        res.json({
            success: true,
            referralCode: player.referral_code,
            referralLink: `https://t.me/duck_duck_jeep_bot?start=${player.referral_code}`,
            referralCount: parseInt(player.referral_count) || 0,
            referralEarnings: parseInt(player.referral_earnings) || 0,
            referrals,
            bonuses: REFERRAL_BONUS,
        });
    }
    catch (error) {
        console.error('Get referrals error:', error);
        res.status(500).json({ error: 'Failed to get referral info' });
    }
});
// POST /api/referrals/apply - Apply a referral code (called during signup)
router.post('/apply', async (req, res) => {
    try {
        const { telegramId, referralCode } = req.body;
        if (!telegramId || !referralCode) {
            return res.status(400).json({ error: 'Telegram ID and referral code required' });
        }
        // Find the referrer
        const referrerResult = await (0, index_js_1.query)(`
      SELECT id, telegram_id, username, quack_balance
      FROM players 
      WHERE referral_code = $1
    `, [referralCode.toUpperCase()]);
        if (referrerResult.rows.length === 0) {
            return res.status(400).json({ error: 'Invalid referral code' });
        }
        const referrer = referrerResult.rows[0];
        // Can't refer yourself
        if (referrer.telegram_id === telegramId) {
            return res.status(400).json({ error: 'Cannot use your own referral code' });
        }
        // Check if player already has a referrer
        const playerResult = await (0, index_js_1.query)(`
      SELECT referred_by FROM players WHERE telegram_id = $1
    `, [telegramId]);
        if (playerResult.rows.length > 0 && playerResult.rows[0].referred_by) {
            return res.status(400).json({ error: 'Already used a referral code' });
        }
        // Apply referral - give bonuses to both parties
        await (0, index_js_1.query)(`
      UPDATE players SET 
        referred_by = $1,
        quack_balance = quack_balance + $2,
        total_earned = total_earned + $2
      WHERE telegram_id = $3
    `, [referralCode.toUpperCase(), REFERRAL_BONUS.REFEREE, telegramId]);
        await (0, index_js_1.query)(`
      UPDATE players SET 
        referral_count = referral_count + 1,
        referral_earnings = referral_earnings + $1,
        quack_balance = quack_balance + $1,
        total_earned = total_earned + $1
      WHERE referral_code = $2
    `, [REFERRAL_BONUS.REFERRER, referralCode.toUpperCase()]);
        console.log(`�� Referral applied: ${telegramId} used code ${referralCode}`);
        res.json({
            success: true,
            bonusReceived: REFERRAL_BONUS.REFEREE,
            referrerBonusReceived: REFERRAL_BONUS.REFERRER,
            message: `You received ${REFERRAL_BONUS.REFEREE} coins! Your friend also got ${REFERRAL_BONUS.REFERRER} coins.`,
        });
    }
    catch (error) {
        console.error('Apply referral error:', error);
        res.status(500).json({ error: 'Failed to apply referral code' });
    }
});
// GET /api/referrals/stats - Get global referral stats
router.get('/stats/global', async (_req, res) => {
    try {
        const statsResult = await (0, index_js_1.query)(`
      SELECT 
        COUNT(*) FILTER (WHERE referred_by IS NOT NULL) as total_referrals,
        SUM(referral_earnings) as total_referral_earnings,
        MAX(referral_count) as top_referrer_count
      FROM players
    `);
        const stats = statsResult.rows[0];
        // Get top referrers
        const topReferrersResult = await (0, index_js_1.query)(`
      SELECT username, referral_count, referral_earnings
      FROM players 
      WHERE referral_count > 0
      ORDER BY referral_count DESC
      LIMIT 10
    `);
        const topReferrers = topReferrersResult.rows.map(row => ({
            username: row.username,
            referralCount: parseInt(row.referral_count),
            earnings: parseInt(row.referral_earnings),
        }));
        res.json({
            success: true,
            stats: {
                totalReferrals: parseInt(stats.total_referrals) || 0,
                totalEarnings: parseInt(stats.total_referral_earnings) || 0,
                topReferrerCount: parseInt(stats.top_referrer_count) || 0,
            },
            topReferrers,
        });
    }
    catch (error) {
        console.error('Referral stats error:', error);
        res.status(500).json({ error: 'Failed to get referral stats' });
    }
});
exports.default = router;
//# sourceMappingURL=referrals.js.map