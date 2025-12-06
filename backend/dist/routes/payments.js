"use strict";
// Telegram Stars Payment Routes for Duck Duck Jeep
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const index_js_1 = require("../bot/index.js");
const index_js_2 = require("../db/index.js");
const router = (0, express_1.Router)();
// ============================================
// REVENUE SPLIT - 10% goes to Duck Conservation Fund! 🦆
// ============================================
const CONSERVATION_FUND_PERCENT = 0.10; // 10% of all proceeds
const STARS_TO_USD_RATE = 0.013; // Approximate USD value per Star
const SHOP_ITEMS = [
    // Coin Packages
    {
        id: 'coins_starter',
        name: 'Starter Pack',
        description: '10,000 coins to get you started',
        starsPrice: 10,
        type: 'coins',
        value: 10000,
        icon: '🪙',
    },
    {
        id: 'coins_basic',
        name: 'Basic Bundle',
        description: '50,000 coins + 5,000 bonus',
        starsPrice: 45,
        type: 'coins',
        value: 55000,
        icon: '💰',
        popular: true,
    },
    {
        id: 'coins_pro',
        name: 'Pro Pack',
        description: '150,000 coins + 25,000 bonus',
        starsPrice: 120,
        type: 'coins',
        value: 175000,
        icon: '💎',
    },
    {
        id: 'coins_mega',
        name: 'Mega Bundle',
        description: '500,000 coins + 100,000 bonus',
        starsPrice: 350,
        type: 'coins',
        value: 600000,
        icon: '🏆',
        bestValue: true,
    },
    {
        id: 'coins_whale',
        name: 'Whale Pack',
        description: '2,000,000 coins + 500,000 bonus',
        starsPrice: 1200,
        type: 'coins',
        value: 2500000,
        icon: '🐋',
    },
    // Boosts
    {
        id: 'boost_2x_1h',
        name: '2x Boost (1 Hour)',
        description: 'Double your earnings for 1 hour',
        starsPrice: 15,
        type: 'boost',
        value: 2, // multiplier
        icon: '⚡',
    },
    {
        id: 'boost_3x_1h',
        name: '3x Boost (1 Hour)',
        description: 'Triple your earnings for 1 hour',
        starsPrice: 35,
        type: 'boost',
        value: 3,
        icon: '🚀',
        popular: true,
    },
    {
        id: 'boost_5x_30m',
        name: '5x Boost (30 Min)',
        description: '5x earnings for 30 minutes',
        starsPrice: 50,
        type: 'boost',
        value: 5,
        icon: '💥',
    },
    // Premium Subscription
    {
        id: 'premium_week',
        name: 'Premium (1 Week)',
        description: 'No ads + 1.5x earnings + exclusive badge',
        starsPrice: 75,
        type: 'premium',
        value: 7, // days
        icon: '⭐',
    },
    {
        id: 'premium_month',
        name: 'Premium (1 Month)',
        description: 'No ads + 1.5x earnings + exclusive badge',
        starsPrice: 250,
        type: 'premium',
        value: 30,
        icon: '🌟',
        popular: true,
    },
    {
        id: 'premium_lifetime',
        name: 'Premium (Lifetime)',
        description: 'Permanent premium status forever!',
        starsPrice: 1500,
        type: 'premium',
        value: 36500, // 100 years
        icon: '👑',
        bestValue: true,
    },
    // Remove Ads Only
    {
        id: 'remove_ads_week',
        name: 'Remove Ads (1 Week)',
        description: 'Play without any ads',
        starsPrice: 25,
        type: 'premium',
        value: 7,
        icon: '🚫',
    },
    {
        id: 'remove_ads_month',
        name: 'Remove Ads (1 Month)',
        description: 'Play without any ads',
        starsPrice: 80,
        type: 'premium',
        value: 30,
        icon: '🚫',
    },
    // Jeep Upgrades - Visual Effects
    {
        id: 'jeep_tire_squeal',
        name: 'Tire Squeal Effect',
        description: 'Tires screech & smoke at 5+ combo! 🔊',
        starsPrice: 25,
        type: 'cosmetic',
        value: 1, // permanent unlock
        icon: '🛞',
        popular: true,
    },
    {
        id: 'jeep_afterburner',
        name: 'Afterburner Flames',
        description: 'F-16 style flames blast from your Jeep at 10+ combo! 🔥',
        starsPrice: 50,
        type: 'cosmetic',
        value: 1, // permanent unlock
        icon: '🚀',
        bestValue: true,
    },
    // ============================================
    // MERCHANDISE - $QUACK Gear
    // ============================================
    {
        id: 'merch_shirt_logo_black',
        name: '$QUACK Logo Tee (Black)',
        description: 'Official $QUACK logo t-shirt in black. Ships worldwide!',
        starsPrice: 500,
        type: 'merchandise',
        value: 1,
        icon: '👕',
        popular: true,
    },
    {
        id: 'merch_shirt_logo_white',
        name: '$QUACK Logo Tee (White)',
        description: 'Official $QUACK logo t-shirt in white. Ships worldwide!',
        starsPrice: 500,
        type: 'merchandise',
        value: 1,
        icon: '👕',
    },
    {
        id: 'merch_hoodie_logo',
        name: '$QUACK Logo Hoodie',
        description: 'Official $QUACK logo hoodie. Premium quality!',
        starsPrice: 800,
        type: 'merchandise',
        value: 1,
        icon: '🧥',
    },
    {
        id: 'merch_duck_founders',
        name: 'Custom $QUACK Duck',
        description: 'Your very own custom $QUACK rubber duck! First 1000 = Founders Edition with certificate.',
        starsPrice: 350,
        type: 'merchandise',
        value: 1,
        icon: '🦆',
        bestValue: true,
        edition: 'Founders Edition',
        limitedQty: 1000,
    },
    {
        id: 'merch_duck_standard',
        name: '$QUACK Duck',
        description: 'Official $QUACK rubber duck. Show your $QUACK pride!',
        starsPrice: 250,
        type: 'merchandise',
        value: 1,
        icon: '🦆',
    },
];
// ============================================
// GET /api/payments/shop
// Get all available shop items
// ============================================
router.get('/shop', async (req, res) => {
    try {
        // Group items by type
        const shop = {
            coins: SHOP_ITEMS.filter(item => item.type === 'coins'),
            boosts: SHOP_ITEMS.filter(item => item.type === 'boost'),
            premium: SHOP_ITEMS.filter(item => item.type === 'premium'),
            jeepUpgrades: SHOP_ITEMS.filter(item => item.type === 'cosmetic'),
            merchandise: SHOP_ITEMS.filter(item => item.type === 'merchandise'),
        };
        res.json({
            success: true,
            shop,
            currency: 'stars',
            note: 'Pay with Telegram Stars ⭐',
        });
    }
    catch (error) {
        console.error('Error fetching shop:', error);
        res.status(500).json({ error: 'Failed to fetch shop items' });
    }
});
// ============================================
// POST /api/payments/create-invoice
// Create a Stars payment invoice
// ============================================
router.post('/create-invoice', async (req, res) => {
    try {
        const { telegramId, itemId } = req.body;
        if (!telegramId || !itemId) {
            return res.status(400).json({ error: 'Missing telegramId or itemId' });
        }
        const item = SHOP_ITEMS.find(i => i.id === itemId);
        if (!item) {
            return res.status(404).json({ error: 'Item not found' });
        }
        // Try to create a real invoice link via the bot
        const invoiceUrl = await (0, index_js_1.createInvoiceLink)(itemId, parseInt(telegramId));
        // Create invoice payload for Telegram Stars
        // The frontend will use this with Telegram WebApp.openInvoice()
        const invoicePayload = {
            title: item.name,
            description: item.description,
            payload: JSON.stringify({
                itemId: item.id,
                telegramId,
                type: item.type,
                value: item.value,
                timestamp: Date.now(),
            }),
            currency: 'XTR', // Telegram Stars currency code
            prices: [
                {
                    label: item.name,
                    amount: item.starsPrice, // Stars amount (no conversion needed)
                },
            ],
        };
        // Generate unique invoice ID
        const invoiceId = `inv_${telegramId}_${itemId}_${Date.now()}`;
        res.json({
            success: true,
            invoiceId,
            invoiceUrl, // Real Telegram invoice URL
            item,
            invoicePayload,
            starsPrice: item.starsPrice,
        });
    }
    catch (error) {
        console.error('Error creating invoice:', error);
        res.status(500).json({ error: 'Failed to create invoice' });
    }
});
// ============================================
// POST /api/payments/verify
// Verify a successful payment - ONLY confirms bot-verified payments
// The bot's successful_payment handler credits users, this endpoint
// just confirms the payment status for the frontend
// ============================================
router.post('/verify', async (req, res) => {
    try {
        const { telegramId, paymentId, itemId } = req.body;
        if (!telegramId || !itemId) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        const item = SHOP_ITEMS.find(i => i.id === itemId);
        if (!item) {
            return res.status(404).json({ error: 'Item not found' });
        }
        // 🔒 SECURITY: Check if this payment was verified by the Telegram bot
        // The bot's successful_payment handler records all verified payments
        if (paymentId) {
            const verifiedPayment = await (0, index_js_2.query)('SELECT id, credited FROM bot_verified_payments WHERE telegram_payment_id = $1 AND telegram_id = $2', [paymentId, telegramId]);
            if (verifiedPayment.rows.length > 0 && verifiedPayment.rows[0].credited) {
                // Payment was verified by bot - return success confirmation
                console.log(`✅ Payment ${paymentId} verified - already credited by bot`);
                return res.json({
                    success: true,
                    message: 'Payment verified and credited',
                    purchase: {
                        itemId: item.id,
                        itemName: item.name,
                        starsSpent: item.starsPrice,
                        purchasedAt: new Date().toISOString(),
                    },
                    reward: {
                        type: item.type,
                        value: item.value,
                        message: `${item.name} applied to your account!`,
                    },
                });
            }
        }
        // 🔒 SECURITY: If no paymentId provided or not found in verified payments,
        // this is likely an attempt to claim items without paying
        console.warn(`⚠️ Unverified payment attempt: telegramId=${telegramId}, itemId=${itemId}, paymentId=${paymentId || 'NONE'}`);
        return res.status(400).json({
            error: 'Payment not verified',
            message: 'Please complete the payment through Telegram first. If you already paid, wait a moment and try again.',
        });
    }
    catch (error) {
        console.error('Error verifying payment:', error);
        res.status(500).json({ error: 'Failed to verify payment' });
    }
});
// ============================================
// GET /api/payments/history/:telegramId
// Get purchase history for a user
// ============================================
router.get('/history/:telegramId', async (req, res) => {
    try {
        const { telegramId } = req.params;
        // In production, fetch from database
        // For now, return empty history
        res.json({
            success: true,
            telegramId,
            purchases: [],
            totalSpent: 0,
        });
    }
    catch (error) {
        console.error('Error fetching purchase history:', error);
        res.status(500).json({ error: 'Failed to fetch purchase history' });
    }
});
// ============================================
// GET /api/payments/status/:telegramId
// Get premium/boost status for a user
// ============================================
router.get('/status/:telegramId', async (req, res) => {
    try {
        const { telegramId } = req.params;
        // In production, fetch from database
        // For now, return default status
        res.json({
            success: true,
            telegramId,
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
            adsDisabled: false,
        });
    }
    catch (error) {
        console.error('Error fetching status:', error);
        res.status(500).json({ error: 'Failed to fetch status' });
    }
});
// ============================================
// GET /api/payments/conservation-fund
// Get the Duck Conservation Fund totals 🦆
// 10% of all proceeds go to help real ducks!
// ============================================
router.get('/conservation-fund', async (req, res) => {
    try {
        // Get fund totals
        const fundResult = await (0, index_js_2.query)('SELECT total_stars, total_usd, last_updated FROM conservation_fund WHERE id = 1');
        const fund = fundResult.rows[0] || { total_stars: 0, total_usd: 0 };
        // Get total number of contributors
        const contributorResult = await (0, index_js_2.query)('SELECT COUNT(DISTINCT telegram_id) as count FROM conservation_contributions');
        const contributors = parseInt(contributorResult.rows[0]?.count || '0');
        // Get recent contributions (last 5)
        const recentResult = await (0, index_js_2.query)(`SELECT telegram_id, stars_amount, usd_amount, created_at 
       FROM conservation_contributions 
       ORDER BY created_at DESC 
       LIMIT 5`);
        // Calculate progress toward $1M goal
        const totalUsd = parseFloat(fund.total_usd || '0');
        const goalAmount = 1000000; // $1 Million for first land purchase
        const progressPercent = Math.min((totalUsd / goalAmount) * 100, 100);
        res.json({
            success: true,
            fund: {
                totalStars: parseInt(fund.total_stars || '0'),
                totalUsd: totalUsd,
                contributors: contributors,
                lastUpdated: fund.last_updated ? parseInt(fund.last_updated) : null,
                mission: '10% of ALL proceeds go to purchasing land for duck habitats 🦆🌿',
                // First land purchase goal
                goalAmount: goalAmount,
                progressPercent: progressPercent,
                amountRemaining: Math.max(goalAmount - totalUsd, 0),
            },
            recentContributions: recentResult.rows.map(r => ({
                stars: r.stars_amount,
                usd: parseFloat(r.usd_amount),
                timestamp: parseInt(r.created_at),
            })),
        });
    }
    catch (error) {
        console.error('Error fetching conservation fund:', error);
        res.status(500).json({ error: 'Failed to fetch conservation fund' });
    }
});
// ============================================
// GET /api/payments/my-conservation-contribution/:telegramId
// Get individual user's contribution to duck conservation 🦆
// Shows how much they've personally helped save ducks!
// ============================================
router.get('/my-conservation-contribution/:telegramId', async (req, res) => {
    try {
        const { telegramId } = req.params;
        // Get user's total contributions
        const userResult = await (0, index_js_2.query)(`SELECT 
         COALESCE(SUM(stars_amount), 0) as total_stars,
         COALESCE(SUM(usd_amount), 0) as total_usd,
         COUNT(*) as contribution_count,
         MIN(created_at) as first_contribution,
         MAX(created_at) as last_contribution
       FROM conservation_contributions 
       WHERE telegram_id = $1`, [telegramId]);
        const userData = userResult.rows[0] || {};
        const userTotalUsd = parseFloat(userData.total_usd || '0');
        const userTotalStars = parseInt(userData.total_stars || '0');
        // Get overall fund total for percentage calculation
        const fundResult = await (0, index_js_2.query)('SELECT total_usd FROM conservation_fund WHERE id = 1');
        const fundTotal = parseFloat(fundResult.rows[0]?.total_usd || '1');
        // Calculate user's percentage of total fund
        const userPercentage = fundTotal > 0 ? (userTotalUsd / fundTotal) * 100 : 0;
        // Determine user's conservation rank based on contribution
        let rank = '🐣 Duckling'; // Default
        if (userTotalUsd >= 1000)
            rank = '🦆 Golden Goose';
        else if (userTotalUsd >= 500)
            rank = '🦆 Mallard Master';
        else if (userTotalUsd >= 100)
            rank = '🦆 Duck Champion';
        else if (userTotalUsd >= 50)
            rank = '🦆 Pond Protector';
        else if (userTotalUsd >= 10)
            rank = '🦆 Wetland Guardian';
        else if (userTotalUsd >= 1)
            rank = '🦆 Feathered Friend';
        res.json({
            success: true,
            contribution: {
                totalStars: userTotalStars,
                totalUsd: userTotalUsd,
                contributionCount: parseInt(userData.contribution_count || '0'),
                firstContribution: userData.first_contribution ? parseInt(userData.first_contribution) : null,
                lastContribution: userData.last_contribution ? parseInt(userData.last_contribution) : null,
                percentOfFund: parseFloat(userPercentage.toFixed(4)),
                conservationRank: rank,
            },
        });
    }
    catch (error) {
        console.error('Error fetching user conservation contribution:', error);
        res.status(500).json({ error: 'Failed to fetch contribution' });
    }
});
// ============================================
// GET /api/payments/conservation-wallet
// 🦆🌿 FULLY TRANSPARENT CONSERVATION WALLET
// Shows REAL blockchain balance - NOT a database number!
// Verify on: https://tonscan.org/address/{address}
// ============================================
router.get('/conservation-wallet', async (req, res) => {
    try {
        const conservationAddress = process.env.CONSERVATION_WALLET_ADDRESS;
        if (!conservationAddress) {
            return res.status(500).json({
                error: 'Conservation wallet not configured',
                message: 'CONSERVATION_WALLET_ADDRESS environment variable not set'
            });
        }
        // Fetch REAL balance from TON blockchain
        const IS_MAINNET = process.env.TON_NETWORK === 'mainnet';
        const API_BASE = IS_MAINNET
            ? 'https://toncenter.com/api/v2'
            : 'https://testnet.toncenter.com/api/v2';
        let balanceTon = 0;
        let balanceNano = '0';
        let txCount = 0;
        try {
            // Fetch balance
            const balanceResponse = await fetch(`${API_BASE}/getAddressBalance?address=${conservationAddress}`);
            const balanceData = await balanceResponse.json();
            if (balanceData.ok && balanceData.result) {
                balanceNano = balanceData.result;
                balanceTon = parseInt(balanceNano) / 1000000000; // Convert nanoton to TON
            }
            // Fetch transaction count (how many deposits)
            const txResponse = await fetch(`${API_BASE}/getTransactions?address=${conservationAddress}&limit=100`);
            const txData = await txResponse.json();
            if (txData.ok && Array.isArray(txData.result)) {
                txCount = txData.result.length;
            }
        }
        catch (fetchError) {
            console.error('Error fetching from TON API:', fetchError);
        }
        // Current TON price (approximate, could fetch from API)
        const TON_USD_PRICE = 6.0; // Update this or fetch dynamically
        const balanceUsd = balanceTon * TON_USD_PRICE;
        res.json({
            success: true,
            wallet: {
                // 🔒 THE WALLET ADDRESS - VERIFY ON BLOCKCHAIN!
                address: conservationAddress,
                // 💰 REAL blockchain balance
                balanceTon: parseFloat(balanceTon.toFixed(4)),
                balanceNano: balanceNano,
                balanceUsd: parseFloat(balanceUsd.toFixed(2)),
                // 📊 Stats
                transactionCount: txCount,
                network: IS_MAINNET ? 'mainnet' : 'testnet',
                // 🔗 Verification links
                explorerUrl: IS_MAINNET
                    ? `https://tonscan.org/address/${conservationAddress}`
                    : `https://testnet.tonscan.org/address/${conservationAddress}`,
                tonviewerUrl: IS_MAINNET
                    ? `https://tonviewer.com/${conservationAddress}`
                    : `https://testnet.tonviewer.com/${conservationAddress}`,
                // 🦆 Mission
                mission: '100% of funds in this wallet go to purchasing protected duck habitats',
                transparency: 'This balance is fetched directly from the TON blockchain - verify it yourself!',
                // 💎 Goals
                goalAmount: 1000000, // $1M first land purchase
                progressPercent: parseFloat(((balanceUsd / 1000000) * 100).toFixed(4)),
                lastUpdated: Date.now(),
            }
        });
    }
    catch (error) {
        console.error('Error fetching conservation wallet:', error);
        res.status(500).json({ error: 'Failed to fetch conservation wallet' });
    }
});
// ============================================
// GET /api/payments/conservation-milestones
// Get conservation fund milestones and achievements 🦆🎯
// ============================================
const MILESTONES = [
    { amount: 100, name: 'First Ripple', emoji: '🌊', message: '$100 raised! The first step toward saving ducks!' },
    { amount: 500, name: 'Pond Starter', emoji: '🪷', message: '$500 raised! Enough to protect a small wetland!' },
    { amount: 1000, name: 'Wetland Guardian', emoji: '🦆', message: '$1,000 raised! Real impact for real ducks!' },
    { amount: 5000, name: 'Habitat Hero', emoji: '🏆', message: '$5,000 raised! Multiple habitats can be protected!' },
    { amount: 10000, name: 'Duck Dynasty', emoji: '👑', message: '$10,000 raised! You\'re changing duck lives!' },
    { amount: 50000, name: 'Conservation Champion', emoji: '🌟', message: '$50,000 raised! Major land purchase incoming!' },
    { amount: 100000, name: 'Sanctuary Builder', emoji: '🏛️', message: '$100,000 raised! Building a duck sanctuary!' },
    { amount: 500000, name: 'Wildlife Legend', emoji: '🌍', message: '$500,000 raised! Half way to our first land purchase!' },
    { amount: 1000000, name: 'Million Duck March', emoji: '🎉', message: '$1,000,000 raised! LAND PURCHASE TIME! 🦆🏡' },
];
router.get('/conservation-milestones', async (req, res) => {
    try {
        // Get current fund total
        const fundResult = await (0, index_js_2.query)('SELECT total_usd FROM conservation_fund WHERE id = 1');
        const currentAmount = parseFloat(fundResult.rows[0]?.total_usd || '0');
        // Determine which milestones are reached
        const milestonesWithStatus = MILESTONES.map(m => ({
            ...m,
            reached: currentAmount >= m.amount,
            current: currentAmount >= m.amount && (!MILESTONES.find(next => next.amount > m.amount && currentAmount >= next.amount)),
            progress: Math.min((currentAmount / m.amount) * 100, 100).toFixed(1)
        }));
        // Find next milestone
        const nextMilestone = MILESTONES.find(m => currentAmount < m.amount);
        const amountToNext = nextMilestone ? nextMilestone.amount - currentAmount : 0;
        // Count reached milestones
        const reachedCount = MILESTONES.filter(m => currentAmount >= m.amount).length;
        res.json({
            success: true,
            currentAmount: currentAmount.toFixed(2),
            milestones: milestonesWithStatus,
            nextMilestone: nextMilestone ? {
                ...nextMilestone,
                amountNeeded: amountToNext.toFixed(2),
                progressPercent: ((currentAmount / nextMilestone.amount) * 100).toFixed(1)
            } : null,
            reachedCount,
            totalMilestones: MILESTONES.length
        });
    }
    catch (error) {
        console.error('Error fetching milestones:', error);
        res.status(500).json({ error: 'Failed to fetch milestones' });
    }
});
exports.default = router;
//# sourceMappingURL=payments.js.map