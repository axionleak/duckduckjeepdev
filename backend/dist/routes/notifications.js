"use strict";
// Duck Duck Jeep - Push Notifications Routes
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const index_js_1 = require("../db/index.js");
const index_js_2 = require("../bot/index.js");
const router = (0, express_1.Router)();
// Notification types
const NOTIFICATION_TYPES = {
    PASSIVE_INCOME_READY: 'passive_income_ready',
    ENERGY_FULL: 'energy_full',
    SQUAD_INVITE: 'squad_invite',
    REFERRAL_JOINED: 'referral_joined',
    STREAK_REMINDER: 'streak_reminder',
    RACE_INVITE: 'race_invite',
    BOOST_EXPIRING: 'boost_expiring',
    AIRDROP_AVAILABLE: 'airdrop_available'
};
// Notification templates
const TEMPLATES = {
    [NOTIFICATION_TYPES.PASSIVE_INCOME_READY]: {
        title: '🦆 Passive Income Ready!',
        message: (data) => `Your ducks have earned ${data.amount} QUACK while you were away! Tap to collect.`
    },
    [NOTIFICATION_TYPES.ENERGY_FULL]: {
        title: '⚡ Energy Full!',
        message: () => `Your energy has been fully restored. Time to tap!`
    },
    [NOTIFICATION_TYPES.SQUAD_INVITE]: {
        title: '👥 Squad Invite!',
        message: (data) => `You've been invited to join "${data.squadName}"! Join now for bonus rewards.`
    },
    [NOTIFICATION_TYPES.REFERRAL_JOINED]: {
        title: '🎉 New Referral!',
        message: (data) => `${data.username} joined using your link! You earned ${data.bonus} QUACK bonus.`
    },
    [NOTIFICATION_TYPES.STREAK_REMINDER]: {
        title: '🔥 Don\'t Break Your Streak!',
        message: (data) => `Your ${data.streak}-day streak is at risk! Log in now to keep it going.`
    },
    [NOTIFICATION_TYPES.RACE_INVITE]: {
        title: '🏎️ Race Challenge!',
        message: (data) => `${data.challenger} invited you to a race! Join now to compete.`
    },
    [NOTIFICATION_TYPES.BOOST_EXPIRING]: {
        title: '⏰ Boost Expiring!',
        message: (data) => `Your ${data.boostName} expires in ${data.timeLeft}! Use it before it's gone.`
    },
    [NOTIFICATION_TYPES.AIRDROP_AVAILABLE]: {
        title: '🪂 Airdrop Available!',
        message: () => `A new airdrop snapshot is coming! Make sure you're eligible.`
    }
};
// POST /api/notifications/:telegramId/settings - Update notification settings
router.post('/:telegramId/settings', async (req, res) => {
    try {
        const { telegramId } = req.params;
        const { settings } = req.body;
        // Settings: { passive_income: true, energy_full: true, etc. }
        await (0, index_js_1.query)(`
      UPDATE players 
      SET notification_settings = $1
      WHERE telegram_id = $2
    `, [JSON.stringify(settings), telegramId]);
        res.json({ success: true, settings });
    }
    catch (error) {
        console.error('Update notification settings error:', error);
        res.status(500).json({ error: 'Failed to update settings' });
    }
});
// GET /api/notifications/:telegramId/settings - Get notification settings
router.get('/:telegramId/settings', async (req, res) => {
    try {
        const { telegramId } = req.params;
        const result = await (0, index_js_1.query)('SELECT notification_settings FROM players WHERE telegram_id = $1', [telegramId]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Player not found' });
        }
        const settings = result.rows[0].notification_settings || {
            passive_income: true,
            energy_full: false,
            squad_invite: true,
            referral_joined: true,
            streak_reminder: true,
            race_invite: true,
            boost_expiring: true,
            airdrop_available: true
        };
        res.json({ success: true, settings });
    }
    catch (error) {
        console.error('Get notification settings error:', error);
        res.status(500).json({ error: 'Failed to get settings' });
    }
});
// POST /api/notifications/send - Send notification to a player (internal use)
router.post('/send', async (req, res) => {
    try {
        const { telegramId, type, data } = req.body;
        // Get player's notification settings
        const playerResult = await (0, index_js_1.query)('SELECT notification_settings FROM players WHERE telegram_id = $1', [telegramId]);
        if (playerResult.rows.length === 0) {
            return res.status(404).json({ error: 'Player not found' });
        }
        const settings = playerResult.rows[0].notification_settings || {};
        // Check if this notification type is enabled
        const settingKey = type.replace('_', '');
        if (settings[type] === false) {
            return res.json({ success: true, sent: false, reason: 'disabled' });
        }
        // Get template
        const template = TEMPLATES[type];
        if (!template) {
            return res.status(400).json({ error: 'Invalid notification type' });
        }
        // Send via Telegram bot
        try {
            await index_js_2.bot.api.sendMessage(telegramId, `${template.title}\n\n${template.message(data)}`, {
                parse_mode: 'HTML',
                reply_markup: {
                    inline_keyboard: [[
                            { text: '🦆 Open Duck Duck Jeep', url: 't.me/duck_duck_jeep_bot/duckduckjeep' }
                        ]]
                }
            });
            // Log notification
            await (0, index_js_1.query)(`
        INSERT INTO notifications_log (telegram_id, type, sent_at)
        VALUES ($1, $2, $3)
      `, [telegramId, type, Date.now()]);
            res.json({ success: true, sent: true });
        }
        catch (botError) {
            console.error('Failed to send telegram message:', botError);
            res.json({ success: true, sent: false, reason: 'telegram_error' });
        }
    }
    catch (error) {
        console.error('Send notification error:', error);
        res.status(500).json({ error: 'Failed to send notification' });
    }
});
// POST /api/notifications/batch - Send notifications to multiple players
router.post('/batch', async (req, res) => {
    try {
        const { telegramIds, type, data } = req.body;
        const results = await Promise.allSettled(telegramIds.map(async (telegramId) => {
            const template = TEMPLATES[type];
            if (!template)
                return { telegramId, sent: false };
            try {
                await index_js_2.bot.api.sendMessage(telegramId, `${template.title}\n\n${template.message(data)}`, {
                    parse_mode: 'HTML',
                    reply_markup: {
                        inline_keyboard: [[
                                { text: '🦆 Open Duck Duck Jeep', url: 't.me/duck_duck_jeep_bot/duckduckjeep' }
                            ]]
                    }
                });
                return { telegramId, sent: true };
            }
            catch {
                return { telegramId, sent: false };
            }
        }));
        const sent = results.filter(r => r.status === 'fulfilled' && r.value.sent).length;
        res.json({
            success: true,
            total: telegramIds.length,
            sent,
            failed: telegramIds.length - sent
        });
    }
    catch (error) {
        console.error('Batch notification error:', error);
        res.status(500).json({ error: 'Failed to send batch notifications' });
    }
});
// Scheduler endpoints (to be called by cron job)
// POST /api/notifications/check-passive - Check and notify about passive income
router.post('/check-passive', async (req, res) => {
    try {
        const threshold = 6 * 60 * 60 * 1000; // 6 hours of passive income
        const result = await (0, index_js_1.query)(`
      SELECT telegram_id, passive_per_hour, last_claim_time
      FROM players
      WHERE passive_per_hour > 0 
        AND (NOW() - last_claim_time) > interval '6 hours'
        AND (notification_settings->>'passive_income')::boolean IS NOT FALSE
    `);
        const notified = [];
        for (const player of result.rows) {
            const hoursSinceLastClaim = (Date.now() - player.last_claim_time) / 3600000;
            const amount = Math.floor(hoursSinceLastClaim * player.passive_per_hour);
            if (amount > 100) {
                try {
                    await index_js_2.bot.api.sendMessage(player.telegram_id, `🦆 Passive Income Ready!\n\nYour ducks have earned ${amount} QUACK while you were away! Tap to collect.`, {
                        reply_markup: {
                            inline_keyboard: [[
                                    { text: '🦆 Collect Now', url: 't.me/duck_duck_jeep_bot/duckduckjeep' }
                                ]]
                        }
                    });
                    notified.push(player.telegram_id);
                }
                catch (e) {
                    // User might have blocked the bot
                }
            }
        }
        res.json({ success: true, notified: notified.length });
    }
    catch (error) {
        console.error('Check passive error:', error);
        res.status(500).json({ error: 'Failed to check passive income' });
    }
});
// POST /api/notifications/check-streaks - Remind about expiring streaks
router.post('/check-streaks', async (req, res) => {
    try {
        // Find players who haven't claimed today but had a streak
        const result = await (0, index_js_1.query)(`
      SELECT p.telegram_id, ds.streak_count
      FROM players p
      JOIN daily_streaks ds ON p.telegram_id = ds.telegram_id
      WHERE ds.streak_count > 0
        AND ds.last_claim_date = CURRENT_DATE - 1
        AND (p.notification_settings->>'streak_reminder')::boolean IS NOT FALSE
    `);
        const notified = [];
        for (const player of result.rows) {
            try {
                await index_js_2.bot.api.sendMessage(player.telegram_id, `🔥 Don't Break Your Streak!\n\nYour ${player.streak_count}-day streak is at risk! Log in now to keep it going.`, {
                    reply_markup: {
                        inline_keyboard: [[
                                { text: '🦆 Claim Now', url: 't.me/duck_duck_jeep_bot/duckduckjeep' }
                            ]]
                    }
                });
                notified.push(player.telegram_id);
            }
            catch (e) {
                // User might have blocked the bot
            }
        }
        res.json({ success: true, notified: notified.length });
    }
    catch (error) {
        console.error('Check streaks error:', error);
        res.status(500).json({ error: 'Failed to check streaks' });
    }
});
exports.default = router;
//# sourceMappingURL=notifications.js.map