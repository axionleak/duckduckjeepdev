"use strict";
// Duck Duck Jeep - Lucky Wheel / Daily Spin Routes
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const index_js_1 = require("../db/index.js");
const router = (0, express_1.Router)();
// Wheel segments with rewards
const WHEEL_SEGMENTS = [
    { id: 1, reward: 100, type: 'quack', label: '100 🪙', color: '#FFD700', probability: 20 },
    { id: 2, reward: 250, type: 'quack', label: '250 🪙', color: '#FFA500', probability: 18 },
    { id: 3, reward: 500, type: 'quack', label: '500 🪙', color: '#FF6347', probability: 15 },
    { id: 4, reward: 1000, type: 'quack', label: '1K 🪙', color: '#9370DB', probability: 12 },
    { id: 5, reward: 2500, type: 'quack', label: '2.5K 🪙', color: '#20B2AA', probability: 8 },
    { id: 6, reward: 5000, type: 'quack', label: '5K 🪙', color: '#32CD32', probability: 5 },
    { id: 7, reward: 10000, type: 'quack', label: '10K 🪙', color: '#FF1493', probability: 2 },
    { id: 8, reward: 50, type: 'energy', label: '50 ⚡', color: '#00BFFF', probability: 10 },
    { id: 9, reward: 2, type: 'boost', label: '2x 30m', color: '#8B008B', probability: 5 },
    { id: 10, reward: 1, type: 'ticket', label: '🎟️ Ticket', color: '#DAA520', probability: 3 },
    { id: 11, reward: 0, type: 'miss', label: '💨 Oops!', color: '#808080', probability: 2 },
    { id: 12, reward: 25000, type: 'quack', label: '🎉 JACKPOT', color: '#FFD700', probability: 0.5 },
];
// Normalize probabilities
const totalProbability = WHEEL_SEGMENTS.reduce((sum, s) => sum + s.probability, 0);
// ============================================
// GET /api/lucky-wheel/status/:telegramId
// Check spin availability and history
// ============================================
router.get('/status/:telegramId', async (req, res) => {
    try {
        const { telegramId } = req.params;
        // Get player's spin data
        const result = await (0, index_js_1.query)(`
      SELECT 
        last_free_spin,
        extra_spins,
        total_spins,
        best_win
      FROM players 
      WHERE telegram_id = $1
    `, [telegramId]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Player not found' });
        }
        const player = result.rows[0];
        const now = Date.now();
        const lastSpin = player.last_free_spin ? parseInt(player.last_free_spin) : 0;
        const cooldown = 24 * 60 * 60 * 1000; // 24 hours
        const nextFreeSpinAt = lastSpin + cooldown;
        const canFreeSpin = now >= nextFreeSpinAt;
        // Get recent spin history
        const historyResult = await (0, index_js_1.query)(`
      SELECT reward_type, reward_amount, created_at
      FROM spin_history
      WHERE telegram_id = $1
      ORDER BY created_at DESC
      LIMIT 10
    `, [telegramId]);
        res.json({
            success: true,
            canFreeSpin,
            nextFreeSpinAt: canFreeSpin ? null : nextFreeSpinAt,
            timeUntilFreeSpin: canFreeSpin ? 0 : nextFreeSpinAt - now,
            extraSpins: player.extra_spins || 0,
            totalSpins: player.total_spins || 0,
            bestWin: player.best_win || 0,
            history: historyResult.rows.map(r => ({
                type: r.reward_type,
                amount: parseInt(r.reward_amount),
                timestamp: parseInt(r.created_at)
            })),
            segments: WHEEL_SEGMENTS.map(s => ({
                id: s.id,
                label: s.label,
                color: s.color,
                type: s.type
            }))
        });
    }
    catch (error) {
        console.error('Get wheel status error:', error);
        res.status(500).json({ error: 'Failed to get wheel status' });
    }
});
// ============================================
// POST /api/lucky-wheel/spin
// Spin the wheel
// ============================================
router.post('/spin', async (req, res) => {
    try {
        const { telegramId, useExtra = false } = req.body;
        if (!telegramId) {
            return res.status(400).json({ error: 'Missing telegramId' });
        }
        // Get player data
        const playerResult = await (0, index_js_1.query)(`
      SELECT last_free_spin, extra_spins, quack_balance, energy, best_win
      FROM players 
      WHERE telegram_id = $1
    `, [telegramId]);
        if (playerResult.rows.length === 0) {
            return res.status(404).json({ error: 'Player not found' });
        }
        const player = playerResult.rows[0];
        const now = Date.now();
        const lastSpin = player.last_free_spin ? parseInt(player.last_free_spin) : 0;
        const cooldown = 24 * 60 * 60 * 1000;
        const canFreeSpin = now >= lastSpin + cooldown;
        const extraSpins = player.extra_spins || 0;
        // Check if can spin
        if (!canFreeSpin && !useExtra) {
            return res.status(400).json({
                error: 'Free spin not available',
                nextFreeSpinAt: lastSpin + cooldown
            });
        }
        if (useExtra && extraSpins <= 0) {
            return res.status(400).json({ error: 'No extra spins available' });
        }
        // Determine the reward using weighted random
        const random = Math.random() * totalProbability;
        let cumulative = 0;
        let selectedSegment = WHEEL_SEGMENTS[0];
        for (const segment of WHEEL_SEGMENTS) {
            cumulative += segment.probability;
            if (random <= cumulative) {
                selectedSegment = segment;
                break;
            }
        }
        // Apply the reward
        let updateQuery = '';
        let updateParams = [telegramId];
        let rewardDescription = '';
        switch (selectedSegment.type) {
            case 'quack':
                updateQuery = `
          UPDATE players SET 
            quack_balance = quack_balance + $2,
            total_earned = total_earned + $2,
            total_spins = COALESCE(total_spins, 0) + 1,
            ${useExtra ? 'extra_spins = extra_spins - 1,' : 'last_free_spin = $3,'}
            best_win = GREATEST(COALESCE(best_win, 0), $2)
          WHERE telegram_id = $1
          RETURNING quack_balance
        `;
                updateParams = useExtra
                    ? [telegramId, selectedSegment.reward]
                    : [telegramId, selectedSegment.reward, now];
                rewardDescription = `${selectedSegment.reward.toLocaleString()} QUACK`;
                break;
            case 'energy':
                updateQuery = `
          UPDATE players SET 
            energy = LEAST(max_energy, energy + $2),
            total_spins = COALESCE(total_spins, 0) + 1,
            ${useExtra ? 'extra_spins = extra_spins - 1,' : 'last_free_spin = $3,'}
            best_win = GREATEST(COALESCE(best_win, 0), 0)
          WHERE telegram_id = $1
          RETURNING energy
        `;
                updateParams = useExtra
                    ? [telegramId, selectedSegment.reward]
                    : [telegramId, selectedSegment.reward, now];
                rewardDescription = `${selectedSegment.reward} Energy`;
                break;
            case 'boost':
                const boostDuration = 30 * 60 * 1000; // 30 minutes
                const boostExpiresAt = now + boostDuration;
                updateQuery = `
          UPDATE players SET 
            boost_active = true,
            boost_multiplier = $2,
            boost_expires_at = $3,
            total_spins = COALESCE(total_spins, 0) + 1,
            ${useExtra ? 'extra_spins = extra_spins - 1,' : 'last_free_spin = $4,'}
            best_win = GREATEST(COALESCE(best_win, 0), 0)
          WHERE telegram_id = $1
        `;
                updateParams = useExtra
                    ? [telegramId, selectedSegment.reward, boostExpiresAt]
                    : [telegramId, selectedSegment.reward, boostExpiresAt, now];
                rewardDescription = `${selectedSegment.reward}x Boost for 30 minutes`;
                break;
            case 'ticket':
                updateQuery = `
          UPDATE players SET 
            extra_spins = COALESCE(extra_spins, 0) + $2,
            total_spins = COALESCE(total_spins, 0) + 1,
            ${useExtra ? 'extra_spins = extra_spins - 1 + $2,' : 'last_free_spin = $3,'}
            best_win = GREATEST(COALESCE(best_win, 0), 0)
          WHERE telegram_id = $1
        `;
                updateParams = useExtra
                    ? [telegramId, selectedSegment.reward]
                    : [telegramId, selectedSegment.reward, now];
                rewardDescription = `${selectedSegment.reward} Extra Spin Ticket`;
                break;
            case 'miss':
            default:
                updateQuery = `
          UPDATE players SET 
            total_spins = COALESCE(total_spins, 0) + 1
            ${useExtra ? ', extra_spins = extra_spins - 1' : ', last_free_spin = $2'}
          WHERE telegram_id = $1
        `;
                updateParams = useExtra ? [telegramId] : [telegramId, now];
                rewardDescription = 'Better luck next time!';
                break;
        }
        await (0, index_js_1.query)(updateQuery, updateParams);
        // Log spin history
        await (0, index_js_1.query)(`
      INSERT INTO spin_history (telegram_id, segment_id, reward_type, reward_amount, created_at)
      VALUES ($1, $2, $3, $4, $5)
    `, [telegramId, selectedSegment.id, selectedSegment.type, selectedSegment.reward, now]);
        res.json({
            success: true,
            segment: {
                id: selectedSegment.id,
                label: selectedSegment.label,
                color: selectedSegment.color,
                type: selectedSegment.type,
                reward: selectedSegment.reward
            },
            rewardDescription,
            isJackpot: selectedSegment.id === 12
        });
    }
    catch (error) {
        console.error('Spin wheel error:', error);
        res.status(500).json({ error: 'Failed to spin wheel' });
    }
});
// ============================================
// POST /api/lucky-wheel/buy-spin
// Purchase extra spins with Stars
// ============================================
router.post('/buy-spin', async (req, res) => {
    try {
        const { telegramId, quantity = 1 } = req.body;
        const starsPerSpin = 5;
        const totalStars = starsPerSpin * quantity;
        // This would integrate with Telegram Stars payment
        // For now, just add the spins (payment handled elsewhere)
        await (0, index_js_1.query)(`
      UPDATE players SET extra_spins = COALESCE(extra_spins, 0) + $2
      WHERE telegram_id = $1
    `, [telegramId, quantity]);
        res.json({
            success: true,
            spinsAdded: quantity,
            starsCost: totalStars
        });
    }
    catch (error) {
        console.error('Buy spin error:', error);
        res.status(500).json({ error: 'Failed to buy spin' });
    }
});
exports.default = router;
//# sourceMappingURL=luckyWheel.js.map