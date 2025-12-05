"use strict";
// Duck Duck Jeep - Achievements System Routes
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const index_js_1 = require("../db/index.js");
const router = (0, express_1.Router)();
// Achievement definitions
const ACHIEVEMENTS = {
    // Tapping achievements
    first_tap: { id: 'first_tap', name: 'First Quack', description: 'Tap for the first time', icon: '🐣', category: 'tapping', requirement: 1, reward: 100 },
    tap_100: { id: 'tap_100', name: 'Tap Beginner', description: 'Tap 100 times', icon: '👆', category: 'tapping', requirement: 100, reward: 250 },
    tap_1000: { id: 'tap_1000', name: 'Tap Enthusiast', description: 'Tap 1,000 times', icon: '✋', category: 'tapping', requirement: 1000, reward: 500 },
    tap_10000: { id: 'tap_10000', name: 'Tap Master', description: 'Tap 10,000 times', icon: '🖐️', category: 'tapping', requirement: 10000, reward: 2500 },
    tap_100000: { id: 'tap_100000', name: 'Tap Legend', description: 'Tap 100,000 times', icon: '💪', category: 'tapping', requirement: 100000, reward: 10000 },
    tap_1000000: { id: 'tap_1000000', name: 'Tap God', description: 'Tap 1,000,000 times', icon: '👑', category: 'tapping', requirement: 1000000, reward: 50000 },
    // Earning achievements
    earn_1k: { id: 'earn_1k', name: 'First Thousand', description: 'Earn 1,000 QUACK total', icon: '🪙', category: 'earning', requirement: 1000, reward: 100 },
    earn_10k: { id: 'earn_10k', name: 'Coin Collector', description: 'Earn 10,000 QUACK total', icon: '💰', category: 'earning', requirement: 10000, reward: 500 },
    earn_100k: { id: 'earn_100k', name: 'Money Maker', description: 'Earn 100,000 QUACK total', icon: '💎', category: 'earning', requirement: 100000, reward: 2500 },
    earn_1m: { id: 'earn_1m', name: 'Millionaire', description: 'Earn 1,000,000 QUACK total', icon: '🤑', category: 'earning', requirement: 1000000, reward: 25000 },
    earn_10m: { id: 'earn_10m', name: 'Multi-Millionaire', description: 'Earn 10,000,000 QUACK total', icon: '💸', category: 'earning', requirement: 10000000, reward: 100000 },
    earn_100m: { id: 'earn_100m', name: 'Duck Billionaire', description: 'Earn 100,000,000 QUACK total', icon: '🏆', category: 'earning', requirement: 100000000, reward: 500000 },
    // Streak achievements
    streak_3: { id: 'streak_3', name: 'Getting Started', description: '3 day login streak', icon: '🔥', category: 'streak', requirement: 3, reward: 500 },
    streak_7: { id: 'streak_7', name: 'Week Warrior', description: '7 day login streak', icon: '🔥', category: 'streak', requirement: 7, reward: 1500 },
    streak_14: { id: 'streak_14', name: 'Two Week Champion', description: '14 day login streak', icon: '🔥', category: 'streak', requirement: 14, reward: 3500 },
    streak_30: { id: 'streak_30', name: 'Monthly Master', description: '30 day login streak', icon: '🔥', category: 'streak', requirement: 30, reward: 10000 },
    streak_100: { id: 'streak_100', name: 'Dedicated Duck', description: '100 day login streak', icon: '🏅', category: 'streak', requirement: 100, reward: 50000 },
    streak_365: { id: 'streak_365', name: 'Year of the Duck', description: '365 day login streak', icon: '🎖️', category: 'streak', requirement: 365, reward: 250000 },
    // Referral achievements
    refer_1: { id: 'refer_1', name: 'First Friend', description: 'Refer 1 friend', icon: '👥', category: 'social', requirement: 1, reward: 500 },
    refer_5: { id: 'refer_5', name: 'Squad Builder', description: 'Refer 5 friends', icon: '👥', category: 'social', requirement: 5, reward: 2500 },
    refer_10: { id: 'refer_10', name: 'Influencer', description: 'Refer 10 friends', icon: '📢', category: 'social', requirement: 10, reward: 5000 },
    refer_25: { id: 'refer_25', name: 'Community Leader', description: 'Refer 25 friends', icon: '🌟', category: 'social', requirement: 25, reward: 15000 },
    refer_50: { id: 'refer_50', name: 'Duck Ambassador', description: 'Refer 50 friends', icon: '🦆', category: 'social', requirement: 50, reward: 35000 },
    refer_100: { id: 'refer_100', name: 'Legendary Recruiter', description: 'Refer 100 friends', icon: '👑', category: 'social', requirement: 100, reward: 100000 },
    // Squad achievements
    join_squad: { id: 'join_squad', name: 'Team Player', description: 'Join a squad', icon: '🤝', category: 'social', requirement: 1, reward: 250 },
    create_squad: { id: 'create_squad', name: 'Squad Leader', description: 'Create a squad', icon: '⚔️', category: 'social', requirement: 1, reward: 500 },
    squad_top_10: { id: 'squad_top_10', name: 'Top 10 Squad', description: 'Be in a top 10 squad', icon: '🏆', category: 'social', requirement: 1, reward: 5000 },
    // Racing achievements
    first_race: { id: 'first_race', name: 'Racer', description: 'Complete your first race', icon: '🏎️', category: 'racing', requirement: 1, reward: 250 },
    win_race: { id: 'win_race', name: 'Winner', description: 'Win a race', icon: '🥇', category: 'racing', requirement: 1, reward: 500 },
    win_10_races: { id: 'win_10_races', name: 'Racing Pro', description: 'Win 10 races', icon: '🏁', category: 'racing', requirement: 10, reward: 5000 },
    win_50_races: { id: 'win_50_races', name: 'Racing Legend', description: 'Win 50 races', icon: '🏆', category: 'racing', requirement: 50, reward: 25000 },
    // Lucky wheel achievements
    first_spin: { id: 'first_spin', name: 'Lucky Duck', description: 'Spin the wheel', icon: '🎰', category: 'wheel', requirement: 1, reward: 100 },
    spin_10: { id: 'spin_10', name: 'Regular Spinner', description: 'Spin 10 times', icon: '🎡', category: 'wheel', requirement: 10, reward: 500 },
    jackpot: { id: 'jackpot', name: 'JACKPOT!', description: 'Hit the jackpot', icon: '🎉', category: 'wheel', requirement: 1, reward: 10000 },
    // Special achievements
    premium_member: { id: 'premium_member', name: 'Premium Duck', description: 'Get premium', icon: '⭐', category: 'special', requirement: 1, reward: 1000 },
    early_adopter: { id: 'early_adopter', name: 'Early Adopter', description: 'Joined in first month', icon: '🌅', category: 'special', requirement: 1, reward: 5000 },
    collector: { id: 'collector', name: 'Collector', description: 'Unlock all ducks', icon: '🦆', category: 'special', requirement: 1, reward: 10000 },
};
// ============================================
// GET /api/achievements/:telegramId
// Get player's achievements
// ============================================
router.get('/:telegramId', async (req, res) => {
    try {
        const { telegramId } = req.params;
        // Get player stats for progress calculation
        const playerResult = await (0, index_js_1.query)(`
      SELECT 
        total_taps,
        total_earned,
        referral_count,
        created_at
      FROM players 
      WHERE telegram_id = $1
    `, [telegramId]);
        if (playerResult.rows.length === 0) {
            return res.status(404).json({ error: 'Player not found' });
        }
        // Get streak data
        const streakResult = await (0, index_js_1.query)(`
      SELECT streak_count as current_streak, highest_streak
      FROM daily_streaks
      WHERE telegram_id = $1
    `, [telegramId]);
        // Get race wins
        const raceResult = await (0, index_js_1.query)(`
      SELECT COUNT(*) as wins
      FROM race_results
      WHERE telegram_id = $1 AND position = 1
    `, [telegramId]);
        // Get completed achievements
        const completedResult = await (0, index_js_1.query)(`
      SELECT achievement_id, unlocked_at
      FROM achievements
      WHERE telegram_id = $1
    `, [telegramId]);
        const player = playerResult.rows[0];
        const streak = streakResult.rows[0] || { current_streak: 0, highest_streak: 0 };
        const raceWins = parseInt(raceResult.rows[0]?.wins || '0');
        const completedMap = new Map(completedResult.rows.map(r => [r.achievement_id, parseInt(r.unlocked_at)]));
        // Calculate progress for each achievement
        const achievements = Object.values(ACHIEVEMENTS).map(achievement => {
            let progress = 0;
            let current = 0;
            switch (achievement.category) {
                case 'tapping':
                    current = player.total_taps || 0;
                    progress = Math.min(100, (current / achievement.requirement) * 100);
                    break;
                case 'earning':
                    current = player.total_earned || 0;
                    progress = Math.min(100, (current / achievement.requirement) * 100);
                    break;
                case 'streak':
                    current = streak.highest_streak || 0;
                    progress = Math.min(100, (current / achievement.requirement) * 100);
                    break;
                case 'social':
                    if (achievement.id.startsWith('refer')) {
                        current = player.referral_count || 0;
                        progress = Math.min(100, (current / achievement.requirement) * 100);
                    }
                    else {
                        progress = completedMap.has(achievement.id) ? 100 : 0;
                    }
                    break;
                case 'racing':
                    if (achievement.id.includes('win')) {
                        current = raceWins;
                        progress = Math.min(100, (current / achievement.requirement) * 100);
                    }
                    else {
                        progress = completedMap.has(achievement.id) ? 100 : 0;
                    }
                    break;
                default:
                    progress = completedMap.has(achievement.id) ? 100 : 0;
            }
            return {
                ...achievement,
                unlocked: completedMap.has(achievement.id),
                unlockedAt: completedMap.get(achievement.id) || null,
                progress: Math.round(progress),
                current
            };
        });
        // Group by category
        const categories = ['tapping', 'earning', 'streak', 'social', 'racing', 'wheel', 'special'];
        const grouped = categories.reduce((acc, cat) => {
            acc[cat] = achievements.filter(a => a.category === cat);
            return acc;
        }, {});
        const totalUnlocked = achievements.filter(a => a.unlocked).length;
        const totalAchievements = achievements.length;
        res.json({
            success: true,
            achievements,
            grouped,
            stats: {
                unlocked: totalUnlocked,
                total: totalAchievements,
                percentage: Math.round((totalUnlocked / totalAchievements) * 100)
            }
        });
    }
    catch (error) {
        console.error('Get achievements error:', error);
        res.status(500).json({ error: 'Failed to get achievements' });
    }
});
// ============================================
// POST /api/achievements/check
// Check and unlock achievements
// ============================================
router.post('/check', async (req, res) => {
    try {
        const { telegramId } = req.body;
        if (!telegramId) {
            return res.status(400).json({ error: 'Missing telegramId' });
        }
        // Get player stats
        const playerResult = await (0, index_js_1.query)(`
      SELECT 
        total_taps,
        total_earned,
        referral_count,
        created_at
      FROM players 
      WHERE telegram_id = $1
    `, [telegramId]);
        if (playerResult.rows.length === 0) {
            return res.status(404).json({ error: 'Player not found' });
        }
        const player = playerResult.rows[0];
        // Get streak
        const streakResult = await (0, index_js_1.query)(`
      SELECT streak_count as current_streak, highest_streak
      FROM daily_streaks
      WHERE telegram_id = $1
    `, [telegramId]);
        const streak = streakResult.rows[0] || { highest_streak: 0 };
        // Get race wins
        const raceResult = await (0, index_js_1.query)(`
      SELECT COUNT(*) as wins
      FROM race_results
      WHERE telegram_id = $1 AND position = 1
    `, [telegramId]);
        const raceWins = parseInt(raceResult.rows[0]?.wins || '0');
        // Get already unlocked
        const completedResult = await (0, index_js_1.query)(`
      SELECT achievement_id FROM achievements WHERE telegram_id = $1
    `, [telegramId]);
        const completed = new Set(completedResult.rows.map(r => r.achievement_id));
        const newlyUnlocked = [];
        const now = Date.now();
        // Check each achievement
        for (const achievement of Object.values(ACHIEVEMENTS)) {
            if (completed.has(achievement.id))
                continue;
            let shouldUnlock = false;
            switch (achievement.id) {
                // Tapping
                case 'first_tap':
                    shouldUnlock = (player.total_taps || 0) >= 1;
                    break;
                case 'tap_100':
                    shouldUnlock = (player.total_taps || 0) >= 100;
                    break;
                case 'tap_1000':
                    shouldUnlock = (player.total_taps || 0) >= 1000;
                    break;
                case 'tap_10000':
                    shouldUnlock = (player.total_taps || 0) >= 10000;
                    break;
                case 'tap_100000':
                    shouldUnlock = (player.total_taps || 0) >= 100000;
                    break;
                case 'tap_1000000':
                    shouldUnlock = (player.total_taps || 0) >= 1000000;
                    break;
                // Earning
                case 'earn_1k':
                    shouldUnlock = (player.total_earned || 0) >= 1000;
                    break;
                case 'earn_10k':
                    shouldUnlock = (player.total_earned || 0) >= 10000;
                    break;
                case 'earn_100k':
                    shouldUnlock = (player.total_earned || 0) >= 100000;
                    break;
                case 'earn_1m':
                    shouldUnlock = (player.total_earned || 0) >= 1000000;
                    break;
                case 'earn_10m':
                    shouldUnlock = (player.total_earned || 0) >= 10000000;
                    break;
                case 'earn_100m':
                    shouldUnlock = (player.total_earned || 0) >= 100000000;
                    break;
                // Streaks
                case 'streak_3':
                    shouldUnlock = (streak.highest_streak || 0) >= 3;
                    break;
                case 'streak_7':
                    shouldUnlock = (streak.highest_streak || 0) >= 7;
                    break;
                case 'streak_14':
                    shouldUnlock = (streak.highest_streak || 0) >= 14;
                    break;
                case 'streak_30':
                    shouldUnlock = (streak.highest_streak || 0) >= 30;
                    break;
                case 'streak_100':
                    shouldUnlock = (streak.highest_streak || 0) >= 100;
                    break;
                case 'streak_365':
                    shouldUnlock = (streak.highest_streak || 0) >= 365;
                    break;
                // Referrals
                case 'refer_1':
                    shouldUnlock = (player.referral_count || 0) >= 1;
                    break;
                case 'refer_5':
                    shouldUnlock = (player.referral_count || 0) >= 5;
                    break;
                case 'refer_10':
                    shouldUnlock = (player.referral_count || 0) >= 10;
                    break;
                case 'refer_25':
                    shouldUnlock = (player.referral_count || 0) >= 25;
                    break;
                case 'refer_50':
                    shouldUnlock = (player.referral_count || 0) >= 50;
                    break;
                case 'refer_100':
                    shouldUnlock = (player.referral_count || 0) >= 100;
                    break;
                // Racing
                case 'win_race':
                    shouldUnlock = raceWins >= 1;
                    break;
                case 'win_10_races':
                    shouldUnlock = raceWins >= 10;
                    break;
                case 'win_50_races':
                    shouldUnlock = raceWins >= 50;
                    break;
            }
            if (shouldUnlock) {
                // Insert achievement
                await (0, index_js_1.query)(`
          INSERT INTO achievements (telegram_id, achievement_id, unlocked_at)
          VALUES ($1, $2, $3)
          ON CONFLICT (telegram_id, achievement_id) DO NOTHING
        `, [telegramId, achievement.id, now]);
                // Award reward
                await (0, index_js_1.query)(`
          UPDATE players SET 
            quack_balance = quack_balance + $2,
            total_earned = total_earned + $2
          WHERE telegram_id = $1
        `, [telegramId, achievement.reward]);
                newlyUnlocked.push({
                    ...achievement,
                    unlockedAt: now
                });
            }
        }
        res.json({
            success: true,
            newlyUnlocked,
            count: newlyUnlocked.length
        });
    }
    catch (error) {
        console.error('Check achievements error:', error);
        res.status(500).json({ error: 'Failed to check achievements' });
    }
});
// ============================================
// POST /api/achievements/unlock
// Manually unlock an achievement (for special cases)
// ============================================
router.post('/unlock', async (req, res) => {
    try {
        const { telegramId, achievementId } = req.body;
        if (!telegramId || !achievementId) {
            return res.status(400).json({ error: 'Missing telegramId or achievementId' });
        }
        const achievement = ACHIEVEMENTS[achievementId];
        if (!achievement) {
            return res.status(404).json({ error: 'Achievement not found' });
        }
        const now = Date.now();
        // Check if already unlocked
        const existing = await (0, index_js_1.query)(`
      SELECT 1 FROM achievements WHERE telegram_id = $1 AND achievement_id = $2
    `, [telegramId, achievementId]);
        if (existing.rows.length > 0) {
            return res.json({ success: true, alreadyUnlocked: true });
        }
        // Unlock and reward
        await (0, index_js_1.query)(`
      INSERT INTO achievements (telegram_id, achievement_id, unlocked_at)
      VALUES ($1, $2, $3)
    `, [telegramId, achievementId, now]);
        await (0, index_js_1.query)(`
      UPDATE players SET 
        quack_balance = quack_balance + $2,
        total_earned = total_earned + $2
      WHERE telegram_id = $1
    `, [telegramId, achievement.reward]);
        res.json({
            success: true,
            achievement: {
                ...achievement,
                unlockedAt: now
            }
        });
    }
    catch (error) {
        console.error('Unlock achievement error:', error);
        res.status(500).json({ error: 'Failed to unlock achievement' });
    }
});
exports.default = router;
//# sourceMappingURL=achievements.js.map