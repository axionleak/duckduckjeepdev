"use strict";
// Duck Duck Jeep - Tasks Routes (Database-backed)
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const index_js_1 = require("../db/index.js");
const router = (0, express_1.Router)();
// Task definitions
const TASKS = {
    // Daily tasks
    'daily_tap_100': {
        id: 'daily_tap_100',
        type: 'daily',
        name: 'Tap 100 times',
        description: 'Tap the duck 100 times today',
        reward: 500,
        rewardType: 'quack',
        target: 100,
        icon: '👆',
    },
    'daily_tap_500': {
        id: 'daily_tap_500',
        type: 'daily',
        name: 'Tap 500 times',
        description: 'Tap the duck 500 times today',
        reward: 2000,
        rewardType: 'quack',
        target: 500,
        icon: '🔥',
    },
    'daily_earn_1000': {
        id: 'daily_earn_1000',
        type: 'daily',
        name: 'Earn 1,000 QUACK',
        description: 'Earn 1,000 QUACK today',
        reward: 1000,
        rewardType: 'quack',
        target: 1000,
        icon: '💰',
    },
    // One-time tasks
    'join_telegram': {
        id: 'join_telegram',
        type: 'social',
        name: 'Join Telegram Channel',
        description: 'Join our official Telegram channel',
        reward: 5000,
        rewardType: 'quack',
        target: 1,
        icon: '📢',
        url: 'https://t.me/duck_duck_jeep_bot',
    },
    'follow_twitter': {
        id: 'follow_twitter',
        type: 'social',
        name: 'Follow on X/Twitter',
        description: 'Follow Duck Duck Jeep on X',
        reward: 5000,
        rewardType: 'quack',
        target: 1,
        icon: '🐦',
        url: 'https://x.com/duckduckjeeptel',
    },
    'invite_friend': {
        id: 'invite_friend',
        type: 'referral',
        name: 'Invite a Friend',
        description: 'Invite your first friend to play',
        reward: 10000,
        rewardType: 'quack',
        target: 1,
        icon: '👥',
    },
    'invite_5_friends': {
        id: 'invite_5_friends',
        type: 'referral',
        name: 'Invite 5 Friends',
        description: 'Invite 5 friends to play',
        reward: 50000,
        rewardType: 'quack',
        target: 5,
        icon: '🎉',
    },
    'reach_level_5': {
        id: 'reach_level_5',
        type: 'achievement',
        name: 'Reach Level 5',
        description: 'Reach player level 5',
        reward: 10000,
        rewardType: 'quack',
        target: 5,
        icon: '⭐',
    },
    'earn_100k': {
        id: 'earn_100k',
        type: 'achievement',
        name: 'Earn 100K QUACK',
        description: 'Earn a total of 100,000 QUACK',
        reward: 25000,
        rewardType: 'quack',
        target: 100000,
        icon: '🏆',
    },
};
function getNextDailyReset() {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setUTCHours(24, 0, 0, 0);
    return tomorrow.getTime();
}
function getTodayDate() {
    return new Date().toISOString().split('T')[0];
}
// GET /api/tasks/:telegramId - Get all tasks with progress
router.get('/:telegramId', async (req, res) => {
    try {
        const { telegramId } = req.params;
        const today = getTodayDate();
        // Get completed tasks
        const completedResult = await (0, index_js_1.query)('SELECT task_id, completed_at FROM tasks_completed WHERE telegram_id = $1', [telegramId]);
        const completedTasks = new Map(completedResult.rows.map(r => [r.task_id, parseInt(r.completed_at)]));
        // Get daily progress
        const progressResult = await (0, index_js_1.query)('SELECT task_id, progress, completed FROM daily_task_progress WHERE telegram_id = $1 AND date = $2', [telegramId, today]);
        const dailyProgress = new Map(progressResult.rows.map(r => [r.task_id, { progress: r.progress, completed: r.completed }]));
        // Get player stats for achievement checking
        const playerResult = await (0, index_js_1.query)('SELECT total_earned, referral_count FROM players WHERE telegram_id = $1', [telegramId]);
        const player = playerResult.rows[0] || { total_earned: 0, referral_count: 0 };
        const tasks = Object.values(TASKS).map(task => {
            const isDaily = task.type === 'daily';
            const isCompleted = isDaily
                ? dailyProgress.get(task.id)?.completed || false
                : completedTasks.has(task.id);
            let progress = 0;
            if (isDaily) {
                progress = dailyProgress.get(task.id)?.progress || 0;
            }
            else if (task.id.startsWith('invite')) {
                progress = Math.min(parseInt(player.referral_count) || 0, task.target);
            }
            else if (task.id === 'earn_100k') {
                progress = Math.min(parseInt(player.total_earned) || 0, task.target);
            }
            return {
                ...task,
                progress,
                completed: isCompleted,
                canClaim: progress >= task.target && !isCompleted,
            };
        });
        // Group by type
        const grouped = {
            daily: tasks.filter(t => t.type === 'daily'),
            social: tasks.filter(t => t.type === 'social'),
            referral: tasks.filter(t => t.type === 'referral'),
            achievement: tasks.filter(t => t.type === 'achievement'),
        };
        res.json({
            success: true,
            tasks: grouped,
            nextDailyReset: getNextDailyReset(),
        });
    }
    catch (error) {
        console.error('Get tasks error:', error);
        res.status(500).json({ error: 'Failed to get tasks' });
    }
});
// POST /api/tasks/:taskId/claim - Claim task reward
router.post('/:taskId/claim', async (req, res) => {
    try {
        const { taskId } = req.params;
        const { telegramId } = req.body;
        if (!telegramId) {
            return res.status(400).json({ error: 'telegramId required' });
        }
        const task = TASKS[taskId];
        if (!task) {
            return res.status(404).json({ error: 'Task not found' });
        }
        const today = getTodayDate();
        const isDaily = task.type === 'daily';
        // Check if already claimed
        if (isDaily) {
            const result = await (0, index_js_1.query)('SELECT completed FROM daily_task_progress WHERE telegram_id = $1 AND task_id = $2 AND date = $3', [telegramId, taskId, today]);
            if (result.rows[0]?.completed) {
                return res.status(400).json({ error: 'Already claimed today' });
            }
        }
        else {
            const result = await (0, index_js_1.query)('SELECT id FROM tasks_completed WHERE telegram_id = $1 AND task_id = $2', [telegramId, taskId]);
            if (result.rows.length > 0) {
                return res.status(400).json({ error: 'Already claimed' });
            }
        }
        // Mark as claimed
        if (isDaily) {
            await (0, index_js_1.query)('UPDATE daily_task_progress SET completed = true WHERE telegram_id = $1 AND task_id = $2 AND date = $3', [telegramId, taskId, today]);
        }
        else {
            await (0, index_js_1.query)('INSERT INTO tasks_completed (telegram_id, task_id, completed_at, reward_claimed) VALUES ($1, $2, $3, $4)', [telegramId, taskId, Date.now(), task.reward]);
        }
        // Award reward
        await (0, index_js_1.query)('UPDATE players SET quack_balance = quack_balance + $1, total_earned = total_earned + $1 WHERE telegram_id = $2', [task.reward, telegramId]);
        console.log('Task completed:', taskId, 'by', telegramId, 'reward:', task.reward);
        res.json({
            success: true,
            reward: task.reward,
            rewardType: task.rewardType,
            message: 'Claimed ' + task.reward.toLocaleString() + ' ' + task.rewardType + '!',
        });
    }
    catch (error) {
        console.error('Claim task error:', error);
        res.status(500).json({ error: 'Failed to claim task' });
    }
});
// POST /api/tasks/:taskId/progress - Update daily task progress
router.post('/:taskId/progress', async (req, res) => {
    try {
        const { taskId } = req.params;
        const { telegramId, amount = 1 } = req.body;
        if (!telegramId) {
            return res.status(400).json({ error: 'telegramId required' });
        }
        const task = TASKS[taskId];
        if (!task || task.type !== 'daily') {
            return res.status(400).json({ error: 'Invalid daily task' });
        }
        const today = getTodayDate();
        // Upsert progress
        const result = await (0, index_js_1.query)(`
      INSERT INTO daily_task_progress (telegram_id, task_id, progress, target, date, completed)
      VALUES ($1, $2, $3, $4, $5, false)
      ON CONFLICT (telegram_id, task_id, date)
      DO UPDATE SET progress = daily_task_progress.progress + $3
      RETURNING progress, completed
    `, [telegramId, taskId, amount, task.target, today]);
        const { progress, completed } = result.rows[0];
        const canClaim = progress >= task.target && !completed;
        res.json({
            success: true,
            progress,
            target: task.target,
            completed,
            canClaim,
        });
    }
    catch (error) {
        console.error('Update progress error:', error);
        res.status(500).json({ error: 'Failed to update progress' });
    }
});
// GET /api/tasks/stats/:telegramId - Get task stats
router.get('/stats/:telegramId', async (req, res) => {
    try {
        const { telegramId } = req.params;
        const completedResult = await (0, index_js_1.query)('SELECT COUNT(*) as count, SUM(reward_claimed) as total_rewards FROM tasks_completed WHERE telegram_id = $1', [telegramId]);
        const stats = completedResult.rows[0];
        res.json({
            success: true,
            stats: {
                tasksCompleted: parseInt(stats.count) || 0,
                totalRewards: parseInt(stats.total_rewards) || 0,
            },
        });
    }
    catch (error) {
        console.error('Get task stats error:', error);
        res.status(500).json({ error: 'Failed to get stats' });
    }
});
exports.default = router;
//# sourceMappingURL=tasks.js.map