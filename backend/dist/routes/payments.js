"use strict";
// Telegram Stars Payment Routes for Duck Duck Jeep
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const index_js_1 = require("../bot/index.js");
const index_js_2 = require("../db/index.js");
const router = (0, express_1.Router)();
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
// Verify a successful payment and credit the user
// Revenue Split: 50% business, 30% payout pool, 20% reserves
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
        // In production, verify the payment with Telegram Bot API
        // For now, we'll trust the client and process the reward
        const now = Date.now();
        const starsAmount = item.starsPrice;
        // Revenue split percentages
        const BUSINESS_SHARE = 0.50; // 50%
        const PAYOUT_POOL_SHARE = 0.30; // 30%
        const RESERVE_SHARE = 0.20; // 20%
        const businessShare = Math.floor(starsAmount * BUSINESS_SHARE);
        const payoutPoolShare = Math.floor(starsAmount * PAYOUT_POOL_SHARE);
        const reserveShare = starsAmount - businessShare - payoutPoolShare; // Remainder to reserves
        // Get player ID
        const playerResult = await (0, index_js_2.query)('SELECT id FROM players WHERE telegram_id = $1', [telegramId]);
        const playerId = playerResult.rows[0]?.id;
        // Record the purchase in the database
        const purchaseResult = await (0, index_js_2.query)(`INSERT INTO purchases (player_id, telegram_id, item_id, stars_spent, telegram_payment_id, created_at)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`, [playerId, telegramId, itemId, starsAmount, paymentId || null, now]);
        const purchaseId = purchaseResult.rows[0].id;
        // Record the revenue split
        await (0, index_js_2.query)(`INSERT INTO revenue_splits (purchase_id, stars_total, business_share, payout_pool_share, reserve_share, created_at)
       VALUES ($1, $2, $3, $4, $5, $6)`, [purchaseId, starsAmount, businessShare, payoutPoolShare, reserveShare, now]);
        // Add to payout pool
        await (0, index_js_2.query)(`UPDATE payout_pool 
       SET balance_stars = balance_stars + $1,
           total_contributed = total_contributed + $1
       WHERE id = 1`, [payoutPoolShare]);
        // Update player's total spent
        await (0, index_js_2.query)(`UPDATE players SET total_spent_stars = total_spent_stars + $1 WHERE telegram_id = $2`, [starsAmount, telegramId]);
        let reward = {};
        switch (item.type) {
            case 'coins':
                // Add coins to player balance
                await (0, index_js_2.query)(`UPDATE players SET quack_balance = quack_balance + $1, total_earned = total_earned + $1 WHERE telegram_id = $2`, [item.value, telegramId]);
                reward = {
                    type: 'coins',
                    amount: item.value,
                    message: `Added ${item.value.toLocaleString()} coins to your account!`,
                };
                break;
            case 'boost':
                const boostDuration = item.id.includes('30m') ? 30 * 60 * 1000 : 60 * 60 * 1000;
                const boostExpiresAt = now + boostDuration;
                await (0, index_js_2.query)(`UPDATE players SET boost_active = true, boost_multiplier = $1, boost_expires_at = $2 WHERE telegram_id = $3`, [item.value, boostExpiresAt, telegramId]);
                reward = {
                    type: 'boost',
                    multiplier: item.value,
                    duration: boostDuration,
                    expiresAt: new Date(boostExpiresAt).toISOString(),
                    message: `${item.value}x boost activated for ${item.id.includes('30m') ? '30 minutes' : '1 hour'}!`,
                };
                break;
            case 'premium':
                const premiumDays = item.value;
                const isLifetime = item.id.includes('lifetime');
                const premiumExpiresAt = isLifetime ? null : now + (premiumDays * 24 * 60 * 60 * 1000);
                await (0, index_js_2.query)(`UPDATE players SET premium_active = true, premium_expires_at = $1, premium_is_lifetime = $2 WHERE telegram_id = $3`, [premiumExpiresAt, isLifetime, telegramId]);
                reward = {
                    type: 'premium',
                    days: premiumDays,
                    expiresAt: premiumExpiresAt ? new Date(premiumExpiresAt).toISOString() : null,
                    features: ['no_ads', 'bonus_multiplier', 'exclusive_badge'],
                    message: isLifetime
                        ? 'Lifetime Premium activated! 👑'
                        : `Premium activated for ${premiumDays} days!`,
                };
                break;
        }
        // Log the purchase with revenue split
        console.log(`💫 Purchase: User ${telegramId} bought ${item.id} for ${starsAmount} stars`);
        console.log(`   💰 Revenue Split: Business ${businessShare}⭐ | Pool ${payoutPoolShare}⭐ | Reserve ${reserveShare}⭐`);
        res.json({
            success: true,
            purchase: {
                id: purchaseId,
                itemId: item.id,
                itemName: item.name,
                starsSpent: starsAmount,
                purchasedAt: new Date(now).toISOString(),
            },
            revenueSplit: {
                business: businessShare,
                payoutPool: payoutPoolShare,
                reserve: reserveShare,
            },
            reward,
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
exports.default = router;
//# sourceMappingURL=payments.js.map