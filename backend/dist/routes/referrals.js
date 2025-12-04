"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const router = (0, express_1.Router)();
const referralStore = new Map();
const codeToPlayer = new Map();
// Referral bonus configuration
const REFERRAL_BONUS = {
    REFERRER: 1000, // Bonus for person who referred
    REFEREE: 500, // Bonus for new player who was referred
    PERCENTAGE: 10 // 10% of referee's earnings go to referrer
};
// Generate unique referral code
function generateReferralCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = 'DUCK';
    for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
}
// POST /api/referrals/create - Create referral code for player
router.post('/create', (req, res) => {
    try {
        const { playerId } = req.body;
        if (!playerId) {
            return res.status(400).json({ error: 'Player ID required' });
        }
        // Check if player already has referral data
        let referralData = referralStore.get(playerId);
        if (referralData) {
            return res.json({
                referralCode: referralData.referralCode,
                referrals: referralData.referrals.length,
                earnings: referralData.referralEarnings
            });
        }
        // Generate new referral code
        let code = generateReferralCode();
        while (codeToPlayer.has(code)) {
            code = generateReferralCode();
        }
        referralData = {
            playerId,
            referralCode: code,
            referredBy: null,
            referrals: [],
            referralEarnings: 0,
            createdAt: Date.now()
        };
        referralStore.set(playerId, referralData);
        codeToPlayer.set(code, playerId);
        res.json({
            referralCode: code,
            referralLink: `https://t.me/DuckDuckJeepBot?start=${code}`,
            referrals: 0,
            earnings: 0
        });
    }
    catch (error) {
        console.error('Create referral error:', error);
        res.status(500).json({ error: 'Failed to create referral code' });
    }
});
// POST /api/referrals/apply - Apply a referral code
router.post('/apply', (req, res) => {
    try {
        const { playerId, referralCode } = req.body;
        if (!playerId || !referralCode) {
            return res.status(400).json({ error: 'Player ID and referral code required' });
        }
        // Validate referral code
        const referrerId = codeToPlayer.get(referralCode);
        if (!referrerId) {
            return res.status(400).json({ error: 'Invalid referral code' });
        }
        // Can't refer yourself
        if (referrerId === playerId) {
            return res.status(400).json({ error: 'Cannot use your own referral code' });
        }
        // Get or create referee's data
        let refereeData = referralStore.get(playerId);
        if (refereeData?.referredBy) {
            return res.status(400).json({ error: 'Already used a referral code' });
        }
        if (!refereeData) {
            let code = generateReferralCode();
            while (codeToPlayer.has(code)) {
                code = generateReferralCode();
            }
            refereeData = {
                playerId,
                referralCode: code,
                referredBy: referrerId,
                referrals: [],
                referralEarnings: 0,
                createdAt: Date.now()
            };
            referralStore.set(playerId, refereeData);
            codeToPlayer.set(code, playerId);
        }
        else {
            refereeData.referredBy = referrerId;
        }
        // Add to referrer's referrals list
        const referrerData = referralStore.get(referrerId);
        if (referrerData) {
            referrerData.referrals.push(playerId);
            referrerData.referralEarnings += REFERRAL_BONUS.REFERRER;
        }
        res.json({
            success: true,
            referrerBonus: REFERRAL_BONUS.REFERRER,
            refereeBonus: REFERRAL_BONUS.REFEREE,
            message: `Successfully applied referral code! You received ${REFERRAL_BONUS.REFEREE} $QUACK!`
        });
    }
    catch (error) {
        console.error('Apply referral error:', error);
        res.status(500).json({ error: 'Failed to apply referral code' });
    }
});
// GET /api/referrals/:playerId - Get referral stats
router.get('/:playerId', (req, res) => {
    try {
        const { playerId } = req.params;
        const referralData = referralStore.get(playerId);
        if (!referralData) {
            return res.json({
                referralCode: null,
                referrals: [],
                referralCount: 0,
                earnings: 0,
                referredBy: null
            });
        }
        res.json({
            referralCode: referralData.referralCode,
            referralLink: `https://t.me/DuckDuckJeepBot?start=${referralData.referralCode}`,
            referrals: referralData.referrals,
            referralCount: referralData.referrals.length,
            earnings: referralData.referralEarnings,
            referredBy: referralData.referredBy
        });
    }
    catch (error) {
        console.error('Get referrals error:', error);
        res.status(500).json({ error: 'Failed to get referral data' });
    }
});
// GET /api/referrals/:playerId/leaderboard - Get referral leaderboard
router.get('/:playerId/leaderboard', (req, res) => {
    try {
        // Convert referral store to leaderboard
        const leaderboard = Array.from(referralStore.values())
            .map(data => ({
            playerId: data.playerId,
            referralCount: data.referrals.length,
            earnings: data.referralEarnings
        }))
            .sort((a, b) => b.referralCount - a.referralCount)
            .slice(0, 100);
        // Find current player's rank
        const { playerId } = req.params;
        const playerRank = leaderboard.findIndex(p => p.playerId === playerId) + 1;
        res.json({
            leaderboard: leaderboard.slice(0, 10),
            playerRank: playerRank || 'Unranked',
            totalPlayers: referralStore.size
        });
    }
    catch (error) {
        console.error('Leaderboard error:', error);
        res.status(500).json({ error: 'Failed to get leaderboard' });
    }
});
// POST /api/referrals/claim-bonus - Claim accumulated referral bonuses
router.post('/claim-bonus', (req, res) => {
    try {
        const { playerId } = req.body;
        if (!playerId) {
            return res.status(400).json({ error: 'Player ID required' });
        }
        const referralData = referralStore.get(playerId);
        if (!referralData) {
            return res.status(400).json({ error: 'No referral data found' });
        }
        const claimable = referralData.referralEarnings;
        if (claimable <= 0) {
            return res.status(400).json({ error: 'No bonus to claim' });
        }
        // Reset earnings (in real app, would transfer to main balance)
        referralData.referralEarnings = 0;
        res.json({
            success: true,
            claimed: claimable,
            message: `Claimed ${claimable} $QUACK from referrals!`
        });
    }
    catch (error) {
        console.error('Claim bonus error:', error);
        res.status(500).json({ error: 'Failed to claim bonus' });
    }
});
exports.default = router;
//# sourceMappingURL=referrals.js.map