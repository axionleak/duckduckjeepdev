"use strict";
// Duck Duck Jeep - Telegram Bot Handler for Stars Payments
Object.defineProperty(exports, "__esModule", { value: true });
exports.botWebhook = exports.bot = void 0;
exports.createInvoiceLink = createInvoiceLink;
exports.startPolling = startPolling;
const grammy_1 = require("grammy");
const playerStore_js_1 = require("../store/playerStore.js");
const index_js_1 = require("../db/index.js");
// Shop items configuration (keep in sync with payments.ts)
const SHOP_ITEMS = {
    coins_starter: { name: 'Starter Pack', description: '10,000 coins', stars: 10, value: 10000 },
    coins_basic: { name: 'Basic Bundle', description: '55,000 coins (10% bonus!)', stars: 45, value: 55000 },
    coins_pro: { name: 'Pro Pack', description: '175,000 coins (17% bonus!)', stars: 120, value: 175000 },
    coins_mega: { name: 'Mega Bundle', description: '600,000 coins (20% bonus!)', stars: 350, value: 600000 },
    coins_whale: { name: 'Whale Pack', description: '2,500,000 coins (25% bonus!)', stars: 1200, value: 2500000 },
    boost_2x_1h: { name: '2x Boost (1 Hour)', description: 'Double earnings for 1 hour', stars: 15, value: 2 },
    boost_3x_1h: { name: '3x Boost (1 Hour)', description: 'Triple earnings for 1 hour', stars: 35, value: 3 },
    boost_5x_30m: { name: '5x Boost (30 Min)', description: '5x earnings for 30 minutes', stars: 50, value: 5 },
    premium_week: { name: 'Premium (1 Week)', description: 'No ads + 1.5x earnings', stars: 75, value: 7 },
    premium_month: { name: 'Premium (1 Month)', description: 'No ads + 1.5x earnings', stars: 250, value: 30 },
    premium_lifetime: { name: 'Premium (Lifetime)', description: 'Permanent premium forever!', stars: 1500, value: 36500 },
};
// Initialize bot
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
if (!BOT_TOKEN) {
    console.warn('⚠️ TELEGRAM_BOT_TOKEN not set - bot features disabled');
}
exports.bot = BOT_TOKEN ? new grammy_1.Bot(BOT_TOKEN) : null;
// ============================================
// Bot Commands
// ============================================
if (exports.bot) {
    // /start command
    exports.bot.command('start', async (ctx) => {
        const keyboard = new grammy_1.InlineKeyboard()
            .webApp('🎮 Play Duck Duck Jeep', process.env.MINI_APP_URL || 'https://t.me/duck_duck_jeep_bot/duckduckjeepweb')
            .row()
            .text('💰 Buy Coins', 'shop_coins')
            .text('⚡ Buy Boosts', 'shop_boosts')
            .row()
            .text('⭐ Premium', 'shop_premium');
        await ctx.reply(`🦆 **Welcome to Duck Duck Jeep!**\n\n` +
            `Spot Jeeps, earn coins, and climb the leaderboard!\n\n` +
            `💰 **How to Play:**\n` +
            `• Tap the Jeep to earn coins\n` +
            `• Use boosts to multiply earnings\n` +
            `• Compete on the global leaderboard\n` +
            `• Complete tasks for bonus rewards\n\n` +
            `🚀 Ready to play?`, {
            parse_mode: 'Markdown',
            reply_markup: keyboard
        });
    });
    // /shop command
    exports.bot.command('shop', async (ctx) => {
        const keyboard = new grammy_1.InlineKeyboard()
            .text('💰 Coin Packs', 'shop_coins')
            .text('⚡ Boosts', 'shop_boosts')
            .row()
            .text('⭐ Premium', 'shop_premium')
            .text('❌ Close', 'close_menu');
        await ctx.reply(`🛒 **Duck Duck Jeep Shop**\n\n` +
            `Purchase items with Telegram Stars ⭐\n\n` +
            `Choose a category:`, {
            parse_mode: 'Markdown',
            reply_markup: keyboard
        });
    });
    // /balance command
    exports.bot.command('balance', async (ctx) => {
        const userId = ctx.from?.id;
        if (!userId) {
            await ctx.reply('Unable to get your user ID');
            return;
        }
        const player = await (0, playerStore_js_1.getOrCreatePlayer)(userId, ctx.from?.username);
        // Check for expired boosts/premium
        const now = Date.now();
        let boostStatus = 'None active';
        let premiumStatus = 'Not active';
        if (player.boost.active && player.boost.expiresAt) {
            if (now < player.boost.expiresAt) {
                const minsLeft = Math.ceil((player.boost.expiresAt - now) / 60000);
                boostStatus = `${player.boost.multiplier}x (${minsLeft} min left)`;
            }
        }
        if (player.premium.active) {
            if (player.premium.isLifetime) {
                premiumStatus = '👑 LIFETIME';
            }
            else if (player.premium.expiresAt && now < player.premium.expiresAt) {
                const daysLeft = Math.ceil((player.premium.expiresAt - now) / (24 * 60 * 60 * 1000));
                premiumStatus = `Active (${daysLeft} days left)`;
            }
        }
        await ctx.reply(`💰 **Your Balance**\n\n` +
            `🪙 Coins: **${player.quackBalance.toLocaleString()}**\n` +
            `⚡ Boost: ${boostStatus}\n` +
            `⭐ Premium: ${premiumStatus}\n` +
            `📊 Total Earned: ${player.totalEarned.toLocaleString()}\n` +
            `💫 Stars Spent: ${player.totalSpentStars}\n\n` +
            `Use /shop to purchase more!`, { parse_mode: 'Markdown' });
    });
    // /credit command - Admin only (credit coins for testing)
    exports.bot.command('credit', async (ctx) => {
        const ADMIN_IDS = ['7306041271', '8491334918']; // Admin Telegram IDs
        const userId = ctx.from?.id;
        console.log('🔐 Credit command from user:', userId, 'Type:', typeof userId);
        if (!userId || !ADMIN_IDS.includes(String(userId))) {
            await ctx.reply(`❌ Admin only command (Your ID: ${userId})`);
            return;
        }
        // Parse: /credit [amount] [userId?]
        const args = ctx.message?.text?.split(' ').slice(1) || [];
        const amount = parseInt(args[0]) || 10000;
        const targetId = args[1] || String(userId);
        const player = await (0, playerStore_js_1.addCoins)(targetId, amount, 0, `admin_credit_${Date.now()}`);
        if (player) {
            await ctx.reply(`✅ **Credited ${amount.toLocaleString()} coins**\n\n` +
                `👤 Player: ${player.username}\n` +
                `💰 New Balance: ${player.quackBalance.toLocaleString()} coins`, { parse_mode: 'Markdown' });
        }
        else {
            await ctx.reply('❌ Failed to credit coins');
        }
    });
    // /reset command - Admin only (reset player for testing)
    exports.bot.command('reset', async (ctx) => {
        const ADMIN_IDS = ['7306041271'];
        const userId = ctx.from?.id;
        if (!userId || !ADMIN_IDS.includes(String(userId))) {
            await ctx.reply('❌ Admin only command');
            return;
        }
        // This will create a fresh player - for now just inform
        await ctx.reply(`⚠️ To reset your account, the database record needs to be deleted.\n` +
            `Use /credit to add test coins instead!`);
    });
    // ============================================
    // Callback Query Handlers (Button Presses)
    // ============================================
    // Coin shop
    exports.bot.callbackQuery('shop_coins', async (ctx) => {
        const keyboard = new grammy_1.InlineKeyboard()
            .text('🪙 10K - 10⭐', 'buy_coins_starter')
            .text('💰 55K - 45⭐', 'buy_coins_basic')
            .row()
            .text('💎 175K - 120⭐', 'buy_coins_pro')
            .text('🏆 600K - 350⭐', 'buy_coins_mega')
            .row()
            .text('🐋 2.5M - 1200⭐', 'buy_coins_whale')
            .row()
            .text('◀️ Back', 'shop_main');
        await ctx.editMessageText(`💰 **Coin Packs**\n\n` +
            `🪙 **Starter** - 10,000 coins - 10⭐\n` +
            `💰 **Basic** - 55,000 coins - 45⭐ (10% bonus!)\n` +
            `💎 **Pro** - 175,000 coins - 120⭐ (17% bonus!)\n` +
            `🏆 **Mega** - 600,000 coins - 350⭐ (20% bonus!)\n` +
            `🐋 **Whale** - 2,500,000 coins - 1200⭐ (25% bonus!)\n\n` +
            `Select a pack to purchase:`, { parse_mode: 'Markdown', reply_markup: keyboard });
        await ctx.answerCallbackQuery();
    });
    // Boost shop
    exports.bot.callbackQuery('shop_boosts', async (ctx) => {
        const keyboard = new grammy_1.InlineKeyboard()
            .text('⚡ 2x 1hr - 15⭐', 'buy_boost_2x_1h')
            .text('🚀 3x 1hr - 35⭐', 'buy_boost_3x_1h')
            .row()
            .text('💥 5x 30min - 50⭐', 'buy_boost_5x_30m')
            .row()
            .text('◀️ Back', 'shop_main');
        await ctx.editMessageText(`⚡ **Boost Packs**\n\n` +
            `⚡ **2x Boost** - 1 Hour - 15⭐\n` +
            `🚀 **3x Boost** - 1 Hour - 35⭐\n` +
            `💥 **5x Boost** - 30 Minutes - 50⭐\n\n` +
            `Boosts multiply your earnings!\n\n` +
            `Select a boost to purchase:`, { parse_mode: 'Markdown', reply_markup: keyboard });
        await ctx.answerCallbackQuery();
    });
    // Premium shop
    exports.bot.callbackQuery('shop_premium', async (ctx) => {
        const keyboard = new grammy_1.InlineKeyboard()
            .text('⭐ 1 Week - 75⭐', 'buy_premium_week')
            .text('🌟 1 Month - 250⭐', 'buy_premium_month')
            .row()
            .text('👑 Lifetime - 1500⭐', 'buy_premium_lifetime')
            .row()
            .text('◀️ Back', 'shop_main');
        await ctx.editMessageText(`⭐ **Premium Membership**\n\n` +
            `Premium includes:\n` +
            `• 🚫 No Ads\n` +
            `• 💰 1.5x Earnings Multiplier\n` +
            `• 🏆 Exclusive Premium Badge\n\n` +
            `⭐ **1 Week** - 75⭐\n` +
            `🌟 **1 Month** - 250⭐\n` +
            `👑 **Lifetime** - 1500⭐ (Best Value!)\n\n` +
            `Select a plan:`, { parse_mode: 'Markdown', reply_markup: keyboard });
        await ctx.answerCallbackQuery();
    });
    // Back to main shop
    exports.bot.callbackQuery('shop_main', async (ctx) => {
        const keyboard = new grammy_1.InlineKeyboard()
            .text('💰 Coin Packs', 'shop_coins')
            .text('⚡ Boosts', 'shop_boosts')
            .row()
            .text('⭐ Premium', 'shop_premium')
            .text('❌ Close', 'close_menu');
        await ctx.editMessageText(`🛒 **Duck Duck Jeep Shop**\n\n` +
            `Purchase items with Telegram Stars ⭐\n\n` +
            `Choose a category:`, { parse_mode: 'Markdown', reply_markup: keyboard });
        await ctx.answerCallbackQuery();
    });
    // Close menu
    exports.bot.callbackQuery('close_menu', async (ctx) => {
        await ctx.deleteMessage();
        await ctx.answerCallbackQuery('Menu closed');
    });
    // ============================================
    // Purchase Handlers - Create Star Invoices
    // ============================================
    // Handle all buy_ callbacks
    exports.bot.callbackQuery(/^buy_(.+)$/, async (ctx) => {
        const itemId = ctx.match[1];
        const item = SHOP_ITEMS[itemId];
        if (!item) {
            await ctx.answerCallbackQuery({ text: 'Item not found!', show_alert: true });
            return;
        }
        try {
            // Send invoice directly using sendInvoice with object params
            await ctx.api.sendInvoice(ctx.chat.id, item.name, item.description, JSON.stringify({
                itemId,
                userId: ctx.from.id,
                timestamp: Date.now(),
            }), 'XTR', // currency (Stars)
            [{ label: item.name, amount: item.stars }] // prices
            );
            await ctx.answerCallbackQuery({ text: `Invoice for ${item.name} sent!` });
        }
        catch (error) {
            console.error('Error creating invoice:', error);
            await ctx.answerCallbackQuery({
                text: 'Failed to create invoice. Please try again.',
                show_alert: true
            });
        }
    });
    // ============================================
    // Pre-Checkout Query (Required for payments)
    // ============================================
    exports.bot.on('pre_checkout_query', async (ctx) => {
        // Answer the pre-checkout query to allow the payment
        // In production, you might want to verify the user can receive the item
        console.log('📦 Pre-checkout query:', ctx.preCheckoutQuery);
        await ctx.answerPreCheckoutQuery(true);
    });
    // ============================================
    // Successful Payment Handler
    // ============================================
    exports.bot.on('message:successful_payment', async (ctx) => {
        const payment = ctx.message.successful_payment;
        console.log('💫 Successful payment:', payment);
        try {
            const payload = JSON.parse(payment.invoice_payload);
            const itemId = payload.itemId;
            const item = SHOP_ITEMS[itemId];
            const telegramId = ctx.from.id;
            const paymentId = payment.telegram_payment_charge_id;
            if (!item) {
                await ctx.reply('⚠️ Error processing purchase. Please contact support.');
                return;
            }
            // 🔒 SECURITY: Record verified payment in database FIRST to prevent double-crediting
            try {
                await (0, index_js_1.query)(`INSERT INTO bot_verified_payments (telegram_payment_id, telegram_id, item_id, stars_amount, credited, created_at)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (telegram_payment_id) DO NOTHING`, [paymentId, String(telegramId), itemId, payment.total_amount, true, Date.now()]);
                console.log(`🔒 Payment ${paymentId} recorded in database`);
            }
            catch (dbError) {
                console.error('Error recording payment:', dbError);
            }
            console.log(`💰 User ${telegramId} purchased ${itemId} for ${payment.total_amount} stars`);
            // Credit the user's account based on purchase type
            let confirmationMessage = '';
            if (itemId.startsWith('coins_')) {
                // Add coins to player account
                const player = await (0, playerStore_js_1.addCoins)(telegramId, item.value, item.stars, paymentId);
                confirmationMessage =
                    `✅ **Purchase Successful!**\n\n` +
                        `🪙 You received **${item.value.toLocaleString()} coins**!\n\n` +
                        `💰 New Balance: **${player?.quackBalance.toLocaleString() || item.value.toLocaleString()}** coins\n\n` +
                        `Thank you for your purchase! 🦆`;
            }
            else if (itemId.startsWith('boost_')) {
                // Activate boost
                const durationMs = itemId.includes('30m') ? 30 * 60 * 1000 : 60 * 60 * 1000;
                const duration = itemId.includes('30m') ? '30 minutes' : '1 hour';
                await (0, playerStore_js_1.activateBoost)(telegramId, item.value, durationMs, item.stars, paymentId);
                confirmationMessage =
                    `✅ **Purchase Successful!**\n\n` +
                        `⚡ **${item.value}x Boost** activated for ${duration}!\n\n` +
                        `Your earnings are now multiplied! 🚀`;
            }
            else if (itemId.startsWith('premium_')) {
                // Activate premium
                await (0, playerStore_js_1.activatePremium)(telegramId, item.value, item.stars, paymentId);
                const duration = itemId.includes('lifetime') ? 'LIFETIME' : `${item.value} days`;
                confirmationMessage =
                    `✅ **Purchase Successful!**\n\n` +
                        `⭐ **Premium** activated for ${duration}!\n\n` +
                        `Enjoy:\n` +
                        `• 🚫 No Ads\n` +
                        `• 💰 1.5x Earnings\n` +
                        `• 🏆 Premium Badge\n\n` +
                        `Thank you for supporting Duck Duck Jeep! 👑`;
            }
            await ctx.reply(confirmationMessage, { parse_mode: 'Markdown' });
        }
        catch (error) {
            console.error('Error processing payment:', error);
            await ctx.reply('✅ Payment received! Your purchase is being processed.');
        }
    });
    // ============================================
    // Error Handler
    // ============================================
    exports.bot.catch((err) => {
        console.error('Bot error:', err);
    });
}
// ============================================
// Webhook Handler for Express
// ============================================
exports.botWebhook = exports.bot ? (0, grammy_1.webhookCallback)(exports.bot, 'express') : null;
// ============================================
// Create Invoice Link API (for frontend use)
// ============================================
async function createInvoiceLink(itemId, userId) {
    if (!exports.bot)
        return null;
    const item = SHOP_ITEMS[itemId];
    if (!item)
        return null;
    try {
        const invoiceLink = await exports.bot.api.createInvoiceLink(item.name, item.description, JSON.stringify({ itemId, userId, timestamp: Date.now() }), '', 'XTR', [{ label: item.name, amount: item.stars }]);
        return invoiceLink;
    }
    catch (error) {
        console.error('Error creating invoice link:', error);
        return null;
    }
}
// Start polling (for development only)
async function startPolling() {
    if (!exports.bot) {
        console.warn('⚠️ Bot not initialized - set TELEGRAM_BOT_TOKEN');
        return;
    }
    console.log('🤖 Starting bot in polling mode...');
    await exports.bot.start();
}
exports.default = exports.bot;
//# sourceMappingURL=index.js.map