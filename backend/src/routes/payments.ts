// Telegram Stars Payment Routes for Duck Duck Jeep

import { Router, Request, Response } from 'express';
import { createInvoiceLink } from '../bot/index.js';
import { query } from '../db/index.js';

const router = Router();

// ============================================
// REVENUE SPLIT - 10% goes to Duck Conservation Fund! 🦆
// ============================================
const CONSERVATION_FUND_PERCENT = 0.10; // 10% of all proceeds
const STARS_TO_USD_RATE = 0.013; // Approximate USD value per Star

// ============================================
// SHOP ITEMS - Stars Prices
// ============================================

interface ShopItem {
  id: string;
  name: string;
  description: string;
  starsPrice: number;
  type: 'coins' | 'boost' | 'premium' | 'cosmetic';
  value: number; // coins amount, boost multiplier, or days of premium
  icon: string;
  popular?: boolean;
  bestValue?: boolean;
}

const SHOP_ITEMS: ShopItem[] = [
  // Coin Packages
  {
    id: 'coins_starter',
    name: 'Starter Pack',
    description: '10,000 coins to get you started',
    starsPrice: 10,
    type: 'coins',
    value: 10000,
    icon: '🪙',
  },
  {
    id: 'coins_basic',
    name: 'Basic Bundle',
    description: '50,000 coins + 5,000 bonus',
    starsPrice: 45,
    type: 'coins',
    value: 55000,
    icon: '💰',
    popular: true,
  },
  {
    id: 'coins_pro',
    name: 'Pro Pack',
    description: '150,000 coins + 25,000 bonus',
    starsPrice: 120,
    type: 'coins',
    value: 175000,
    icon: '💎',
  },
  {
    id: 'coins_mega',
    name: 'Mega Bundle',
    description: '500,000 coins + 100,000 bonus',
    starsPrice: 350,
    type: 'coins',
    value: 600000,
    icon: '🏆',
    bestValue: true,
  },
  {
    id: 'coins_whale',
    name: 'Whale Pack',
    description: '2,000,000 coins + 500,000 bonus',
    starsPrice: 1200,
    type: 'coins',
    value: 2500000,
    icon: '🐋',
  },

  // Boosts
  {
    id: 'boost_2x_1h',
    name: '2x Boost (1 Hour)',
    description: 'Double your earnings for 1 hour',
    starsPrice: 15,
    type: 'boost',
    value: 2, // multiplier
    icon: '⚡',
  },
  {
    id: 'boost_3x_1h',
    name: '3x Boost (1 Hour)',
    description: 'Triple your earnings for 1 hour',
    starsPrice: 35,
    type: 'boost',
    value: 3,
    icon: '🚀',
    popular: true,
  },
  {
    id: 'boost_5x_30m',
    name: '5x Boost (30 Min)',
    description: '5x earnings for 30 minutes',
    starsPrice: 50,
    type: 'boost',
    value: 5,
    icon: '💥',
  },

  // Premium Subscription
  {
    id: 'premium_week',
    name: 'Premium (1 Week)',
    description: 'No ads + 1.5x earnings + exclusive badge',
    starsPrice: 75,
    type: 'premium',
    value: 7, // days
    icon: '⭐',
  },
  {
    id: 'premium_month',
    name: 'Premium (1 Month)',
    description: 'No ads + 1.5x earnings + exclusive badge',
    starsPrice: 250,
    type: 'premium',
    value: 30,
    icon: '🌟',
    popular: true,
  },
  {
    id: 'premium_lifetime',
    name: 'Premium (Lifetime)',
    description: 'Permanent premium status forever!',
    starsPrice: 1500,
    type: 'premium',
    value: 36500, // 100 years
    icon: '👑',
    bestValue: true,
  },

  // Remove Ads Only
  {
    id: 'remove_ads_week',
    name: 'Remove Ads (1 Week)',
    description: 'Play without any ads',
    starsPrice: 25,
    type: 'premium',
    value: 7,
    icon: '🚫',
  },
  {
    id: 'remove_ads_month',
    name: 'Remove Ads (1 Month)',
    description: 'Play without any ads',
    starsPrice: 80,
    type: 'premium',
    value: 30,
    icon: '🚫',
  },

  // Jeep Upgrades - Visual Effects
  {
    id: 'jeep_tire_squeal',
    name: 'Tire Squeal Effect',
    description: 'Tires screech & smoke at 5+ combo! 🔊',
    starsPrice: 25,
    type: 'cosmetic',
    value: 1, // permanent unlock
    icon: '🛞',
    popular: true,
  },
  {
    id: 'jeep_afterburner',
    name: 'Afterburner Flames',
    description: 'F-16 style flames blast from your Jeep at 10+ combo! 🔥',
    starsPrice: 50,
    type: 'cosmetic',
    value: 1, // permanent unlock
    icon: '🚀',
    bestValue: true,
  },
];

