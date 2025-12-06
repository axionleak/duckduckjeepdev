// Duck Duck Jeep - Backend Server Entry Point

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import playerRoutes from './routes/players.js';
import gameRoutes from './routes/game.js';
import leaderboardRoutes from './routes/leaderboard.js';
import referralRoutes from './routes/referrals.js';
import taskRoutes from './routes/tasks.js';
import airdropRoutes from './routes/airdrop.js';
import squadRoutes from './routes/squads.js';
import paymentRoutes from './routes/payments.js';
import transactionRoutes from './routes/transactions.js';
import dailyStreakRoutes from './routes/dailyStreak.js';
import racingRoutes from './routes/racing.js';
import adminRoutes from './routes/admin.js';
import boostRoutes from './routes/boosts.js';
import notificationRoutes from './routes/notifications.js';
import luckyWheelRoutes from './routes/luckyWheel.js';
import achievementsRoutes from './routes/achievements.js';
import mysteryBoxRoutes from './routes/mysteryBox.js';
import shareCardsRoutes from './routes/shareCards.js';
import tonRacingRoutes from './routes/tonRacing.js';
import tonAdsRoutes from './routes/tonAds.js';
import { bot, botWebhook, startPolling } from './bot/index.js';
import { initDatabase } from './db/index.js';
import jackpotWallet from './services/jackpotWallet.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Initialize database
initDatabase().catch(err => {
  console.error('Failed to initialize database:', err);
});

// Middleware
app.use(helmet());

// CORS configuration - support multiple origins
const allowedOrigins = [
  'http://localhost:5173',
  'https://duckduckjeep.pages.dev',
  'https://master.duckduckjeep.pages.dev',
  'https://www.duckduckjeep.com',
  'https://duckduckjeep.com',
  process.env.CORS_ORIGIN,
].filter(Boolean) as string[];

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, etc)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    // Also allow any *.duckduckjeep.pages.dev subdomain
    if (origin.endsWith('.duckduckjeep.pages.dev')) {
      return callback(null, true);
    }
    console.log('CORS blocked origin:', origin);
    return callback(null, false);
  },
  credentials: true,
}));
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/players', playerRoutes);
app.use('/api/game', gameRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/referrals', referralRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/airdrop', airdropRoutes);
app.use('/api/squads', squadRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/daily-streak', dailyStreakRoutes);
app.use('/api/racing', racingRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/boosts', boostRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/lucky-wheel', luckyWheelRoutes);
app.use('/api/achievements', achievementsRoutes);
app.use('/api/mystery-box', mysteryBoxRoutes);
app.use('/api/share', shareCardsRoutes);
app.use('/api/ton-racing', tonRacingRoutes);
app.use('/api/ton-ads', tonAdsRoutes);

// Telegram Bot Webhook (for production)
if (botWebhook) {
  app.use('/bot/webhook', botWebhook);
  console.log('🤖 Bot webhook endpoint: /bot/webhook');
}

// Error handling
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// Start server
app.listen(PORT, async () => {
  console.log(`🦆 Duck Duck Jeep API running on port ${PORT}`);
  console.log(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
  
  // Start bot polling in development (use webhook in production)
  if (process.env.NODE_ENV !== 'production' && bot) {
    startPolling().catch(console.error);
  }

  // 🔒 Start background payout processor (retries failed payouts)
  try {
    await jackpotWallet.initialize();
    jackpotWallet.startBackgroundProcessor();
  } catch (e) {
    console.error('Failed to start jackpot wallet processor:', e);
  }
});

export default app;
