"use strict";
// Duck Duck Jeep - Backend Server Entry Point
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const dotenv_1 = __importDefault(require("dotenv"));
const players_js_1 = __importDefault(require("./routes/players.js"));
const game_js_1 = __importDefault(require("./routes/game.js"));
const leaderboard_js_1 = __importDefault(require("./routes/leaderboard.js"));
const referrals_js_1 = __importDefault(require("./routes/referrals.js"));
const tasks_js_1 = __importDefault(require("./routes/tasks.js"));
const airdrop_js_1 = __importDefault(require("./routes/airdrop.js"));
const squads_js_1 = __importDefault(require("./routes/squads.js"));
const payments_js_1 = __importDefault(require("./routes/payments.js"));
const transactions_js_1 = __importDefault(require("./routes/transactions.js"));
const dailyStreak_js_1 = __importDefault(require("./routes/dailyStreak.js"));
const racing_js_1 = __importDefault(require("./routes/racing.js"));
const admin_js_1 = __importDefault(require("./routes/admin.js"));
const boosts_js_1 = __importDefault(require("./routes/boosts.js"));
const notifications_js_1 = __importDefault(require("./routes/notifications.js"));
const luckyWheel_js_1 = __importDefault(require("./routes/luckyWheel.js"));
const achievements_js_1 = __importDefault(require("./routes/achievements.js"));
const mysteryBox_js_1 = __importDefault(require("./routes/mysteryBox.js"));
const shareCards_js_1 = __importDefault(require("./routes/shareCards.js"));
const tonRacing_js_1 = __importDefault(require("./routes/tonRacing.js"));
const tonAds_js_1 = __importDefault(require("./routes/tonAds.js"));
const index_js_1 = require("./bot/index.js");
const index_js_2 = require("./db/index.js");
const jackpotWallet_js_1 = __importDefault(require("./services/jackpotWallet.js"));
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 3001;
// Initialize database
(0, index_js_2.initDatabase)().catch(err => {
    console.error('Failed to initialize database:', err);
});
// Middleware
app.use((0, helmet_1.default)());
// CORS configuration - support multiple origins
const allowedOrigins = [
    'http://localhost:5173',
    'https://duckduckjeep.pages.dev',
    'https://master.duckduckjeep.pages.dev',
    'https://www.duckduckjeep.com',
    'https://duckduckjeep.com',
    process.env.CORS_ORIGIN,
].filter(Boolean);
app.use((0, cors_1.default)({
    origin: (origin, callback) => {
        // Allow requests with no origin (mobile apps, curl, etc)
        if (!origin)
            return callback(null, true);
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
app.use(express_1.default.json());
// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});
// API Routes
app.use('/api/players', players_js_1.default);
app.use('/api/game', game_js_1.default);
app.use('/api/leaderboard', leaderboard_js_1.default);
app.use('/api/referrals', referrals_js_1.default);
app.use('/api/tasks', tasks_js_1.default);
app.use('/api/airdrop', airdrop_js_1.default);
app.use('/api/squads', squads_js_1.default);
app.use('/api/payments', payments_js_1.default);
app.use('/api/transactions', transactions_js_1.default);
app.use('/api/daily-streak', dailyStreak_js_1.default);
app.use('/api/racing', racing_js_1.default);
app.use('/api/admin', admin_js_1.default);
app.use('/api/boosts', boosts_js_1.default);
app.use('/api/notifications', notifications_js_1.default);
app.use('/api/lucky-wheel', luckyWheel_js_1.default);
app.use('/api/achievements', achievements_js_1.default);
app.use('/api/mystery-box', mysteryBox_js_1.default);
app.use('/api/share', shareCards_js_1.default);
app.use('/api/ton-racing', tonRacing_js_1.default);
app.use('/api/ton-ads', tonAds_js_1.default);
// Telegram Bot Webhook (for production)
if (index_js_1.botWebhook) {
    app.use('/bot/webhook', index_js_1.botWebhook);
    console.log('🤖 Bot webhook endpoint: /bot/webhook');
}
// Error handling
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Something went wrong!' });
});
// Start server
app.listen(PORT, async () => {
    console.log(`🦆 Duck Duck Jeep API running on port ${PORT}`);
    console.log(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
    // Start bot polling in development (use webhook in production)
    if (process.env.NODE_ENV !== 'production' && index_js_1.bot) {
        (0, index_js_1.startPolling)().catch(console.error);
    }
    // 🔒 Start background payout processor (retries failed payouts)
    try {
        await jackpotWallet_js_1.default.initialize();
        jackpotWallet_js_1.default.startBackgroundProcessor();
    }
    catch (e) {
        console.error('Failed to start jackpot wallet processor:', e);
    }
});
exports.default = app;
//# sourceMappingURL=index.js.map