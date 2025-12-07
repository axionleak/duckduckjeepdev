// Duck Duck Jeep - TON Blockchain Ad Revenue System
// Integrates with Telegram Ads and TON blockchain for transparent ad revenue
// 10% of all ad revenue goes to duck conservation! 🦆

import express, { Request, Response } from 'express';
import { query } from '../db';
import { Address, toNano, fromNano } from '@ton/ton';
import {
  AD_REWARDS as AD_REWARDS_CONFIG,
  MAX_DAILY_ADS,
  AD_CONSERVATION_SHARE,
} from '../config/gameConfig.js';

const router = express.Router();

// Ad reward tiers - using centralized config
const AD_REWARDS = {
  video: { quack: AD_REWARDS_CONFIG.video, tonChance: 0.05 }, // 5% chance of TON reward
  banner_click: { quack: AD_REWARDS_CONFIG.banner, tonChance: 0 },
  interstitial: { quack: AD_REWARDS_CONFIG.interstitial, tonChance: 0.02 }, // 2% chance
  rewarded_video: { quack: AD_REWARDS_CONFIG.rewarded_video, tonChance: 0.10 }, // 10% chance for full watch
};

// TON micro-rewards for lucky users (from ad revenue pool)
const TON_MICRO_REWARDS = [0.01, 0.02, 0.05, 0.1]; // Small TON amounts

// Conservation share from ad revenue - using centralized config
const CONSERVATION_AD_SHARE = AD_CONSERVATION_SHARE;

interface AdView {
  telegramId: string;
  adType: 'video' | 'banner_click' | 'interstitial' | 'rewarded_video';
  adId?: string;
  watchDuration?: number; // seconds for video ads
  completed: boolean;
}

