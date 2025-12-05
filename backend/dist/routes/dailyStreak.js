"use strict";
// Duck Duck Jeep - Daily Login Streak Routes
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const index_js_1 = require("../db/index.js");
const router = (0, express_1.Router)();
// Streak rewards by day
const STREAK_REWARDS = [
    { day: 1, quack: 100, bonus: null },
    { day: 2, quack: 200, bonus: null },
    { day: 3, quack: 300, bonus: 'energy_refill' },
    { day: 4, quack: 400, bonus: null },
    { day: 5, quack: 500, bonus: null },
    { day: 6, quack: 750, bonus: '2x_boost_1hr' },
    { day: 7, quack: 1000, bonus: 'mystery_box' },
    { day: 14, quack: 2500, bonus: 'premium_1day' },
    { day: 30, quack: 10000, bonus: 'exclusive_duck' },
];
function getRewardForDay(day) {
    // Find the highest matching reward tier
    let reward = STREAK_REWARDS[0];
    for (const r of STREAK_REWARDS) {
        if (day >= r.day) {
            reward = r;
        }
    }
    // Scale quack based on streak length
    const multiplier = Math.min(day / 7, 3); // Max 3x multiplier at day 21+
    return {
        quack: Math.floor(reward.quack * (1 + multiplier * 0.1)),
        bonus: reward.bonus
    };
}
// GET /api/streak/:telegramId - Get current streak info
router.get('/:telegramId', async (req, res) => {
    try {
        const { telegramId } = req.params;
        const result = await (0, index_js_1.query)(`
      SELECT streak_count, last_claim_date, streak_claimed_today
      FROM daily_streaks
      WHERE telegram_id = $1
    `, [telegramId]);
        const today = new Date().toISOString().split('T')[0];
        if (result.rows.length === 0) {
            // New player, no streak yet
            return res.json({
                success: true,
                streak: {
                    currentStreak: 0,
                    lastClaimDate: null,
                    canClaim: true,
                    todayReward: getRewardForDay(1),
                    nextReward: getRewardForDay(2),
                    streakRewards: STREAK_REWARDS.slice(0, 7)
                }
            });
        }
        const data = result.rows[0];
        const lastClaim = data.last_claim_date;
        const streakCount = data.streak_count || 0;
        // Check if already claimed today
        const claimedToday = lastClaim === today;
        // Check if streak is still valid (claimed yesterday)
        const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
        const streakValid = lastClaim === yesterday || lastClaim === today;
        const currentStreak = streakValid ? streakCount : 0;
        res.json({
            success: true,
            streak: {
                currentStreak,
                lastClaimDate: lastClaim,
                canClaim: !claimedToday,
                todayReward: getRewardForDay(currentStreak + 1),
                nextReward: getRewardForDay(currentStreak + 2),
                streakRewards: STREAK_REWARDS.slice(0, 7)
            }
        });
    }
    catch (error) {
        console.error('Get streak error:', error);
        res.status(500).json({ error: 'Failed to get streak' });
    }
});
// POST /api/streak/:telegramId/claim - Claim daily reward
router.post('/:telegramId/claim', async (req, res) => {
    try {
        const { telegramId } = req.params;
        const today = new Date().toISOString().split('T')[0];
        const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
        // Get current streak
        const result = await (0, index_js_1.query)(`
      SELECT streak_count, last_claim_date
      FROM daily_streaks
      WHERE telegram_id = $1
    `, [telegramId]);
        let currentStreak = 0;
        let isNewRecord = false;
        if (result.rows.length > 0) {
            const data = result.rows[0];
            // Already claimed today
            if (data.last_claim_date === today) {
                return res.status(400).json({ error: 'Already claimed today' });
            }
            // Continue streak if claimed yesterday
            if (data.last_claim_date === yesterday) {
                currentStreak = data.streak_count;
            }
        }
        // Increment streak
        const newStreak = currentStreak + 1;
        const reward = getRewardForDay(newStreak);
        // Upsert streak record
        await (0, index_js_1.query)(`
      INSERT INTO daily_streaks (telegram_id, streak_count, last_claim_date, highest_streak)
      VALUES ($1, $2, $3, $2)
      ON CONFLICT (telegram_id) 
      DO UPDATE SET 
        streak_count = $2,
        last_claim_date = $3,
        highest_streak = GREATEST(daily_streaks.highest_streak, $2)
    `, [telegramId, newStreak, today]);
        // Add QUACK reward to player
        const updateResult = await (0, index_js_1.query)(`
      UPDATE players 
      SET quack_balance = quack_balance + $1,
          total_earned = total_earned + $1
      WHERE telegram_id = $2
      RETURNING quack_balance
    `, [reward.quack, telegramId]);
        // Apply bonus if any
        let bonusApplied = null;
        if (reward.bonus) {
            bonusApplied = await applyBonus(telegramId, reward.bonus);
        }
        // Check if new record
        const recordResult = await (0, index_js_1.query)(`
      SELECT highest_streak FROM daily_streaks WHERE telegram_id = $1
    `, [telegramId]);
        isNewRecord = recordResult.rows[0]?.highest_streak === newStreak && newStreak > 1;
        res.json({
            success: true,
            claimed: {
                day: newStreak,
                quack: reward.quack,
                bonus: bonusApplied,
                newBalance: updateResult.rows[0]?.quack_balance,
                isNewRecord
            },
            nextReward: getRewardForDay(newStreak + 1)
        });
    }
    catch (error) {
        console.error('Claim streak error:', error);
        res.status(500).json({ error: 'Failed to claim streak' });
    }
});
async function applyBonus(telegramId, bonus) {
    switch (bonus) {
        case 'energy_refill':
            await (0, index_js_1.query)(`UPDATE players SET energy = max_energy WHERE telegram_id = $1`, [telegramId]);
            return 'Full energy refill!';
        case '2x_boost_1hr':
            const boostExpires = Date.now() + 3600000;
            await (0, index_js_1.query)(`
        UPDATE players SET boost_active = true, boost_multiplier = 2, boost_expires_at = $1 
        WHERE telegram_id = $2
      `, [boostExpires, telegramId]);
            return '2x earnings boost for 1 hour!';
        case 'premium_1day':
            const premiumExpires = Date.now() + 86400000;
            await (0, index_js_1.query)(`
        UPDATE players SET premium_active = true, premium_expires_at = $1 
        WHERE telegram_id = $2
      `, [premiumExpires, telegramId]);
            return 'Premium for 24 hours!';
        case 'mystery_box':
            // Random reward
            const rewards = [500, 1000, 2000, 5000];
            const randomReward = rewards[Math.floor(Math.random() * rewards.length)];
            await (0, index_js_1.query)(`
        UPDATE players SET quack_balance = quack_balance + $1, total_earned = total_earned + $1
        WHERE telegram_id = $2
      `, [randomReward, telegramId]);
            return `Mystery box: ${randomReward} QUACK!`;
        default:
            return bonus;
    }
}
exports.default = router;
//# sourceMappingURL=dailyStreak.js.map