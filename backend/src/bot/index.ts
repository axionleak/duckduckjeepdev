// Duck Duck Jeep - Telegram Bot Handler for Stars Payments

import { Bot, webhookCallback, InlineKeyboard } from 'grammy';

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

export const bot = BOT_TOKEN ? new Bot(BOT_TOKEN) : null;

// ============================================
// Bot Commands
// ============================================

if (bot) {
  // /start command
  bot.command('start', async (ctx) => {
    const keyboard = new InlineKeyboard()
      .webApp('🎮 Play Duck Duck Jeep', process.env.MINI_APP_URL || 'https://t.me/duck_duck_jeep_bot/duckduckjeepweb')
      .row()
      .text('💰 Buy Coins', 'shop_coins')
      .text('⚡ Buy Boosts', 'shop_boosts')
      .row()
      .text('⭐ Premium', 'shop_premium');

    await ctx.reply(
      `🦆 **Welcome to Duck Duck Jeep!**\n\n` +
      `Spot Jeeps, earn coins, and climb the leaderboard!\n\n` +
      `💰 **How to Play:**\n` +
      `• Tap the Jeep to earn coins\n` +
      `• Use boosts to multiply earnings\n` +
      `• Compete on the global leaderboard\n` +
      `• Complete tasks for bonus rewards\n\n` +
      `🚀 Ready to play?`,
      { 
        parse_mode: 'Markdown',
        reply_markup: keyboard 
      }
    );
  });

  // /shop command
  bot.command('shop', async (ctx) => {
    const keyboard = new InlineKeyboard()
      .text('💰 Coin Packs', 'shop_coins')
      .text('⚡ Boosts', 'shop_boosts')
      .row()
      .text('⭐ Premium', 'shop_premium')
      .text('❌ Close', 'close_menu');

    await ctx.reply(
      `🛒 **Duck Duck Jeep Shop**\n\n` +
      `Purchase items with Telegram Stars ⭐\n\n` +
      `Choose a category:`,
      { 
        parse_mode: 'Markdown',
        reply_markup: keyboard 
      }
    );
  });

  // /balance command
  bot.command('balance', async (ctx) => {
    const userId = ctx.from?.id;
    // In production, fetch from database
    await ctx.reply(
      `💰 Your Balance:\n\n` +
      `🪙 Coins: 0\n` +
      `⚡ Boost: None active\n` +
      `⭐ Premium: Not active\n\n` +
      `Use /shop to purchase items!`
    );
  });

  // ============================================
  // Callback Query Handlers (Button Presses)
  // ============================================

  // Coin shop
  bot.callbackQuery('shop_coins', async (ctx) => {
    const keyboard = new InlineKeyboard()
      .text('🪙 10K - 10⭐', 'buy_coins_starter')
      .text('💰 55K - 45⭐', 'buy_coins_basic')
      .row()
      .text('💎 175K - 120⭐', 'buy_coins_pro')
      .text('🏆 600K - 350⭐', 'buy_coins_mega')
      .row()
      .text('🐋 2.5M - 1200⭐', 'buy_coins_whale')
      .row()
      .text('◀️ Back', 'shop_main');

    await ctx.editMessageText(
      `💰 **Coin Packs**\n\n` +
      `🪙 **Starter** - 10,000 coins - 10⭐\n` +
      `💰 **Basic** - 55,000 coins - 45⭐ (10% bonus!)\n` +
      `💎 **Pro** - 175,000 coins - 120⭐ (17% bonus!)\n` +
      `🏆 **Mega** - 600,000 coins - 350⭐ (20% bonus!)\n` +
      `🐋 **Whale** - 2,500,000 coins - 1200⭐ (25% bonus!)\n\n` +
      `Select a pack to purchase:`,
      { parse_mode: 'Markdown', reply_markup: keyboard }
    );
    await ctx.answerCallbackQuery();
  });

  // Boost shop
  bot.callbackQuery('shop_boosts', async (ctx) => {
    const keyboard = new InlineKeyboard()
      .text('⚡ 2x 1hr - 15⭐', 'buy_boost_2x_1h')
      .text('🚀 3x 1hr - 35⭐', 'buy_boost_3x_1h')
      .row()
      .text('💥 5x 30min - 50⭐', 'buy_boost_5x_30m')
      .row()
      .text('◀️ Back', 'shop_main');

    await ctx.editMessageText(
      `⚡ **Boost Packs**\n\n` +
      `⚡ **2x Boost** - 1 Hour - 15⭐\n` +
      `🚀 **3x Boost** - 1 Hour - 35⭐\n` +
      `💥 **5x Boost** - 30 Minutes - 50⭐\n\n` +
      `Boosts multiply your earnings!\n\n` +
      `Select a boost to purchase:`,
      { parse_mode: 'Markdown', reply_markup: keyboard }
    );
    await ctx.answerCallbackQuery();
  });

  // Premium shop
  bot.callbackQuery('shop_premium', async (ctx) => {
    const keyboard = new InlineKeyboard()
      .text('⭐ 1 Week - 75⭐', 'buy_premium_week')
      .text('🌟 1 Month - 250⭐', 'buy_premium_month')
      .row()
      .text('👑 Lifetime - 1500⭐', 'buy_premium_lifetime')
      .row()
      .text('◀️ Back', 'shop_main');

    await ctx.editMessageText(
      `⭐ **Premium Membership**\n\n` +
      `Premium includes:\n` +
      `• 🚫 No Ads\n` +
      `• 💰 1.5x Earnings Multiplier\n` +
      `• 🏆 Exclusive Premium Badge\n\n` +
      `⭐ **1 Week** - 75⭐\n` +
      `🌟 **1 Month** - 250⭐\n` +
      `👑 **Lifetime** - 1500⭐ (Best Value!)\n\n` +
      `Select a plan:`,
      { parse_mode: 'Markdown', reply_markup: keyboard }
    );
    await ctx.answerCallbackQuery();
  });

  // Back to main shop
  bot.callbackQuery('shop_main', async (ctx) => {
    const keyboard = new InlineKeyboard()
      .text('💰 Coin Packs', 'shop_coins')
      .text('⚡ Boosts', 'shop_boosts')
      .row()
      .text('⭐ Premium', 'shop_premium')
      .text('❌ Close', 'close_menu');

    await ctx.editMessageText(
      `🛒 **Duck Duck Jeep Shop**\n\n` +
      `Purchase items with Telegram Stars ⭐\n\n` +
      `Choose a category:`,
      { parse_mode: 'Markdown', reply_markup: keyboard }
    );
    await ctx.answerCallbackQuery();
  });

  // Close menu
  bot.callbackQuery('close_menu', async (ctx) => {
    await ctx.deleteMessage();
    await ctx.answerCallbackQuery('Menu closed');
  });

  // ============================================
  // Purchase Handlers - Create Star Invoices
  // ============================================

  // Handle all buy_ callbacks
  bot.callbackQuery(/^buy_(.+)$/, async (ctx) => {
    const itemId = ctx.match![1];
    const item = SHOP_ITEMS[itemId as keyof typeof SHOP_ITEMS];

    if (!item) {
      await ctx.answerCallbackQuery({ text: 'Item not found!', show_alert: true });
      return;
    }

    try {
      // Create invoice link for Telegram Stars
      const invoiceLink = await ctx.api.createInvoiceLink(
        item.name,                    // title
        item.description,             // description
        JSON.stringify({              // payload (we'll receive this on successful payment)
          itemId,
          userId: ctx.from.id,
          timestamp: Date.now(),
        }),
        '',                           // provider_token (empty for Stars)
        'XTR',                        // currency (XTR = Telegram Stars)
        [{ label: item.name, amount: item.stars }], // prices
      );

      // Send the invoice link as a button
      const keyboard = new InlineKeyboard()
        .url(`Pay ${item.stars}⭐ for ${item.name}`, invoiceLink)
        .row()
        .text('◀️ Back to Shop', 'shop_main');

      await ctx.editMessageText(
        `🛒 **Purchase ${item.name}**\n\n` +
        `${item.description}\n\n` +
        `💰 Price: ${item.stars} Telegram Stars ⭐\n\n` +
        `Click the button below to complete your purchase:`,
        { parse_mode: 'Markdown', reply_markup: keyboard }
      );

      await ctx.answerCallbackQuery();
    } catch (error) {
      console.error('Error creating invoice:', error);
      await ctx.answerCallbackQuery({ 
        text: 'Failed to create invoice. Make sure Stars payments are enabled.', 
        show_alert: true 
      });
    }
  });

  // ============================================
  // Pre-Checkout Query (Required for payments)
  // ============================================

  bot.on('pre_checkout_query', async (ctx) => {
    // Answer the pre-checkout query to allow the payment
    // In production, you might want to verify the user can receive the item
    console.log('📦 Pre-checkout query:', ctx.preCheckoutQuery);
    await ctx.answerPreCheckoutQuery(true);
  });

  // ============================================
  // Successful Payment Handler
  // ============================================

  bot.on('message:successful_payment', async (ctx) => {
    const payment = ctx.message.successful_payment;
    console.log('💫 Successful payment:', payment);

    try {
      const payload = JSON.parse(payment.invoice_payload);
      const itemId = payload.itemId;
      const item = SHOP_ITEMS[itemId as keyof typeof SHOP_ITEMS];

      if (!item) {
        await ctx.reply('⚠️ Error processing purchase. Please contact support.');
        return;
      }

      // Credit the user's account
      // In production, update database here
      console.log(`💰 User ${ctx.from.id} purchased ${itemId} for ${payment.total_amount} stars`);

      // Send confirmation
      let confirmationMessage = '';

      if (itemId.startsWith('coins_')) {
        confirmationMessage = 
          `✅ **Purchase Successful!**\n\n` +
          `🪙 You received **${item.value.toLocaleString()} coins**!\n\n` +
          `Thank you for your purchase! 🦆`;
      } else if (itemId.startsWith('boost_')) {
        const duration = itemId.includes('30m') ? '30 minutes' : '1 hour';
        confirmationMessage = 
          `✅ **Purchase Successful!**\n\n` +
          `⚡ **${item.value}x Boost** activated for ${duration}!\n\n` +
          `Your earnings are now multiplied! 🚀`;
      } else if (itemId.startsWith('premium_')) {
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

    } catch (error) {
      console.error('Error processing payment:', error);
      await ctx.reply('✅ Payment received! Your purchase is being processed.');
    }
  });

  // ============================================
  // Error Handler
  // ============================================

  bot.catch((err) => {
    console.error('Bot error:', err);
  });
}

// ============================================
// Webhook Handler for Express
// ============================================

export const botWebhook = bot ? webhookCallback(bot, 'express') : null;

// ============================================
// Create Invoice Link API (for frontend use)
// ============================================

export async function createInvoiceLink(
  itemId: string,
  userId: number
): Promise<string | null> {
  if (!bot) return null;

  const item = SHOP_ITEMS[itemId as keyof typeof SHOP_ITEMS];
  if (!item) return null;

  try {
    const invoiceLink = await bot.api.createInvoiceLink(
      item.name,
      item.description,
      JSON.stringify({ itemId, userId, timestamp: Date.now() }),
      '',
      'XTR',
      [{ label: item.name, amount: item.stars }],
    );

    return invoiceLink;
  } catch (error) {
    console.error('Error creating invoice link:', error);
    return null;
  }
}

// Start polling (for development only)
export async function startPolling() {
  if (!bot) {
    console.warn('⚠️ Bot not initialized - set TELEGRAM_BOT_TOKEN');
    return;
  }

  console.log('🤖 Starting bot in polling mode...');
  await bot.start();
}

export default bot;