// ============================================
// GET /api/payments/shop
// Get all available shop items
// ============================================
router.get('/shop', async (req: Request, res: Response) => {
  try {
    // Group items by type
    const shop = {
      coins: SHOP_ITEMS.filter(item => item.type === 'coins'),
      boosts: SHOP_ITEMS.filter(item => item.type === 'boost'),
      premium: SHOP_ITEMS.filter(item => item.type === 'premium'),
      jeepUpgrades: SHOP_ITEMS.filter(item => item.type === 'cosmetic'),
    };

    res.json({
      success: true,
      shop,
      currency: 'stars',
      note: 'Pay with Telegram Stars ⭐',
    });
  } catch (error) {
    console.error('Error fetching shop:', error);
    res.status(500).json({ error: 'Failed to fetch shop items' });
  }
});

// ============================================
// POST /api/payments/create-invoice
// Create a Stars payment invoice
// ============================================
router.post('/create-invoice', async (req: Request, res: Response) => {
  try {
    const { telegramId, itemId } = req.body;

    if (!telegramId || !itemId) {
      return res.status(400).json({ error: 'Missing telegramId or itemId' });
    }

    const item = SHOP_ITEMS.find(i => i.id === itemId);
    if (!item) {
      return res.status(404).json({ error: 'Item not found' });
    }

    // Try to create a real invoice link via the bot
    const invoiceUrl = await createInvoiceLink(itemId, parseInt(telegramId));

    // Create invoice payload for Telegram Stars
    // The frontend will use this with Telegram WebApp.openInvoice()
    const invoicePayload = {
      title: item.name,
      description: item.description,
      payload: JSON.stringify({
        itemId: item.id,
        telegramId,
        type: item.type,
        value: item.value,
        timestamp: Date.now(),
      }),
      currency: 'XTR', // Telegram Stars currency code
      prices: [
        {
          label: item.name,
          amount: item.starsPrice, // Stars amount (no conversion needed)
        },
      ],
    };

    // Generate unique invoice ID
    const invoiceId = `inv_${telegramId}_${itemId}_${Date.now()}`;

    res.json({
      success: true,
      invoiceId,
      invoiceUrl, // Real Telegram invoice URL
      item,
      invoicePayload,
      starsPrice: item.starsPrice,
    });
  } catch (error) {
    console.error('Error creating invoice:', error);
    res.status(500).json({ error: 'Failed to create invoice' });
  }
});

