"use strict";
// Duck Duck Jeep - Enhanced Boosts Routes
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const index_js_1 = require("../db/index.js");
const router = (0, express_1.Router)();
// Available boosts
const BOOSTS = {
    '2x_1hr': {
        id: '2x_1hr',
        name: '2x Boost (1 Hour)',
        description: 'Double your earnings for 1 hour',
        multiplier: 2,
        duration: 3600000,
        quackCost: 2000,
        starsCost: 10,
        icon: '⚡'
    },
    '3x_1hr': {
        id: '3x_1hr',
        name: '3x Boost (1 Hour)',
        description: 'Triple your earnings for 1 hour',
        multiplier: 3,
        duration: 3600000,
        quackCost: 5000,
        starsCost: 25,
        icon: '🔥'
    },
    '2x_3hr': {
        id: '2x_3hr',
        name: '2x Boost (3 Hours)',
        description: 'Double your earnings for 3 hours',
        multiplier: 2,
        duration: 10800000,
        quackCost: 5000,
        starsCost: 25,
        icon: '⚡'
    },
    '5x_30min': {
        id: '5x_30min',
        name: '5x Boost (30 Min)',
        description: '5x earnings for 30 minutes!',
        multiplier: 5,
        duration: 1800000,
        quackCost: 10000,
        starsCost: 50,
        icon: '💎'
    },
    'energy_refill': {
        id: 'energy_refill',
        name: 'Energy Refill',
        description: 'Instantly refill your energy',
        multiplier: 0,
        duration: 0,
        quackCost: 500,
        starsCost: 5,
        icon: '🔋'
    },
    'auto_tap_1hr': {
        id: 'auto_tap_1hr',
        name: 'Auto-Tap (1 Hour)',
        description: 'Automatically tap once per second',
        multiplier: 0,
        duration: 3600000,
        quackCost: 3000,
        starsCost: 15,
        icon: '🤖'
    }
};
// GET /api/boosts - Get available boosts
router.get('/', async (req, res) => {
    try {
        res.json({
            success: true,
            boosts: Object.values(BOOSTS)
        });
    }
    catch (error) {
        console.error('Get boosts error:', error);
        res.status(500).json({ error: 'Failed to get boosts' });
    }
});
// GET /api/boosts/:telegramId/active - Get player's active boosts
router.get('/:telegramId/active', async (req, res) => {
    try {
        const { telegramId } = req.params;
        const result = await (0, index_js_1.query)(`
      SELECT boost_active, boost_multiplier, boost_expires_at, auto_tap_expires_at
      FROM players WHERE telegram_id = $1
    `, [telegramId]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Player not found' });
        }
        const player = result.rows[0];
        const now = Date.now();
        const activeBoosts = [];
        if (player.boost_active && player.boost_expires_at > now) {
            activeBoosts.push({
                type: 'multiplier',
                multiplier: player.boost_multiplier,
                expiresAt: parseInt(player.boost_expires_at),
                timeRemaining: parseInt(player.boost_expires_at) - now
            });
        }
        if (player.auto_tap_expires_at && player.auto_tap_expires_at > now) {
            activeBoosts.push({
                type: 'auto_tap',
                expiresAt: parseInt(player.auto_tap_expires_at),
                timeRemaining: parseInt(player.auto_tap_expires_at) - now
            });
        }
        res.json({
            success: true,
            activeBoosts,
            hasMultiplier: activeBoosts.some(b => b.type === 'multiplier'),
            hasAutoTap: activeBoosts.some(b => b.type === 'auto_tap')
        });
    }
    catch (error) {
        console.error('Get active boosts error:', error);
        res.status(500).json({ error: 'Failed to get active boosts' });
    }
});
// POST /api/boosts/:telegramId/activate - Activate a boost (with QUACK)
router.post('/:telegramId/activate', async (req, res) => {
    try {
        const { telegramId } = req.params;
        const { boostId } = req.body;
        const boost = BOOSTS[boostId];
        if (!boost) {
            return res.status(400).json({ error: 'Invalid boost' });
        }
        // Get player
        const playerResult = await (0, index_js_1.query)('SELECT quack_balance, boost_active, boost_expires_at FROM players WHERE telegram_id = $1', [telegramId]);
        if (playerResult.rows.length === 0) {
            return res.status(404).json({ error: 'Player not found' });
        }
        const player = playerResult.rows[0];
        // Check balance
        if (player.quack_balance < boost.quackCost) {
            return res.status(400).json({
                error: 'Not enough QUACK',
                required: boost.quackCost,
                current: player.quack_balance
            });
        }
        // Apply boost
        const now = Date.now();
        let updateQuery = '';
        let updateParams = [];
        if (boost.id === 'energy_refill') {
            // Energy refill
            updateQuery = `
        UPDATE players 
        SET quack_balance = quack_balance - $1, energy = max_energy
        WHERE telegram_id = $2
        RETURNING quack_balance, energy
      `;
            updateParams = [boost.quackCost, telegramId];
        }
        else if (boost.id === 'auto_tap_1hr') {
            // Auto-tap boost
            const expiresAt = now + boost.duration;
            updateQuery = `
        UPDATE players 
        SET quack_balance = quack_balance - $1, auto_tap_expires_at = $2
        WHERE telegram_id = $3
        RETURNING quack_balance
      `;
            updateParams = [boost.quackCost, expiresAt, telegramId];
        }
        else {
            // Multiplier boost - extend if already active
            let newExpiry = now + boost.duration;
            if (player.boost_active && player.boost_expires_at > now) {
                // Add time to existing boost
                newExpiry = parseInt(player.boost_expires_at) + boost.duration;
            }
            updateQuery = `
        UPDATE players 
        SET quack_balance = quack_balance - $1, 
            boost_active = true, 
            boost_multiplier = GREATEST(boost_multiplier, $2),
            boost_expires_at = $3
        WHERE telegram_id = $4
        RETURNING quack_balance, boost_multiplier, boost_expires_at
      `;
            updateParams = [boost.quackCost, boost.multiplier, newExpiry, telegramId];
        }
        const result = await (0, index_js_1.query)(updateQuery, updateParams);
        res.json({
            success: true,
            boost: boost.name,
            cost: boost.quackCost,
            newBalance: parseInt(result.rows[0].quack_balance),
            expiresAt: result.rows[0].boost_expires_at ? parseInt(result.rows[0].boost_expires_at) : null,
            multiplier: result.rows[0].boost_multiplier || boost.multiplier
        });
    }
    catch (error) {
        console.error('Activate boost error:', error);
        res.status(500).json({ error: 'Failed to activate boost' });
    }
});
// POST /api/boosts/:telegramId/activate-stars - Activate boost with Stars
router.post('/:telegramId/activate-stars', async (req, res) => {
    try {
        const { telegramId } = req.params;
        const { boostId, paymentId } = req.body;
        const boost = BOOSTS[boostId];
        if (!boost) {
            return res.status(400).json({ error: 'Invalid boost' });
        }
        // In production, verify the Stars payment with Telegram
        // For now, we trust the paymentId
        // Apply boost
        const now = Date.now();
        let updateQuery = '';
        let updateParams = [];
        if (boost.id === 'energy_refill') {
            updateQuery = `UPDATE players SET energy = max_energy WHERE telegram_id = $1 RETURNING energy`;
            updateParams = [telegramId];
        }
        else if (boost.id === 'auto_tap_1hr') {
            const expiresAt = now + boost.duration;
            updateQuery = `UPDATE players SET auto_tap_expires_at = $1 WHERE telegram_id = $2 RETURNING auto_tap_expires_at`;
            updateParams = [expiresAt, telegramId];
        }
        else {
            const expiresAt = now + boost.duration;
            updateQuery = `
        UPDATE players 
        SET boost_active = true, boost_multiplier = $1, boost_expires_at = $2
        WHERE telegram_id = $3
        RETURNING boost_multiplier, boost_expires_at
      `;
            updateParams = [boost.multiplier, expiresAt, telegramId];
        }
        const result = await (0, index_js_1.query)(updateQuery, updateParams);
        // Record purchase
        await (0, index_js_1.query)(`
      INSERT INTO purchases (player_id, telegram_id, item_id, stars_spent, telegram_payment_id, created_at)
      VALUES ((SELECT id FROM players WHERE telegram_id = $1), $1, $2, $3, $4, $5)
    `, [telegramId, boostId, boost.starsCost, paymentId, now]);
        res.json({
            success: true,
            boost: boost.name,
            starsSpent: boost.starsCost,
            expiresAt: result.rows[0]?.boost_expires_at ? parseInt(result.rows[0].boost_expires_at) : null
        });
    }
    catch (error) {
        console.error('Activate boost with stars error:', error);
        res.status(500).json({ error: 'Failed to activate boost' });
    }
});
exports.default = router;
//# sourceMappingURL=boosts.js.map