"use strict";
// Telegram Stars Payment Routes for Duck Duck Jeep
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const index_js_1 = require("../bot/index.js");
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
        let reward = {};
        switch (item.type) {
            case 'coins':
                reward = {
                    type: 'coins',
                    amount: item.value,
                    message: `Added ${item.value.toLocaleString()} coins to your account!`,
                };
                break;
            case 'boost':
                const boostDuration = item.id.includes('30m') ? 30 * 60 * 1000 : 60 * 60 * 1000;
                reward = {
                    type: 'boost',
                    multiplier: item.value,
                    duration: boostDuration,
                    expiresAt: new Date(Date.now() + boostDuration).toISOString(),
                    message: `${item.value}x boost activated for ${item.id.includes('30m') ? '30 minutes' : '1 hour'}!`,
                };
                break;
            case 'premium':
                const premiumDays = item.value;
                const expiresAt = new Date(Date.now() + premiumDays * 24 * 60 * 60 * 1000);
                reward = {
                    type: 'premium',
                    days: premiumDays,
                    expiresAt: expiresAt.toISOString(),
                    features: ['no_ads', 'bonus_multiplier', 'exclusive_badge'],
                    message: item.id.includes('lifetime')
                        ? 'Lifetime Premium activated! 👑'
                        : `Premium activated for ${premiumDays} days!`,
                };
                break;
        }
        // Log the purchase
        console.log(`💫 Purchase: User ${telegramId} bought ${item.id} for ${item.starsPrice} stars`);
        res.json({
            success: true,
            purchase: {
                itemId: item.id,
                itemName: item.name,
                starsSpent: item.starsPrice,
                purchasedAt: new Date().toISOString(),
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