// ============================================
// POST /api/payments/verify
// Verify a successful payment and credit the user
// Shop purchases: 100% to business (after Telegram's 30% cut)
// Lottery/Racing: 40% business, 30% to winner via instant TON
// ============================================
router.post('/verify', async (req: Request, res: Response) => {
  try {
    const { telegramId, paymentId, itemId } = req.body;

    if (!telegramId || !itemId) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const item = SHOP_ITEMS.find(i => i.id === itemId);
    if (!item) {
      return res.status(404).json({ error: 'Item not found' });
    }

    // In production, verify the payment with Telegram Bot API
    // For now, we'll trust the client and process the reward

    const now = Date.now();
    const starsAmount = item.starsPrice;
    
    // Revenue split: 10% goes to Duck Conservation Fund! 🦆
    const conservationShare = Math.floor(starsAmount * CONSERVATION_FUND_PERCENT);
    const conservationUsd = conservationShare * STARS_TO_USD_RATE;
    const businessShare = starsAmount - conservationShare;

    // Get player ID
    const playerResult = await query(
      'SELECT id FROM players WHERE telegram_id = $1',
      [telegramId]
    );
    
    const playerId = playerResult.rows[0]?.id;

    // Record the purchase in the database
    const purchaseResult = await query(
      `INSERT INTO purchases (player_id, telegram_id, item_id, stars_spent, telegram_payment_id, created_at)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [playerId, telegramId, itemId, starsAmount, paymentId || null, now]
    );
    
    const purchaseId = purchaseResult.rows[0].id;

    // Record the revenue split with conservation fund
    await query(
      `INSERT INTO revenue_splits (purchase_id, stars_total, business_share, payout_pool_share, reserve_share, conservation_share, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [purchaseId, starsAmount, businessShare, 0, 0, conservationShare, now]
    );

    // Add to conservation fund 🦆
    await query(
      `UPDATE conservation_fund SET 
        total_stars = total_stars + $1, 
        total_usd = total_usd + $2,
        last_updated = $3
       WHERE id = 1`,
      [conservationShare, conservationUsd, now]
    );

    // Record individual contribution
    await query(
      `INSERT INTO conservation_contributions (purchase_id, telegram_id, stars_amount, usd_amount, created_at)
       VALUES ($1, $2, $3, $4, $5)`,
      [purchaseId, telegramId, conservationShare, conservationUsd, now]
    );

    console.log(`🦆 Conservation fund: +${conservationShare} stars ($${conservationUsd.toFixed(4)}) from ${telegramId}`);

    // No payout pool contribution from shop purchases
    // Payouts only from lottery/racing entry fees

    // Update player's total spent
    await query(
      `UPDATE players SET total_spent_stars = total_spent_stars + $1 WHERE telegram_id = $2`,
      [starsAmount, telegramId]
    );

    let reward: any = {};

    switch (item.type) {
      case 'coins':
        // Add coins to player balance
        await query(
          `UPDATE players SET quack_balance = quack_balance + $1, total_earned = total_earned + $1 WHERE telegram_id = $2`,
          [item.value, telegramId]
        );
        reward = {
          type: 'coins',
          amount: item.value,
          message: `Added ${item.value.toLocaleString()} coins to your account!`,
        };
        break;

      case 'boost':
        const boostDuration = item.id.includes('30m') ? 30 * 60 * 1000 : 60 * 60 * 1000;
        const boostExpiresAt = now + boostDuration;
        await query(
          `UPDATE players SET boost_active = true, boost_multiplier = $1, boost_expires_at = $2 WHERE telegram_id = $3`,
          [item.value, boostExpiresAt, telegramId]
        );
        reward = {
          type: 'boost',
          multiplier: item.value,
          duration: boostDuration,
          expiresAt: new Date(boostExpiresAt).toISOString(),
          message: `${item.value}x boost activated for ${item.id.includes('30m') ? '30 minutes' : '1 hour'}!`,
        };
        break;

      case 'premium':
        const premiumDays = item.value;
        const isLifetime = item.id.includes('lifetime');
        const premiumExpiresAt = isLifetime ? null : now + (premiumDays * 24 * 60 * 60 * 1000);
        await query(
          `UPDATE players SET premium_active = true, premium_expires_at = $1, premium_is_lifetime = $2 WHERE telegram_id = $3`,
          [premiumExpiresAt, isLifetime, telegramId]
        );
        reward = {
          type: 'premium',
          days: premiumDays,
          expiresAt: premiumExpiresAt ? new Date(premiumExpiresAt).toISOString() : null,
          features: ['no_ads', 'bonus_multiplier', 'exclusive_badge'],
          message: isLifetime 
            ? 'Lifetime Premium activated! 👑' 
            : `Premium activated for ${premiumDays} days!`,
        };
        break;

      case 'cosmetic':
        // Handle Jeep visual effect upgrades
        let effectName = '';
        let effectKey = '';
        
        if (item.id === 'jeep_tire_squeal') {
          effectName = 'Tire Squeal Effect';
          effectKey = 'tireSqueal';
        } else if (item.id === 'jeep_afterburner') {
          effectName = 'Afterburner Flames';
          effectKey = 'afterburner';
        }
        
        // Store the unlock in the database
        await query(
          `INSERT INTO player_cosmetics (telegram_id, cosmetic_id, unlocked_at)
           VALUES ($1, $2, $3)
           ON CONFLICT (telegram_id, cosmetic_id) DO NOTHING`,
          [telegramId, item.id, now]
        );
        
        reward = {
          type: 'cosmetic',
          effectId: item.id,
          effectKey: effectKey,
          message: `${effectName} unlocked! 🎉 ${item.id === 'jeep_tire_squeal' ? 'Get 5+ combo to see tire smoke!' : 'Get 10+ combo to blast afterburner flames!'}`,
        };
        break;
    }

    // Log the purchase
    console.log(`💫 Purchase: User ${telegramId} bought ${item.id} for ${starsAmount} stars`);
    console.log(`   💰 100% to Business (after Telegram's 30% cut)`);

    res.json({
      success: true,
      purchase: {
        id: purchaseId,
        itemId: item.id,
        itemName: item.name,
        starsSpent: starsAmount,
        purchasedAt: new Date(now).toISOString(),
      },
      revenueSplit: {
        telegram: '30%',
        business: '70%',
        note: 'Shop purchases go 100% to business. Player payouts only from lottery/racing.',
      },
      reward,
    });
  } catch (error) {
    console.error('Error verifying payment:', error);
    res.status(500).json({ error: 'Failed to verify payment' });
  }
});

// ============================================
// GET /api/payments/history/:telegramId
// Get purchase history for a user
// ============================================
router.get('/history/:telegramId', async (req: Request, res: Response) => {
  try {
    const { telegramId } = req.params;

    // In production, fetch from database
    // For now, return empty history
    res.json({
      success: true,
      telegramId,
      purchases: [],
      totalSpent: 0,
    });
  } catch (error) {
    console.error('Error fetching purchase history:', error);
    res.status(500).json({ error: 'Failed to fetch purchase history' });
  }
});

// ============================================
// GET /api/payments/status/:telegramId
// Get premium/boost status for a user
// ============================================
router.get('/status/:telegramId', async (req: Request, res: Response) => {
  try {
    const { telegramId } = req.params;

    // In production, fetch from database
    // For now, return default status
    res.json({
      success: true,
      telegramId,
      premium: {
        active: false,
        expiresAt: null,
        isLifetime: false,
      },
      boost: {
        active: false,
        multiplier: 1,
        expiresAt: null,
      },
      adsDisabled: false,
    });
  } catch (error) {
    console.error('Error fetching status:', error);
    res.status(500).json({ error: 'Failed to fetch status' });
  }
});

// ============================================
// GET /api/payments/conservation-fund
// Get the Duck Conservation Fund totals 🦆
// 10% of all proceeds go to help real ducks!
// ============================================
router.get('/conservation-fund', async (req: Request, res: Response) => {
  try {
    // Get fund totals
    const fundResult = await query(
      'SELECT total_stars, total_usd, last_updated FROM conservation_fund WHERE id = 1'
    );
    
    const fund = fundResult.rows[0] || { total_stars: 0, total_usd: 0 };
    
    // Get total number of contributors
    const contributorResult = await query(
      'SELECT COUNT(DISTINCT telegram_id) as count FROM conservation_contributions'
    );
    
    const contributors = parseInt(contributorResult.rows[0]?.count || '0');
    
    // Get recent contributions (last 5)
    const recentResult = await query(
      `SELECT telegram_id, stars_amount, usd_amount, created_at 
       FROM conservation_contributions 
       ORDER BY created_at DESC 
       LIMIT 5`
    );

    // Calculate progress toward $1M goal
    const totalUsd = parseFloat(fund.total_usd || '0');
    const goalAmount = 1000000; // $1 Million for first land purchase
    const progressPercent = Math.min((totalUsd / goalAmount) * 100, 100);
    
    res.json({
      success: true,
      fund: {
        totalStars: parseInt(fund.total_stars || '0'),
        totalUsd: totalUsd,
        contributors: contributors,
        lastUpdated: fund.last_updated ? parseInt(fund.last_updated) : null,
        mission: '10% of ALL proceeds go to purchasing land for duck habitats 🦆🌿',
        // First land purchase goal
        goalAmount: goalAmount,
        progressPercent: progressPercent,
        amountRemaining: Math.max(goalAmount - totalUsd, 0),
      },
      recentContributions: recentResult.rows.map(r => ({
        stars: r.stars_amount,
        usd: parseFloat(r.usd_amount),
        timestamp: parseInt(r.created_at),
      })),
    });
  } catch (error) {
    console.error('Error fetching conservation fund:', error);
    res.status(500).json({ error: 'Failed to fetch conservation fund' });
  }
});

// ============================================
// GET /api/payments/my-conservation-contribution/:telegramId
// Get individual user's contribution to duck conservation 🦆
// Shows how much they've personally helped save ducks!
// ============================================
router.get('/my-conservation-contribution/:telegramId', async (req: Request, res: Response) => {
  try {
    const { telegramId } = req.params;
    
    // Get user's total contributions
    const userResult = await query(
      `SELECT 
         COALESCE(SUM(stars_amount), 0) as total_stars,
         COALESCE(SUM(usd_amount), 0) as total_usd,
         COUNT(*) as contribution_count,
         MIN(created_at) as first_contribution,
         MAX(created_at) as last_contribution
       FROM conservation_contributions 
       WHERE telegram_id = $1`,
      [telegramId]
    );
    
    const userData = userResult.rows[0] || {};
    const userTotalUsd = parseFloat(userData.total_usd || '0');
    const userTotalStars = parseInt(userData.total_stars || '0');
    
    // Get overall fund total for percentage calculation
    const fundResult = await query(
      'SELECT total_usd FROM conservation_fund WHERE id = 1'
    );
    const fundTotal = parseFloat(fundResult.rows[0]?.total_usd || '1');
    
    // Calculate user's percentage of total fund
    const userPercentage = fundTotal > 0 ? (userTotalUsd / fundTotal) * 100 : 0;
    
    // Determine user's conservation rank based on contribution
    let rank = '🐣 Duckling'; // Default
    if (userTotalUsd >= 1000) rank = '🦆 Golden Goose';
    else if (userTotalUsd >= 500) rank = '🦆 Mallard Master';
    else if (userTotalUsd >= 100) rank = '🦆 Duck Champion';
    else if (userTotalUsd >= 50) rank = '🦆 Pond Protector';
    else if (userTotalUsd >= 10) rank = '🦆 Wetland Guardian';
    else if (userTotalUsd >= 1) rank = '🦆 Feathered Friend';
    
    res.json({
      success: true,
      contribution: {
        totalStars: userTotalStars,
        totalUsd: userTotalUsd,
        contributionCount: parseInt(userData.contribution_count || '0'),
        firstContribution: userData.first_contribution ? parseInt(userData.first_contribution) : null,
        lastContribution: userData.last_contribution ? parseInt(userData.last_contribution) : null,
        percentOfFund: parseFloat(userPercentage.toFixed(4)),
        conservationRank: rank,
      },
    });
  } catch (error) {
    console.error('Error fetching user conservation contribution:', error);
    res.status(500).json({ error: 'Failed to fetch contribution' });
  }
});

// ============================================
// GET /api/payments/conservation-wallet
// 🦆🌿 FULLY TRANSPARENT CONSERVATION WALLET
// Shows REAL blockchain balance - NOT a database number!
// Verify on: https://tonscan.org/address/{address}
// ============================================
router.get('/conservation-wallet', async (req: Request, res: Response) => {
  try {
    const conservationAddress = process.env.CONSERVATION_WALLET_ADDRESS;
    
    if (!conservationAddress) {
      return res.status(500).json({ 
        error: 'Conservation wallet not configured',
        message: 'CONSERVATION_WALLET_ADDRESS environment variable not set'
      });
    }

    // Fetch REAL balance from TON blockchain
    const IS_MAINNET = process.env.TON_NETWORK === 'mainnet';
    const API_BASE = IS_MAINNET 
      ? 'https://toncenter.com/api/v2'
      : 'https://testnet.toncenter.com/api/v2';
    
    let balanceTon = 0;
    let balanceNano = '0';
    let txCount = 0;
    
    try {
      // Fetch balance
      const balanceResponse = await fetch(`${API_BASE}/getAddressBalance?address=${conservationAddress}`);
      const balanceData = await balanceResponse.json() as { ok?: boolean; result?: string };
      
      if (balanceData.ok && balanceData.result) {
        balanceNano = balanceData.result;
        balanceTon = parseInt(balanceNano) / 1000000000; // Convert nanoton to TON
      }
      
      // Fetch transaction count (how many deposits)
      const txResponse = await fetch(`${API_BASE}/getTransactions?address=${conservationAddress}&limit=100`);
      const txData = await txResponse.json() as { ok?: boolean; result?: any[] };
      
      if (txData.ok && Array.isArray(txData.result)) {
        txCount = txData.result.length;
      }
    } catch (fetchError) {
      console.error('Error fetching from TON API:', fetchError);
    }

    // Current TON price (approximate, could fetch from API)
    const TON_USD_PRICE = 6.0; // Update this or fetch dynamically
    const balanceUsd = balanceTon * TON_USD_PRICE;

    res.json({
      success: true,
      wallet: {
        // 🔒 THE WALLET ADDRESS - VERIFY ON BLOCKCHAIN!
        address: conservationAddress,
        
        // 💰 REAL blockchain balance
        balanceTon: parseFloat(balanceTon.toFixed(4)),
        balanceNano: balanceNano,
        balanceUsd: parseFloat(balanceUsd.toFixed(2)),
        
        // 📊 Stats
        transactionCount: txCount,
        network: IS_MAINNET ? 'mainnet' : 'testnet',
        
        // 🔗 Verification links
        explorerUrl: IS_MAINNET 
          ? `https://tonscan.org/address/${conservationAddress}`
          : `https://testnet.tonscan.org/address/${conservationAddress}`,
        tonviewerUrl: IS_MAINNET
          ? `https://tonviewer.com/${conservationAddress}`
          : `https://testnet.tonviewer.com/${conservationAddress}`,
        
        // 🦆 Mission
        mission: '100% of funds in this wallet go to purchasing protected duck habitats',
        transparency: 'This balance is fetched directly from the TON blockchain - verify it yourself!',
        
        // 💎 Goals
        goalAmount: 1000000, // $1M first land purchase
        progressPercent: parseFloat(((balanceUsd / 1000000) * 100).toFixed(4)),
        lastUpdated: Date.now(),
      }
    });
  } catch (error) {
    console.error('Error fetching conservation wallet:', error);
    res.status(500).json({ error: 'Failed to fetch conservation wallet' });
  }
});

// ============================================
// GET /api/payments/conservation-milestones
// Get conservation fund milestones and achievements 🦆🎯
// ============================================
const MILESTONES = [
  { amount: 100, name: 'First Ripple', emoji: '🌊', message: '$100 raised! The first step toward saving ducks!' },
  { amount: 500, name: 'Pond Starter', emoji: '🪷', message: '$500 raised! Enough to protect a small wetland!' },
  { amount: 1000, name: 'Wetland Guardian', emoji: '🦆', message: '$1,000 raised! Real impact for real ducks!' },
  { amount: 5000, name: 'Habitat Hero', emoji: '🏆', message: '$5,000 raised! Multiple habitats can be protected!' },
  { amount: 10000, name: 'Duck Dynasty', emoji: '👑', message: '$10,000 raised! You\'re changing duck lives!' },
  { amount: 50000, name: 'Conservation Champion', emoji: '🌟', message: '$50,000 raised! Major land purchase incoming!' },
  { amount: 100000, name: 'Sanctuary Builder', emoji: '🏛️', message: '$100,000 raised! Building a duck sanctuary!' },
  { amount: 500000, name: 'Wildlife Legend', emoji: '🌍', message: '$500,000 raised! Half way to our first land purchase!' },
  { amount: 1000000, name: 'Million Duck March', emoji: '🎉', message: '$1,000,000 raised! LAND PURCHASE TIME! 🦆🏡' },
];

router.get('/conservation-milestones', async (req: Request, res: Response) => {
  try {
    // Get current fund total
    const fundResult = await query(
      'SELECT total_usd FROM conservation_fund WHERE id = 1'
    );
    const currentAmount = parseFloat(fundResult.rows[0]?.total_usd || '0');

    // Determine which milestones are reached
    const milestonesWithStatus = MILESTONES.map(m => ({
      ...m,
      reached: currentAmount >= m.amount,
      current: currentAmount >= m.amount && (!MILESTONES.find(next => next.amount > m.amount && currentAmount >= next.amount)),
      progress: Math.min((currentAmount / m.amount) * 100, 100).toFixed(1)
    }));

    // Find next milestone
    const nextMilestone = MILESTONES.find(m => currentAmount < m.amount);
    const amountToNext = nextMilestone ? nextMilestone.amount - currentAmount : 0;

    // Count reached milestones
    const reachedCount = MILESTONES.filter(m => currentAmount >= m.amount).length;

    res.json({
      success: true,
      currentAmount: currentAmount.toFixed(2),
      milestones: milestonesWithStatus,
      nextMilestone: nextMilestone ? {
        ...nextMilestone,
        amountNeeded: amountToNext.toFixed(2),
        progressPercent: ((currentAmount / nextMilestone.amount) * 100).toFixed(1)
      } : null,
      reachedCount,
      totalMilestones: MILESTONES.length
    });
  } catch (error) {
    console.error('Error fetching milestones:', error);
    res.status(500).json({ error: 'Failed to fetch milestones' });
  }
});

export default router;
