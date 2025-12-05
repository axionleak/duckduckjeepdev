"use strict";
// Duck Duck Jeep - Mystery Box Routes
// Every 100th box opened triggers 20% conservation (double the normal 10%) for 2 hours!
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const index_js_1 = require("../db/index.js");
const router = (0, express_1.Router)();
// Conservation boost duration: 2 hours
const CONSERVATION_BOOST_DURATION = 2 * 60 * 60 * 1000; // 2 hours in ms
const CONSERVATION_BOOST_INTERVAL = 100; // Every 100th box
// Box types
const BOX_TYPES = {
    common: {
        id: 'common',
        name: 'Common Box',
        description: 'Basic rewards',
        starsPrice: 5,
        quackPrice: 1000,
        icon: '📦',
        color: '#8B4513',
        rewards: [
            { type: 'quack', min: 100, max: 500, weight: 40 },
            { type: 'quack', min: 500, max: 1000, weight: 30 },
            { type: 'energy', min: 25, max: 50, weight: 20 },
            { type: 'spin_ticket', amount: 1, weight: 10 },
        ]
    },
    rare: {
        id: 'rare',
        name: 'Rare Box',
        description: 'Better rewards',
        starsPrice: 15,
        quackPrice: 5000,
        icon: '🎁',
        color: '#4169E1',
        rewards: [
            { type: 'quack', min: 500, max: 2000, weight: 35 },
            { type: 'quack', min: 2000, max: 5000, weight: 25 },
            { type: 'energy', min: 50, max: 100, weight: 15 },
            { type: 'boost_2x_30m', weight: 15 },
            { type: 'spin_ticket', amount: 2, weight: 10 },
        ]
    },
    epic: {
        id: 'epic',
        name: 'Epic Box',
        description: 'Awesome rewards!',
        starsPrice: 35,
        quackPrice: 15000,
        icon: '💎',
        color: '#9932CC',
        rewards: [
            { type: 'quack', min: 2500, max: 7500, weight: 30 },
            { type: 'quack', min: 7500, max: 15000, weight: 20 },
            { type: 'boost_3x_1h', weight: 20 },
            { type: 'energy_full', weight: 15 },
            { type: 'spin_ticket', amount: 3, weight: 10 },
            { type: 'premium_1d', weight: 5 },
        ]
    },
    legendary: {
        id: 'legendary',
        name: 'Legendary Box',
        description: 'Incredible rewards!',
        starsPrice: 100,
        quackPrice: 50000,
        icon: '👑',
        color: '#FFD700',
        rewards: [
            { type: 'quack', min: 10000, max: 25000, weight: 25 },
            { type: 'quack', min: 25000, max: 50000, weight: 15 },
            { type: 'quack', min: 50000, max: 100000, weight: 5 },
            { type: 'boost_5x_1h', weight: 15 },
            { type: 'premium_7d', weight: 10 },
            { type: 'spin_ticket', amount: 5, weight: 15 },
            { type: 'jackpot', min: 100000, max: 250000, weight: 5 },
            { type: 'mystery_duck', weight: 10 },
        ]
    }
};
// Helper to pick random reward
function pickReward(rewards) {
    const totalWeight = rewards.reduce((sum, r) => sum + r.weight, 0);
    let random = Math.random() * totalWeight;
    for (const reward of rewards) {
        random -= reward.weight;
        if (random <= 0) {
            return reward;
        }
    }
    return rewards[0];
}
// Helper to check if conservation boost is active
async function isConservationBoostActive() {
    const now = Date.now();
    const result = await (0, index_js_1.query)(`
    SELECT triggered_by, expires_at FROM conservation_boost 
    WHERE expires_at > $1 
    ORDER BY expires_at DESC 
    LIMIT 1
  `, [now]);
    if (result.rows.length > 0) {
        return {
            active: true,
            expiresAt: parseInt(result.rows[0].expires_at),
            triggeredBy: result.rows[0].triggered_by
        };
    }
    return { active: false, expiresAt: null, triggeredBy: null };
}
// Helper to get current conservation percentage
async function getConservationPercentage() {
    const boost = await isConservationBoostActive();
    return boost.active ? 20 : 10; // 20% during boost, 10% normally
}
// ============================================
// GET /api/mystery-box/types
// Get available box types
// ============================================
router.get('/types', async (req, res) => {
    try {
        const boxes = Object.values(BOX_TYPES).map(box => ({
            id: box.id,
            name: box.name,
            description: box.description,
            starsPrice: box.starsPrice,
            quackPrice: box.quackPrice,
            icon: box.icon,
            color: box.color
        }));
        // Get conservation boost status
        const conservationBoost = await isConservationBoostActive();
        const conservationPercentage = conservationBoost.active ? 20 : 10;
        // Get global box count
        const statsResult = await (0, index_js_1.query)(`SELECT value FROM global_stats WHERE id = 'total_boxes_opened'`);
        const totalBoxesOpened = parseInt(statsResult.rows[0]?.value) || 0;
        const boxesUntilBoost = CONSERVATION_BOOST_INTERVAL - (totalBoxesOpened % CONSERVATION_BOOST_INTERVAL);
        res.json({
            success: true,
            boxes,
            stats: {
                totalBoxesOpened,
                boxesUntilBoost,
                conservationPercentage,
                conservationBoostActive: conservationBoost.active,
                conservationBoostExpiresAt: conservationBoost.expiresAt,
                conservationBoostTriggeredBy: conservationBoost.triggeredBy
            }
        });
    }
    catch (error) {
        console.error('Get box types error:', error);
        res.status(500).json({ error: 'Failed to get box types' });
    }
});
// ============================================
// POST /api/mystery-box/open
// Open a mystery box
// ============================================
router.post('/open', async (req, res) => {
    try {
        const { telegramId, boxType, paymentType = 'quack' } = req.body;
        if (!telegramId || !boxType) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        const box = BOX_TYPES[boxType];
        if (!box) {
            return res.status(404).json({ error: 'Box type not found' });
        }
        // Get player
        const playerResult = await (0, index_js_1.query)(`
      SELECT quack_balance, energy, max_energy FROM players WHERE telegram_id = $1
    `, [telegramId]);
        if (playerResult.rows.length === 0) {
            return res.status(404).json({ error: 'Player not found' });
        }
        const player = playerResult.rows[0];
        // Check if can afford
        if (paymentType === 'quack') {
            if (player.quack_balance < box.quackPrice) {
                return res.status(400).json({ error: 'Not enough QUACK' });
            }
            // Deduct cost
            await (0, index_js_1.query)(`
        UPDATE players SET quack_balance = quack_balance - $2 WHERE telegram_id = $1
      `, [telegramId, box.quackPrice]);
        }
        // Stars payment would be handled via Telegram invoice
        // Pick a random reward
        const reward = pickReward(box.rewards);
        const now = Date.now();
        let rewardValue = 0;
        let rewardDescription = '';
        let rewardIcon = '';
        switch (reward.type) {
            case 'quack':
                rewardValue = Math.floor(Math.random() * (reward.max - reward.min + 1)) + reward.min;
                await (0, index_js_1.query)(`
          UPDATE players SET 
            quack_balance = quack_balance + $2,
            total_earned = total_earned + $2
          WHERE telegram_id = $1
        `, [telegramId, rewardValue]);
                rewardDescription = `${rewardValue.toLocaleString()} QUACK`;
                rewardIcon = '🪙';
                break;
            case 'energy':
                rewardValue = Math.floor(Math.random() * (reward.max - reward.min + 1)) + reward.min;
                await (0, index_js_1.query)(`
          UPDATE players SET energy = LEAST(max_energy, energy + $2) WHERE telegram_id = $1
        `, [telegramId, rewardValue]);
                rewardDescription = `${rewardValue} Energy`;
                rewardIcon = '⚡';
                break;
            case 'energy_full':
                await (0, index_js_1.query)(`
          UPDATE players SET energy = max_energy WHERE telegram_id = $1
        `, [telegramId]);
                rewardDescription = 'Full Energy Restore!';
                rewardIcon = '⚡';
                rewardValue = player.max_energy;
                break;
            case 'spin_ticket':
                rewardValue = reward.amount;
                await (0, index_js_1.query)(`
          UPDATE players SET extra_spins = COALESCE(extra_spins, 0) + $2 WHERE telegram_id = $1
        `, [telegramId, rewardValue]);
                rewardDescription = `${rewardValue} Spin Ticket${rewardValue > 1 ? 's' : ''}`;
                rewardIcon = '🎟️';
                break;
            case 'boost_2x_30m':
                const boost2xExpires = now + 30 * 60 * 1000;
                await (0, index_js_1.query)(`
          UPDATE players SET boost_active = true, boost_multiplier = 2, boost_expires_at = $2 WHERE telegram_id = $1
        `, [telegramId, boost2xExpires]);
                rewardDescription = '2x Boost (30 min)';
                rewardIcon = '⚡';
                rewardValue = 2;
                break;
            case 'boost_3x_1h':
                const boost3xExpires = now + 60 * 60 * 1000;
                await (0, index_js_1.query)(`
          UPDATE players SET boost_active = true, boost_multiplier = 3, boost_expires_at = $2 WHERE telegram_id = $1
        `, [telegramId, boost3xExpires]);
                rewardDescription = '3x Boost (1 hour)';
                rewardIcon = '🔥';
                rewardValue = 3;
                break;
            case 'boost_5x_1h':
                const boost5xExpires = now + 60 * 60 * 1000;
                await (0, index_js_1.query)(`
          UPDATE players SET boost_active = true, boost_multiplier = 5, boost_expires_at = $2 WHERE telegram_id = $1
        `, [telegramId, boost5xExpires]);
                rewardDescription = '5x Boost (1 hour)!';
                rewardIcon = '💎';
                rewardValue = 5;
                break;
            case 'premium_1d':
                const premium1dExpires = now + 24 * 60 * 60 * 1000;
                await (0, index_js_1.query)(`
          UPDATE players SET premium_active = true, premium_expires_at = $2 WHERE telegram_id = $1
        `, [telegramId, premium1dExpires]);
                rewardDescription = '1 Day Premium!';
                rewardIcon = '⭐';
                rewardValue = 1;
                break;
            case 'premium_7d':
                const premium7dExpires = now + 7 * 24 * 60 * 60 * 1000;
                await (0, index_js_1.query)(`
          UPDATE players SET premium_active = true, premium_expires_at = $2 WHERE telegram_id = $1
        `, [telegramId, premium7dExpires]);
                rewardDescription = '7 Days Premium!';
                rewardIcon = '🌟';
                rewardValue = 7;
                break;
            case 'jackpot':
                rewardValue = Math.floor(Math.random() * (reward.max - reward.min + 1)) + reward.min;
                await (0, index_js_1.query)(`
          UPDATE players SET 
            quack_balance = quack_balance + $2,
            total_earned = total_earned + $2
          WHERE telegram_id = $1
        `, [telegramId, rewardValue]);
                rewardDescription = `🎉 JACKPOT! ${rewardValue.toLocaleString()} QUACK`;
                rewardIcon = '🎉';
                break;
            case 'mystery_duck':
                // Unlock a random duck
                rewardDescription = 'Mystery Duck Unlock!';
                rewardIcon = '🦆';
                rewardValue = 1;
                // Duck unlock logic would go here
                break;
            default:
                rewardValue = 100;
                rewardDescription = '100 QUACK';
                rewardIcon = '🪙';
        }
        // Log the box opening
        await (0, index_js_1.query)(`
      INSERT INTO box_history (telegram_id, box_type, reward_type, reward_value, created_at)
      VALUES ($1, $2, $3, $4, $5)
    `, [telegramId, boxType, reward.type, rewardValue, now]);
        // Increment global box counter and check for 100th box
        const updateResult = await (0, index_js_1.query)(`
      UPDATE global_stats 
      SET value = value + 1, last_updated = $1 
      WHERE id = 'total_boxes_opened'
      RETURNING value
    `, [now]);
        const newTotal = parseInt(updateResult.rows[0]?.value) || 0;
        let triggeredConservationBoost = false;
        let conservationBoostExpiresAt = null;
        // Check if this is the 100th box (or multiple thereof)
        if (newTotal % CONSERVATION_BOOST_INTERVAL === 0) {
            // Trigger conservation boost! 🦆
            const boostExpires = now + CONSERVATION_BOOST_DURATION;
            await (0, index_js_1.query)(`
        INSERT INTO conservation_boost (triggered_by, box_number, boost_percentage, started_at, expires_at)
        VALUES ($1, $2, 20, $3, $4)
      `, [telegramId, newTotal, now, boostExpires]);
            triggeredConservationBoost = true;
            conservationBoostExpiresAt = boostExpires;
            console.log(`🦆 Conservation Boost triggered by ${telegramId}! Box #${newTotal} - 20% for 2 hours!`);
        }
        // Get username for triggered by display
        let triggeredByUsername = null;
        if (triggeredConservationBoost) {
            const userResult = await (0, index_js_1.query)(`SELECT username FROM players WHERE telegram_id = $1`, [telegramId]);
            triggeredByUsername = userResult.rows[0]?.username || `Duck${telegramId.slice(0, 6)}`;
        }
        res.json({
            success: true,
            box: {
                id: box.id,
                name: box.name,
                icon: box.icon
            },
            reward: {
                type: reward.type,
                value: rewardValue,
                description: rewardDescription,
                icon: rewardIcon,
                isJackpot: reward.type === 'jackpot'
            },
            stats: {
                globalBoxNumber: newTotal,
                triggeredConservationBoost,
                conservationBoostExpiresAt,
                triggeredByUsername,
                boxesUntilNextBoost: CONSERVATION_BOOST_INTERVAL - (newTotal % CONSERVATION_BOOST_INTERVAL)
            }
        });
    }
    catch (error) {
        console.error('Open box error:', error);
        res.status(500).json({ error: 'Failed to open box' });
    }
});
// ============================================
// GET /api/mystery-box/history/:telegramId
// Get box opening history
// ============================================
router.get('/history/:telegramId', async (req, res) => {
    try {
        const { telegramId } = req.params;
        const limit = parseInt(req.query.limit) || 20;
        const result = await (0, index_js_1.query)(`
      SELECT box_type, reward_type, reward_value, created_at
      FROM box_history
      WHERE telegram_id = $1
      ORDER BY created_at DESC
      LIMIT $2
    `, [telegramId, limit]);
        const history = result.rows.map(r => ({
            boxType: r.box_type,
            rewardType: r.reward_type,
            rewardValue: parseInt(r.reward_value),
            timestamp: parseInt(r.created_at)
        }));
        res.json({ success: true, history });
    }
    catch (error) {
        console.error('Get box history error:', error);
        res.status(500).json({ error: 'Failed to get history' });
    }
});
exports.default = router;
//# sourceMappingURL=mysteryBox.js.map