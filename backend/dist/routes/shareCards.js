"use strict";
// Duck Duck Jeep - Share Cards Routes
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const index_js_1 = require("../db/index.js");
const router = (0, express_1.Router)();
// Share card templates
const CARD_TEMPLATES = {
    achievement: {
        id: 'achievement',
        title: '🏆 Achievement Unlocked!',
        bgGradient: ['#FFD700', '#FFA500'],
    },
    milestone: {
        id: 'milestone',
        title: '🎉 Milestone Reached!',
        bgGradient: ['#9370DB', '#6A5ACD'],
    },
    race_win: {
        id: 'race_win',
        title: '🏎️ Race Victory!',
        bgGradient: ['#32CD32', '#228B22'],
    },
    streak: {
        id: 'streak',
        title: '🔥 Login Streak!',
        bgGradient: ['#FF6347', '#DC143C'],
    },
    jackpot: {
        id: 'jackpot',
        title: '🎰 JACKPOT!',
        bgGradient: ['#FFD700', '#FF6347'],
    },
    squad: {
        id: 'squad',
        title: '👥 Squad Invite',
        bgGradient: ['#4169E1', '#1E90FF'],
    },
    referral: {
        id: 'referral',
        title: '🦆 Join Duck Duck Jeep!',
        bgGradient: ['#FFA500', '#FFD700'],
    },
    leaderboard: {
        id: 'leaderboard',
        title: '📊 Leaderboard Rank',
        bgGradient: ['#8B008B', '#9932CC'],
    }
};
// ============================================
// POST /api/share/generate
// Generate share card data
// ============================================
router.post('/generate', async (req, res) => {
    try {
        const { telegramId, cardType, data } = req.body;
        if (!telegramId || !cardType) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        const template = CARD_TEMPLATES[cardType];
        if (!template) {
            return res.status(404).json({ error: 'Card type not found' });
        }
        // Get player data
        const playerResult = await (0, index_js_1.query)(`
      SELECT username, quack_balance, total_earned, referral_code
      FROM players WHERE telegram_id = $1
    `, [telegramId]);
        if (playerResult.rows.length === 0) {
            return res.status(404).json({ error: 'Player not found' });
        }
        const player = playerResult.rows[0];
        // Build share card content based on type
        let cardContent = {
            template: cardType,
            title: template.title,
            bgGradient: template.bgGradient,
            username: player.username,
            logo: '🦆',
            appName: 'Duck Duck Jeep',
            timestamp: Date.now()
        };
        switch (cardType) {
            case 'achievement':
                cardContent = {
                    ...cardContent,
                    achievementName: data?.name || 'Achievement',
                    achievementIcon: data?.icon || '🏆',
                    achievementDescription: data?.description || '',
                    reward: data?.reward || 0
                };
                break;
            case 'milestone':
                cardContent = {
                    ...cardContent,
                    milestoneName: data?.name || 'Milestone',
                    value: data?.value || 0,
                    icon: data?.icon || '🎉'
                };
                break;
            case 'race_win':
                cardContent = {
                    ...cardContent,
                    trackName: data?.track || 'Unknown Track',
                    position: data?.position || 1,
                    taps: data?.taps || 0,
                    time: data?.time || 0
                };
                break;
            case 'streak':
                cardContent = {
                    ...cardContent,
                    streakDays: data?.days || 1,
                    reward: data?.reward || 0
                };
                break;
            case 'jackpot':
                cardContent = {
                    ...cardContent,
                    amount: data?.amount || 0,
                    source: data?.source || 'Lucky Wheel'
                };
                break;
            case 'squad':
                cardContent = {
                    ...cardContent,
                    squadName: data?.squadName || 'My Squad',
                    squadTag: data?.squadTag || 'TAG',
                    squadLogo: data?.squadLogo || '🦆',
                    memberCount: data?.memberCount || 1,
                    inviteCode: data?.inviteCode || ''
                };
                break;
            case 'referral':
                cardContent = {
                    ...cardContent,
                    referralCode: player.referral_code,
                    totalEarned: player.total_earned,
                    message: 'Tap to earn QUACK! 🦆'
                };
                break;
            case 'leaderboard':
                cardContent = {
                    ...cardContent,
                    rank: data?.rank || 0,
                    totalQuack: player.quack_balance,
                    percentile: data?.percentile || 0
                };
                break;
        }
        // Generate share text
        let shareText = '';
        switch (cardType) {
            case 'achievement':
                shareText = `🏆 I just unlocked "${data?.name}" in Duck Duck Jeep!\n\n${data?.description}\n\n🦆 Join me: t.me/duck_duck_jeep_bot?start=${player.referral_code}`;
                break;
            case 'milestone':
                shareText = `🎉 I reached ${data?.value?.toLocaleString()} ${data?.name} in Duck Duck Jeep!\n\n🦆 Join me: t.me/duck_duck_jeep_bot?start=${player.referral_code}`;
                break;
            case 'race_win':
                shareText = `🏎️ I won a race on ${data?.track} in Duck Duck Jeep!\n\n${data?.taps} taps in ${(data?.time / 1000).toFixed(1)}s\n\n🦆 Race me: t.me/duck_duck_jeep_bot?start=${player.referral_code}`;
                break;
            case 'streak':
                shareText = `🔥 ${data?.days} day login streak in Duck Duck Jeep!\n\nEarned ${data?.reward?.toLocaleString()} QUACK bonus!\n\n🦆 Join me: t.me/duck_duck_jeep_bot?start=${player.referral_code}`;
                break;
            case 'jackpot':
                shareText = `🎰 JACKPOT! I won ${data?.amount?.toLocaleString()} QUACK!\n\nTry your luck in Duck Duck Jeep!\n\n🦆 Play now: t.me/duck_duck_jeep_bot?start=${player.referral_code}`;
                break;
            case 'squad':
                shareText = `👥 Join my squad "${data?.squadName}" [${data?.squadTag}] in Duck Duck Jeep!\n\n${data?.memberCount} members and growing!\n\n🦆 Join: t.me/duck_duck_jeep_bot?start=${player.referral_code}`;
                break;
            case 'referral':
                shareText = `🦆 Duck Duck Jeep - Tap to earn QUACK!\n\nI've already earned ${player.total_earned.toLocaleString()} QUACK!\n\n🎮 Join now: t.me/duck_duck_jeep_bot?start=${player.referral_code}`;
                break;
            case 'leaderboard':
                shareText = `📊 I'm ranked #${data?.rank} in Duck Duck Jeep!\n\nTop ${data?.percentile}% of players!\n\n🦆 Can you beat me? t.me/duck_duck_jeep_bot?start=${player.referral_code}`;
                break;
        }
        // Log share
        await (0, index_js_1.query)(`
      INSERT INTO share_history (telegram_id, card_type, created_at)
      VALUES ($1, $2, $3)
    `, [telegramId, cardType, Date.now()]);
        res.json({
            success: true,
            card: cardContent,
            shareText,
            shareUrl: `https://t.me/duck_duck_jeep_bot?start=${player.referral_code}`,
            deepLink: `https://t.me/duck_duck_jeep_bot/game?startapp=${player.referral_code}`
        });
    }
    catch (error) {
        console.error('Generate share card error:', error);
        res.status(500).json({ error: 'Failed to generate share card' });
    }
});
// ============================================
// GET /api/share/templates
// Get available share card templates
// ============================================
router.get('/templates', async (req, res) => {
    try {
        const templates = Object.values(CARD_TEMPLATES);
        res.json({ success: true, templates });
    }
    catch (error) {
        console.error('Get templates error:', error);
        res.status(500).json({ error: 'Failed to get templates' });
    }
});
// ============================================
// POST /api/share/track
// Track when a share results in a new user
// ============================================
router.post('/track', async (req, res) => {
    try {
        const { referrerCode, newUserId, source } = req.body;
        if (!referrerCode || !newUserId) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        // Find referrer
        const referrerResult = await (0, index_js_1.query)(`
      SELECT telegram_id FROM players WHERE referral_code = $1
    `, [referrerCode]);
        if (referrerResult.rows.length === 0) {
            return res.json({ success: true, tracked: false, reason: 'Referrer not found' });
        }
        const referrerId = referrerResult.rows[0].telegram_id;
        // Log the share conversion
        await (0, index_js_1.query)(`
      INSERT INTO share_conversions (referrer_id, new_user_id, source, created_at)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT DO NOTHING
    `, [referrerId, newUserId, source || 'unknown', Date.now()]);
        res.json({ success: true, tracked: true });
    }
    catch (error) {
        console.error('Track share error:', error);
        res.status(500).json({ error: 'Failed to track share' });
    }
});
// ============================================
// GET /api/share/stats/:telegramId
// Get share statistics
// ============================================
router.get('/stats/:telegramId', async (req, res) => {
    try {
        const { telegramId } = req.params;
        // Get share counts by type
        const sharesResult = await (0, index_js_1.query)(`
      SELECT card_type, COUNT(*) as count
      FROM share_history
      WHERE telegram_id = $1
      GROUP BY card_type
    `, [telegramId]);
        // Get conversion stats
        const conversionsResult = await (0, index_js_1.query)(`
      SELECT COUNT(*) as total_conversions
      FROM share_conversions
      WHERE referrer_id = $1
    `, [telegramId]);
        const sharesByType = sharesResult.rows.reduce((acc, r) => {
            acc[r.card_type] = parseInt(r.count);
            return acc;
        }, {});
        const totalShares = Object.values(sharesByType).reduce((sum, count) => sum + count, 0);
        const conversions = parseInt(conversionsResult.rows[0]?.total_conversions || '0');
        res.json({
            success: true,
            stats: {
                totalShares,
                sharesByType,
                conversions,
                conversionRate: totalShares > 0 ? ((conversions / totalShares) * 100).toFixed(1) : 0
            }
        });
    }
    catch (error) {
        console.error('Get share stats error:', error);
        res.status(500).json({ error: 'Failed to get stats' });
    }
});
exports.default = router;
//# sourceMappingURL=shareCards.js.map