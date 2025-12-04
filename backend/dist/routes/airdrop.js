"use strict";
// Duck Duck Jeep - Airdrop Routes
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const router = (0, express_1.Router)();
// Airdrop Tiers Configuration
const AIRDROP_TIERS = [
    { name: 'Bronze Duckling', minPoints: 0, maxPoints: 99999, allocation: 100 },
    { name: 'Silver Duck', minPoints: 100000, maxPoints: 499999, allocation: 500 },
    { name: 'Gold Duck', minPoints: 500000, maxPoints: 1999999, allocation: 2500 },
    { name: 'Platinum Duck', minPoints: 2000000, maxPoints: 9999999, allocation: 10000 },
    { name: 'Diamond Duck', minPoints: 10000000, maxPoints: Infinity, allocation: 50000 },
];
// Eligibility requirements
const ELIGIBILITY_REQUIREMENTS = [
    { id: 'taps', title: 'Total Taps', requirement: 10000, quackReward: 100 },
    { id: 'coins', title: 'Earn 1M Coins', requirement: 1000000, quackReward: 500 },
    { id: 'referrals', title: 'Invite 3 Friends', requirement: 3, quackReward: 250 },
    { id: 'daily', title: 'Play 7 Days', requirement: 7, quackReward: 200 },
    { id: 'wallet', title: 'Connect TON Wallet', requirement: 1, quackReward: 150 },
    { id: 'tasks', title: 'Complete 10 Tasks', requirement: 10, quackReward: 300 },
];
// In-memory storage (replace with PostgreSQL in production)
const userAirdropData = new Map();
// Get user's airdrop eligibility status
router.get('/eligibility/:telegramId', (req, res) => {
    const { telegramId } = req.params;
    // Get or create user data
    let userData = userAirdropData.get(telegramId);
    if (!userData) {
        userData = {
            totalTaps: 0,
            totalCoins: 0,
            referralCount: 0,
            daysPlayed: 1,
            walletConnected: false,
            tasksCompleted: 0,
            firstPlayDate: Date.now(),
            lastActiveDate: Date.now(),
            eligibilityBonus: 0,
        };
        userAirdropData.set(telegramId, userData);
    }
    // Calculate eligibility progress
    const eligibility = ELIGIBILITY_REQUIREMENTS.map(req => {
        let current = 0;
        switch (req.id) {
            case 'taps':
                current = userData.totalTaps;
                break;
            case 'coins':
                current = userData.totalCoins;
                break;
            case 'referrals':
                current = userData.referralCount;
                break;
            case 'daily':
                current = userData.daysPlayed;
                break;
            case 'wallet':
                current = userData.walletConnected ? 1 : 0;
                break;
            case 'tasks':
                current = userData.tasksCompleted;
                break;
        }
        const completed = current >= req.requirement;
        return {
            ...req,
            current,
            completed,
        };
    });
    // Calculate tier
    const tier = AIRDROP_TIERS.find(t => userData.totalCoins >= t.minPoints && userData.totalCoins <= t.maxPoints) || AIRDROP_TIERS[0];
    // Calculate bonus from completed eligibility tasks
    const eligibilityBonus = eligibility
        .filter(e => e.completed)
        .reduce((sum, e) => sum + e.quackReward, 0);
    // Calculate estimated rank (would be from database in production)
    const estimatedRank = Math.max(1, Math.floor(100000 / (userData.totalCoins + 1)));
    res.json({
        success: true,
        data: {
            telegramId,
            tier: {
                name: tier.name,
                allocation: tier.allocation,
                minPoints: tier.minPoints,
                maxPoints: tier.maxPoints,
            },
            eligibility,
            eligibilityBonus,
            totalAllocation: tier.allocation + eligibilityBonus,
            stats: {
                totalTaps: userData.totalTaps,
                totalCoins: userData.totalCoins,
                referralCount: userData.referralCount,
                daysPlayed: userData.daysPlayed,
                tasksCompleted: userData.tasksCompleted,
            },
            rank: estimatedRank,
            snapshotDate: '2025-02-01T00:00:00Z', // Example snapshot date
        },
    });
});
// Update user's activity (called when they tap, earn coins, etc.)
router.post('/activity/:telegramId', (req, res) => {
    const { telegramId } = req.params;
    const { taps, coins, referral, walletConnected, taskCompleted } = req.body;
    let userData = userAirdropData.get(telegramId);
    if (!userData) {
        userData = {
            totalTaps: 0,
            totalCoins: 0,
            referralCount: 0,
            daysPlayed: 1,
            walletConnected: false,
            tasksCompleted: 0,
            firstPlayDate: Date.now(),
            lastActiveDate: Date.now(),
            eligibilityBonus: 0,
        };
    }
    // Update stats
    if (taps)
        userData.totalTaps += taps;
    if (coins)
        userData.totalCoins += coins;
    if (referral)
        userData.referralCount += 1;
    if (walletConnected)
        userData.walletConnected = true;
    if (taskCompleted)
        userData.tasksCompleted += 1;
    // Check if new day
    const lastDate = new Date(userData.lastActiveDate).toDateString();
    const today = new Date().toDateString();
    if (lastDate !== today) {
        userData.daysPlayed += 1;
        userData.lastActiveDate = Date.now();
    }
    userAirdropData.set(telegramId, userData);
    res.json({
        success: true,
        data: userData,
    });
});
// Get leaderboard
router.get('/leaderboard', (req, res) => {
    const { limit = 100 } = req.query;
    // Convert to array and sort by total coins
    const leaderboard = Array.from(userAirdropData.entries())
        .map(([telegramId, data]) => ({
        telegramId,
        totalCoins: data.totalCoins,
        tier: AIRDROP_TIERS.find(t => data.totalCoins >= t.minPoints && data.totalCoins <= t.maxPoints)?.name || 'Bronze Duckling',
    }))
        .sort((a, b) => b.totalCoins - a.totalCoins)
        .slice(0, Number(limit));
    res.json({
        success: true,
        data: leaderboard,
    });
});
// Get airdrop stats
router.get('/stats', (_req, res) => {
    const totalUsers = userAirdropData.size;
    const totalTaps = Array.from(userAirdropData.values())
        .reduce((sum, u) => sum + u.totalTaps, 0);
    const totalCoins = Array.from(userAirdropData.values())
        .reduce((sum, u) => sum + u.totalCoins, 0);
    // Count users per tier
    const tierCounts = AIRDROP_TIERS.map(tier => ({
        name: tier.name,
        count: Array.from(userAirdropData.values())
            .filter(u => u.totalCoins >= tier.minPoints && u.totalCoins <= tier.maxPoints)
            .length,
    }));
    res.json({
        success: true,
        data: {
            totalUsers,
            totalTaps,
            totalCoins,
            tierDistribution: tierCounts,
            snapshotDate: '2025-02-01T00:00:00Z',
            tokenSupply: 1000000000,
            airdropAllocation: 700000000, // 70% for community
        },
    });
});
// Check if wallet is eligible (for snapshot)
router.get('/wallet-check/:walletAddress', (req, res) => {
    const { walletAddress } = req.params;
    // In production, would check if this wallet is linked to any user
    // For now, return mock data
    res.json({
        success: true,
        data: {
            walletAddress,
            isLinked: false,
            linkedTelegramId: null,
            eligibleForClaim: false,
            allocation: 0,
        },
    });
});
exports.default = router;
//# sourceMappingURL=airdrop.js.map