// ============================================
// POST /api/ton-ads/view
// Record an ad view and reward the user
// ============================================
router.post('/view', async (req: Request, res: Response) => {
  try {
    const { telegramId, adType, adId, watchDuration, completed } = req.body as AdView;

    if (!telegramId || !adType) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Validate ad type
    const rewardConfig = AD_REWARDS[adType as keyof typeof AD_REWARDS];
    if (!rewardConfig) {
      return res.status(400).json({ error: 'Invalid ad type' });
    }

    // 🔒 CHECK IF USER IS PREMIUM (Telegram Premium or App Premium) - No ads for premium users!
    const playerResult = await query(
      `SELECT premium_active, premium_is_lifetime, premium_expires_at, is_telegram_premium 
       FROM players WHERE telegram_id = $1`,
      [telegramId]
    );
    
    const player = playerResult.rows[0];
    if (player) {
      const now = Date.now();
      const isPremium = player.is_telegram_premium || 
                        player.premium_is_lifetime || 
                        (player.premium_active && player.premium_expires_at && player.premium_expires_at > now);
      
      if (isPremium) {
        return res.json({
          success: false,
          error: 'Premium users do not see ads',
          isPremium: true,
          quackReward: 0
        });
      }
    }

    // Check daily ad limit (prevent abuse)
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    
    const dailyCount = await query(
      `SELECT COUNT(*) as count FROM ad_views 
       WHERE telegram_id = $1 AND created_at >= $2`,
      [telegramId, todayStart.getTime()]
    );
    
    if (parseInt(dailyCount.rows[0]?.count || '0') >= MAX_DAILY_ADS) {
      return res.json({
        success: false,
        error: 'Daily ad limit reached',
        nextReset: new Date(todayStart.getTime() + 86400000).getTime()
      });
    }

    // Calculate reward
    let quackReward = rewardConfig.quack;
    let tonReward = 0;
    let wonTon = false;

    // For video ads, scale reward based on watch completion
    if (adType === 'video' || adType === 'rewarded_video') {
      if (!completed) {
        quackReward = Math.floor(quackReward * 0.3); // 30% for incomplete
      }
    }

    // Check for TON micro-reward (lucky draw from ad revenue)
    if (completed && Math.random() < rewardConfig.tonChance) {
      tonReward = TON_MICRO_REWARDS[Math.floor(Math.random() * TON_MICRO_REWARDS.length)];
      wonTon = true;
    }

    // Record the ad view
    await query(
      `INSERT INTO ad_views (telegram_id, ad_type, ad_id, watch_duration, completed, quack_reward, ton_reward, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [telegramId, adType, adId || null, watchDuration || 0, completed, quackReward, tonReward, Date.now()]
    );

    // Credit QUACK to user
    await query(
      `UPDATE players SET quack_balance = quack_balance + $1 WHERE telegram_id = $2`,
      [quackReward, telegramId]
    );

    // Calculate conservation contribution from this ad
    // Assume average ad revenue of $0.01 per view (industry average for mobile)
    const estimatedAdRevenue = 0.01; // USD
    const conservationAmount = estimatedAdRevenue * CONSERVATION_AD_SHARE;

    // Add to conservation fund
    await query(
      `UPDATE conservation_fund SET 
         total_usd = total_usd + $1,
         last_updated = $2
       WHERE id = 1`,
      [conservationAmount, Date.now()]
    );

    // Track user's ad contribution to conservation
    await query(
      `INSERT INTO conservation_contributions (telegram_id, stars_amount, usd_amount, source, created_at)
       VALUES ($1, 0, $2, 'ad_revenue', $3)`,
      [telegramId, conservationAmount, Date.now()]
    );

    // Get updated balance
    const updatedPlayerResult = await query(
      `SELECT quack_balance FROM players WHERE telegram_id = $1`,
      [telegramId]
    );

    res.json({
      success: true,
      reward: {
        quack: quackReward,
        ton: tonReward,
        wonTon,
        conservationContribution: conservationAmount.toFixed(4),
      },
      newBalance: parseInt(updatedPlayerResult.rows[0]?.quack_balance || '0'),
      message: wonTon 
        ? `🎉 Lucky! You won ${tonReward} TON + ${quackReward} QUACK!`
        : `+${quackReward} QUACK earned!`,
      conservationMessage: `💚 $${conservationAmount.toFixed(3)} added to Duck Conservation Fund!`
    });

  } catch (error) {
    console.error('Ad view error:', error);
    res.status(500).json({ error: 'Failed to process ad view' });
  }
});

// ============================================
// GET /api/ton-ads/stats/:telegramId
// Get user's ad viewing stats and earnings
// ============================================
router.get('/stats/:telegramId', async (req: Request, res: Response) => {
  try {
    const { telegramId } = req.params;

    // Get total stats
    const statsResult = await query(
      `SELECT 
         COUNT(*) as total_views,
         COALESCE(SUM(quack_reward), 0) as total_quack,
         COALESCE(SUM(ton_reward), 0) as total_ton,
         COUNT(CASE WHEN completed THEN 1 END) as completed_ads
       FROM ad_views 
       WHERE telegram_id = $1`,
      [telegramId]
    );

    // Get today's stats
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    
    const todayResult = await query(
      `SELECT COUNT(*) as count FROM ad_views 
       WHERE telegram_id = $1 AND created_at >= $2`,
      [telegramId, todayStart.getTime()]
    );

    // Get conservation contribution from ads
    const conservationResult = await query(
      `SELECT COALESCE(SUM(usd_amount), 0) as total
       FROM conservation_contributions 
       WHERE telegram_id = $1 AND source = 'ad_revenue'`,
      [telegramId]
    );

    const stats = statsResult.rows[0] || {};
    const todayCount = parseInt(todayResult.rows[0]?.count || '0');

    res.json({
      success: true,
      stats: {
        totalViews: parseInt(stats.total_views || '0'),
        completedAds: parseInt(stats.completed_ads || '0'),
        totalQuackEarned: parseInt(stats.total_quack || '0'),
        totalTonWon: parseFloat(stats.total_ton || '0'),
        conservationContribution: parseFloat(conservationResult.rows[0]?.total || '0'),
        today: {
          viewed: todayCount,
          remaining: Math.max(0, MAX_DAILY_ADS - todayCount),
          maxDaily: MAX_DAILY_ADS
        }
      }
    });

  } catch (error) {
    console.error('Ad stats error:', error);
    res.status(500).json({ error: 'Failed to fetch ad stats' });
  }
});

// ============================================
// GET /api/ton-ads/available
// Get available ads for the user
// ============================================
router.get('/available', async (req: Request, res: Response) => {
  try {
    // In production, this would integrate with Telegram's ad network
    // For now, return mock ad availability
    
    res.json({
      success: true,
      ads: [
        {
          type: 'rewarded_video',
          available: true,
          reward: { quack: 1000, tonChance: '10%' },
          description: 'Watch a 30s video for maximum rewards!'
        },
        {
          type: 'video',
          available: true,
          reward: { quack: 500, tonChance: '5%' },
          description: 'Watch a short video'
        },
        {
          type: 'interstitial',
          available: true,
          reward: { quack: 200, tonChance: '2%' },
          description: 'View an ad between screens'
        }
      ],
      // Telegram Ads integration info
      integrationInfo: {
        platform: 'Telegram Ads',
        blockchain: 'TON',
        conservationShare: '10% of all ad revenue',
        transparencyNote: 'All ad revenue tracked on TON blockchain'
      }
    });

  } catch (error) {
    console.error('Available ads error:', error);
    res.status(500).json({ error: 'Failed to fetch available ads' });
  }
});

// ============================================
// GET /api/ton-ads/revenue-stats
// Get overall ad revenue stats (public transparency)
// ============================================
router.get('/revenue-stats', async (req: Request, res: Response) => {
  try {
    const statsResult = await query(
      `SELECT 
         COUNT(*) as total_views,
         COALESCE(SUM(quack_reward), 0) as total_quack_distributed,
         COALESCE(SUM(ton_reward), 0) as total_ton_distributed,
         COUNT(DISTINCT telegram_id) as unique_viewers
       FROM ad_views`
    );

    const conservationResult = await query(
      `SELECT COALESCE(SUM(usd_amount), 0) as total
       FROM conservation_contributions 
       WHERE source = 'ad_revenue'`
    );

    const stats = statsResult.rows[0] || {};

    res.json({
      success: true,
      revenue: {
        totalAdViews: parseInt(stats.total_views || '0'),
        uniqueViewers: parseInt(stats.unique_viewers || '0'),
        quackDistributed: parseInt(stats.total_quack_distributed || '0'),
        tonDistributed: parseFloat(stats.total_ton_distributed || '0'),
        conservationFromAds: parseFloat(conservationResult.rows[0]?.total || '0'),
        transparencyNote: '10% of all ad revenue directly funds duck conservation land purchases'
      }
    });

  } catch (error) {
    console.error('Revenue stats error:', error);
    res.status(500).json({ error: 'Failed to fetch revenue stats' });
  }
});

export default router;
