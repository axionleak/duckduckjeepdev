"use strict";
// Duck Duck Jeep - Tasks/Missions API Routes
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const router = (0, express_1.Router)();
// Daily tasks - reset every 24 hours
const dailyTasks = [
    {
        id: 'daily_tap_1000',
        type: 'daily',
        title: 'Tap Master',
        description: 'Tap 1,000 times today',
        reward: 5000,
        rewardType: 'coins',
        icon: '👆',
        action: 'tap',
        actionType: 'internal',
        maxProgress: 1000,
    },
    {
        id: 'daily_tap_5000',
        type: 'daily',
        title: 'Tap Legend',
        description: 'Tap 5,000 times today',
        reward: 25000,
        rewardType: 'coins',
        icon: '🔥',
        action: 'tap',
        actionType: 'internal',
        maxProgress: 5000,
    },
    {
        id: 'daily_login',
        type: 'daily',
        title: 'Daily Check-in',
        description: 'Open the app today',
        reward: 1000,
        rewardType: 'coins',
        icon: '📅',
        action: 'login',
        actionType: 'internal',
    },
    {
        id: 'daily_energy',
        type: 'daily',
        title: 'Energy Depleter',
        description: 'Use all your energy 3 times',
        reward: 10000,
        rewardType: 'coins',
        icon: '⚡',
        action: 'energy',
        actionType: 'internal',
        maxProgress: 3,
    },
];
// Social tasks - Telegram channel/community engagement
const socialTasks = [
    {
        id: 'join_channel',
        type: 'social',
        title: 'Join Our Channel',
        description: 'Subscribe to Duck Duck Jeep official channel',
        reward: 50000,
        rewardType: 'coins',
        icon: '📢',
        action: 'https://t.me/DuckDuckJeepOfficial',
        actionType: 'telegram',
    },
    {
        id: 'join_chat',
        type: 'social',
        title: 'Join Community Chat',
        description: 'Join our community discussion group',
        reward: 25000,
        rewardType: 'coins',
        icon: '💬',
        action: 'https://t.me/DuckDuckJeepChat',
        actionType: 'telegram',
    },
    {
        id: 'follow_twitter',
        type: 'social',
        title: 'Follow on X',
        description: 'Follow @DuckDuckJeep on X (Twitter)',
        reward: 25000,
        rewardType: 'coins',
        icon: '🐦',
        action: 'https://x.com/DuckDuckJeep',
        actionType: 'link',
    },
    {
        id: 'subscribe_youtube',
        type: 'social',
        title: 'Subscribe on YouTube',
        description: 'Subscribe to Duck Duck Jeep channel',
        reward: 30000,
        rewardType: 'coins',
        icon: '📺',
        action: 'https://youtube.com/@DuckDuckJeep',
        actionType: 'link',
    },
    {
        id: 'share_story',
        type: 'social',
        title: 'Share to Story',
        description: 'Share Duck Duck Jeep to your Telegram story',
        reward: 20000,
        rewardType: 'coins',
        icon: '📱',
        action: 'share_story',
        actionType: 'internal',
    },
];
// Partner tasks - Cross-promo with other apps/games (REVENUE GENERATOR)
// These are the main revenue source - $0.10-$2.00 per install depending on partner
const partnerTasks = [
    {
        id: 'partner_wallet',
        type: 'partner',
        title: 'Connect TON Wallet',
        description: 'Connect your TON wallet to earn bonus',
        reward: 100000,
        rewardType: 'coins',
        icon: '💎',
        action: 'connect_wallet',
        actionType: 'internal',
    },
    {
        id: 'partner_premium',
        type: 'partner',
        title: 'Telegram Premium',
        description: 'Have Telegram Premium for exclusive bonus',
        reward: 50000,
        rewardType: 'coins',
        icon: '⭐',
        action: 'check_premium',
        actionType: 'internal',
    },
    // TOP TIER PARTNERS - High revenue per install
    {
        id: 'partner_tonkeeper',
        type: 'partner',
        title: 'Install Tonkeeper Wallet',
        description: 'Download and create a Tonkeeper wallet',
        reward: 150000,
        rewardType: 'coins',
        icon: '💳',
        action: 'https://tonkeeper.com/',
        actionType: 'link',
    },
    {
        id: 'partner_blum',
        type: 'partner',
        title: 'Play Blum',
        description: 'Start playing Blum and complete tutorial',
        reward: 100000,
        rewardType: 'coins',
        icon: '🌸',
        action: 'https://t.me/blum/app?startapp=ref_duckduckjeep',
        actionType: 'telegram',
    },
    {
        id: 'partner_catizen',
        type: 'partner',
        title: 'Play Catizen',
        description: 'Play Catizen and adopt your first cat',
        reward: 100000,
        rewardType: 'coins',
        icon: '🐱',
        action: 'https://t.me/catizenbot/gameapp?startapp=r_duckduckjeep',
        actionType: 'telegram',
    },
    {
        id: 'partner_major',
        type: 'partner',
        title: 'Join Major',
        description: 'Start playing Major game',
        reward: 80000,
        rewardType: 'coins',
        icon: '⭐',
        action: 'https://t.me/major/start?startapp=duckduckjeep',
        actionType: 'telegram',
    },
    {
        id: 'partner_tapswap',
        type: 'partner',
        title: 'Try TapSwap',
        description: 'Play TapSwap and tap 100 times',
        reward: 75000,
        rewardType: 'coins',
        icon: '🎯',
        action: 'https://t.me/tapswap_mirror_1_bot?start=r_duckduckjeep',
        actionType: 'telegram',
    },
    {
        id: 'partner_yescoin',
        type: 'partner',
        title: 'Play Yescoin',
        description: 'Start playing Yescoin game',
        reward: 75000,
        rewardType: 'coins',
        icon: '✅',
        action: 'https://t.me/theYescoin_bot/Yescoin?startapp=duckduckjeep',
        actionType: 'telegram',
    },
    {
        id: 'partner_hamster',
        type: 'partner',
        title: 'Play Hamster Kombat',
        description: 'Play Hamster Kombat and reach level 5',
        reward: 75000,
        rewardType: 'coins',
        icon: '🐹',
        action: 'https://t.me/hamster_kombat_bot/start?startapp=kentId6917868543',
        actionType: 'telegram',
    },
    {
        id: 'partner_notcoin',
        type: 'partner',
        title: 'Try Notcoin',
        description: 'Play Notcoin and earn 1000 coins',
        reward: 50000,
        rewardType: 'coins',
        icon: '🪙',
        action: 'https://t.me/notcoin_bot?start=rp_duckduckjeep',
        actionType: 'telegram',
    },
    // VIDEO PARTNERS - Watch video for rewards
    {
        id: 'partner_video_1',
        type: 'partner',
        title: 'Watch: Crypto Tips',
        description: 'Watch a 30 second video about crypto',
        reward: 25000,
        rewardType: 'coins',
        icon: '🎬',
        action: 'video_crypto_tips',
        actionType: 'video',
    },
    {
        id: 'partner_video_2',
        type: 'partner',
        title: 'Watch: TON Ecosystem',
        description: 'Learn about the TON blockchain',
        reward: 25000,
        rewardType: 'coins',
        icon: '📹',
        action: 'video_ton_ecosystem',
        actionType: 'video',
    },
    // EXCHANGE PARTNERS
    {
        id: 'partner_binance',
        type: 'partner',
        title: 'Create Binance Account',
        description: 'Sign up on Binance exchange',
        reward: 200000,
        rewardType: 'coins',
        icon: '🟡',
        action: 'https://accounts.binance.com/register?ref=DUCKDUCKJEEP',
        actionType: 'link',
    },
    {
        id: 'partner_okx',
        type: 'partner',
        title: 'Join OKX',
        description: 'Create an OKX account',
        reward: 200000,
        rewardType: 'coins',
        icon: '⚫',
        action: 'https://www.okx.com/join/DUCKDUCKJEEP',
        actionType: 'link',
    },
    {
        id: 'partner_bybit',
        type: 'partner',
        title: 'Join Bybit',
        description: 'Register on Bybit exchange',
        reward: 150000,
        rewardType: 'coins',
        icon: '🔶',
        action: 'https://www.bybit.com/invite?ref=DUCKJEEP',
        actionType: 'link',
    },
    // APP INSTALL PARTNERS
    {
        id: 'partner_trust_wallet',
        type: 'partner',
        title: 'Install Trust Wallet',
        description: 'Download Trust Wallet app',
        reward: 100000,
        rewardType: 'coins',
        icon: '🛡️',
        action: 'https://trustwallet.com/download',
        actionType: 'link',
    },
    {
        id: 'partner_telegram_desktop',
        type: 'partner',
        title: 'Use Telegram Desktop',
        description: 'Install and use Telegram Desktop',
        reward: 50000,
        rewardType: 'coins',
        icon: '💻',
        action: 'https://desktop.telegram.org/',
        actionType: 'link',
    },
];
// Achievement tasks - One-time milestones
const achievementTasks = [
    {
        id: 'achieve_10k_taps',
        type: 'achievement',
        title: 'Beginner Tapper',
        description: 'Reach 10,000 total taps',
        reward: 10000,
        rewardType: 'coins',
        icon: '🥉',
        action: 'taps',
        actionType: 'internal',
        requirements: { taps: 10000 },
    },
    {
        id: 'achieve_100k_taps',
        type: 'achievement',
        title: 'Pro Tapper',
        description: 'Reach 100,000 total taps',
        reward: 50000,
        rewardType: 'coins',
        icon: '🥈',
        action: 'taps',
        actionType: 'internal',
        requirements: { taps: 100000 },
    },
    {
        id: 'achieve_1m_taps',
        type: 'achievement',
        title: 'Tap Legend',
        description: 'Reach 1,000,000 total taps',
        reward: 500000,
        rewardType: 'coins',
        icon: '🥇',
        action: 'taps',
        actionType: 'internal',
        requirements: { taps: 1000000 },
    },
    {
        id: 'achieve_5_referrals',
        type: 'achievement',
        title: 'Friendly Duck',
        description: 'Invite 5 friends to play',
        reward: 100000,
        rewardType: 'coins',
        icon: '🤝',
        action: 'referrals',
        actionType: 'internal',
        requirements: { referrals: 5 },
    },
    {
        id: 'achieve_20_referrals',
        type: 'achievement',
        title: 'Popular Duck',
        description: 'Invite 20 friends to play',
        reward: 500000,
        rewardType: 'coins',
        icon: '🌟',
        action: 'referrals',
        actionType: 'internal',
        requirements: { referrals: 20 },
    },
    {
        id: 'achieve_100_referrals',
        type: 'achievement',
        title: 'Duck Influencer',
        description: 'Invite 100 friends to play',
        reward: 2000000,
        rewardType: 'coins',
        icon: '👑',
        action: 'referrals',
        actionType: 'internal',
        requirements: { referrals: 100 },
    },
];
// In-memory storage for completed tasks (replace with DB in production)
const completedTasks = new Map();
const dailyTaskProgress = new Map();
// GET /api/tasks - Get all available tasks for a user
router.get('/:telegramId', (req, res) => {
    const { telegramId } = req.params;
    const userCompleted = completedTasks.get(telegramId) || new Set();
    const userProgress = dailyTaskProgress.get(telegramId) || new Map();
    const allTasks = [
        ...dailyTasks.map(t => ({
            ...t,
            isCompleted: userCompleted.has(t.id),
            progress: userProgress.get(t.id) || 0,
        })),
        ...socialTasks.map(t => ({
            ...t,
            isCompleted: userCompleted.has(t.id),
        })),
        ...partnerTasks.map(t => ({
            ...t,
            isCompleted: userCompleted.has(t.id),
        })),
        ...achievementTasks.map(t => ({
            ...t,
            isCompleted: userCompleted.has(t.id),
        })),
    ];
    res.json({
        tasks: allTasks,
        dailyReset: getNextDailyReset(),
        totalCompleted: userCompleted.size,
        totalRewardsEarned: calculateTotalRewards(userCompleted),
    });
});
// POST /api/tasks/:taskId/claim - Claim a task reward
router.post('/:telegramId/claim/:taskId', (req, res) => {
    const { telegramId, taskId } = req.params;
    // Find the task
    const allTasks = [...dailyTasks, ...socialTasks, ...partnerTasks, ...achievementTasks];
    const task = allTasks.find(t => t.id === taskId);
    if (!task) {
        return res.status(404).json({ error: 'Task not found' });
    }
    // Check if already completed
    let userCompleted = completedTasks.get(telegramId);
    if (!userCompleted) {
        userCompleted = new Set();
        completedTasks.set(telegramId, userCompleted);
    }
    if (userCompleted.has(taskId)) {
        return res.status(400).json({ error: 'Task already completed' });
    }
    // Mark as completed
    userCompleted.add(taskId);
    res.json({
        success: true,
        reward: task.reward,
        rewardType: task.rewardType,
        message: `Claimed ${task.reward.toLocaleString()} ${task.rewardType}!`,
    });
});
// POST /api/tasks/:taskId/progress - Update task progress
router.post('/:telegramId/progress/:taskId', (req, res) => {
    const { telegramId, taskId } = req.params;
    const { progress } = req.body;
    let userProgress = dailyTaskProgress.get(telegramId);
    if (!userProgress) {
        userProgress = new Map();
        dailyTaskProgress.set(telegramId, userProgress);
    }
    const currentProgress = userProgress.get(taskId) || 0;
    userProgress.set(taskId, currentProgress + (progress || 1));
    res.json({
        success: true,
        taskId,
        progress: userProgress.get(taskId),
    });
});
// GET /api/tasks/combo - Get today's daily combo
router.get('/combo/today', (req, res) => {
    const combo = getDailyCombo();
    res.json({
        combo: combo.duckIds,
        reward: 5000000, // 5M coins like Hamster Kombat
        expiresAt: getNextDailyReset(),
    });
});
// POST /api/tasks/combo/check - Check if combo is correct
router.post('/combo/check', (req, res) => {
    const { telegramId, selectedDucks } = req.body;
    const combo = getDailyCombo();
    const isCorrect = selectedDucks.length === 3 &&
        selectedDucks.every((d) => combo.duckIds.includes(d)) &&
        combo.duckIds.every((d) => selectedDucks.includes(d));
    if (isCorrect) {
        // Mark combo as claimed for today
        const today = new Date().toISOString().split('T')[0];
        const comboKey = `combo_${today}`;
        let userCompleted = completedTasks.get(telegramId);
        if (!userCompleted) {
            userCompleted = new Set();
            completedTasks.set(telegramId, userCompleted);
        }
        if (userCompleted.has(comboKey)) {
            return res.json({ correct: true, alreadyClaimed: true });
        }
        userCompleted.add(comboKey);
        return res.json({
            correct: true,
            reward: 5000000,
            message: 'Congratulations! You found the Daily Combo! +5,000,000 coins!',
        });
    }
    res.json({ correct: false, message: 'Wrong combo, try again!' });
});
// Helper functions
function getNextDailyReset() {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
    tomorrow.setUTCHours(0, 0, 0, 0);
    return tomorrow.toISOString();
}
function calculateTotalRewards(completed) {
    const allTasks = [...dailyTasks, ...socialTasks, ...partnerTasks, ...achievementTasks];
    return allTasks
        .filter(t => completed.has(t.id))
        .reduce((sum, t) => sum + t.reward, 0);
}
function getDailyCombo() {
    // Generate deterministic combo based on date
    const today = new Date().toISOString().split('T')[0];
    const allDucks = [
        'freedom', 'rising_sun', 'highland', 'outback', 'carnival',
        'safari', 'viking', 'pharaoh', 'maple', 'bollywood'
    ];
    // Use date as seed for "random" but consistent selection
    const seed = today.split('-').reduce((a, b) => a + parseInt(b), 0);
    const shuffled = [...allDucks].sort(() => Math.sin(seed * allDucks.indexOf(allDucks[0])) - 0.5);
    return {
        duckIds: shuffled.slice(0, 3),
        date: today,
    };
}
exports.default = router;
//# sourceMappingURL=tasks.js.map