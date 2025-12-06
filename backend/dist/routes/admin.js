"use strict";
// Duck Duck Jeep - Admin Dashboard Routes
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const index_js_1 = require("../db/index.js");
const jackpotWallet_js_1 = __importDefault(require("../services/jackpotWallet.js"));
const router = (0, express_1.Router)();
// Admin authentication middleware
const ADMIN_TELEGRAM_IDS = ['8491334918', '7306041271']; // Add admin IDs here
const adminAuth = (req, res, next) => {
    const adminId = req.headers['x-admin-id'];
    if (!adminId || !ADMIN_TELEGRAM_IDS.includes(adminId)) {
        return res.status(403).json({ error: 'Unauthorized' });
    }
    next();
};
// GET /api/admin/stats - Get overall stats
router.get('/stats', adminAuth, async (req, res) => {
    try {
        // Total players
        const playersResult = await (0, index_js_1.query)('SELECT COUNT(*) as count FROM players');
        const totalPlayers = parseInt(playersResult.rows[0].count);
        // Active today
        const today = Date.now() - 86400000;
        const activeResult = await (0, index_js_1.query)('SELECT COUNT(*) as count FROM players WHERE last_active > $1', [today]);
        const activeToday = parseInt(activeResult.rows[0].count);
        // Active this week
        const weekAgo = Date.now() - 604800000;
        const weeklyResult = await (0, index_js_1.query)('SELECT COUNT(*) as count FROM players WHERE last_active > $1', [weekAgo]);
        const activeWeek = parseInt(weeklyResult.rows[0].count);
        // Total QUACK in circulation
        const quackResult = await (0, index_js_1.query)('SELECT SUM(quack_balance) as total FROM players');
        const totalQuack = parseInt(quackResult.rows[0].total) || 0;
        // Total earned
        const earnedResult = await (0, index_js_1.query)('SELECT SUM(total_earned) as total FROM players');
        const totalEarned = parseInt(earnedResult.rows[0].total) || 0;
        // Stars revenue
        const starsResult = await (0, index_js_1.query)('SELECT SUM(stars_spent) as total FROM purchases');
        const totalStars = parseInt(starsResult.rows[0].total) || 0;
        // Purchase count
        const purchasesResult = await (0, index_js_1.query)('SELECT COUNT(*) as count FROM purchases');
        const purchaseCount = parseInt(purchasesResult.rows[0].count);
        // Premium users
        const premiumResult = await (0, index_js_1.query)('SELECT COUNT(*) as count FROM players WHERE premium_active = true');
        const premiumUsers = parseInt(premiumResult.rows[0].count);
        // Squads
        const squadsResult = await (0, index_js_1.query)('SELECT COUNT(*) as count FROM squads');
        const totalSquads = parseInt(squadsResult.rows[0].count);
        // Tasks completed
        const tasksResult = await (0, index_js_1.query)('SELECT COUNT(*) as count FROM tasks_completed');
        const tasksCompleted = parseInt(tasksResult.rows[0].count);
        res.json({
            success: true,
            stats: {
                players: {
                    total: totalPlayers,
                    activeToday,
                    activeWeek,
                    premium: premiumUsers
                },
                economy: {
                    totalQuack,
                    totalEarned,
                    totalStars,
                    purchaseCount,
                    averageBalance: totalPlayers > 0 ? Math.floor(totalQuack / totalPlayers) : 0
                },
                engagement: {
                    squads: totalSquads,
                    tasksCompleted
                }
            }
        });
    }
    catch (error) {
        console.error('Admin stats error:', error);
        res.status(500).json({ error: 'Failed to get stats' });
    }
});
// GET /api/admin/players - Get player list
router.get('/players', adminAuth, async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 50;
        const offset = parseInt(req.query.offset) || 0;
        const sort = req.query.sort || 'last_active';
        const order = req.query.order === 'asc' ? 'ASC' : 'DESC';
        const allowedSorts = ['last_active', 'quack_balance', 'total_earned', 'created_at'];
        const sortColumn = allowedSorts.includes(sort) ? sort : 'last_active';
        const result = await (0, index_js_1.query)(`
      SELECT 
        telegram_id, username, quack_balance, total_earned, 
        energy, premium_active, referral_count, created_at, last_active
      FROM players 
      ORDER BY ${sortColumn} ${order}
      LIMIT $1 OFFSET $2
    `, [limit, offset]);
        const countResult = await (0, index_js_1.query)('SELECT COUNT(*) as count FROM players');
        const total = parseInt(countResult.rows[0].count);
        res.json({
            success: true,
            players: result.rows.map(p => ({
                telegramId: p.telegram_id,
                username: p.username,
                quackBalance: parseInt(p.quack_balance),
                totalEarned: parseInt(p.total_earned),
                energy: p.energy,
                isPremium: p.premium_active,
                referrals: p.referral_count,
                createdAt: parseInt(p.created_at),
                lastActive: parseInt(p.last_active)
            })),
            total,
            limit,
            offset
        });
    }
    catch (error) {
        console.error('Admin players error:', error);
        res.status(500).json({ error: 'Failed to get players' });
    }
});
// GET /api/admin/purchases - Get purchase history
router.get('/purchases', adminAuth, async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 50;
        const offset = parseInt(req.query.offset) || 0;
        const result = await (0, index_js_1.query)(`
      SELECT p.*, pl.username 
      FROM purchases p
      LEFT JOIN players pl ON p.telegram_id = pl.telegram_id
      ORDER BY p.created_at DESC
      LIMIT $1 OFFSET $2
    `, [limit, offset]);
        const countResult = await (0, index_js_1.query)('SELECT COUNT(*) as count FROM purchases');
        const total = parseInt(countResult.rows[0].count);
        const totalStarsResult = await (0, index_js_1.query)('SELECT SUM(stars_spent) as total FROM purchases');
        const totalStars = parseInt(totalStarsResult.rows[0].total) || 0;
        res.json({
            success: true,
            purchases: result.rows.map(p => ({
                id: p.id,
                telegramId: p.telegram_id,
                username: p.username,
                itemId: p.item_id,
                starsSpent: p.stars_spent,
                paymentId: p.telegram_payment_id,
                createdAt: parseInt(p.created_at)
            })),
            total,
            totalStars,
            limit,
            offset
        });
    }
    catch (error) {
        console.error('Admin purchases error:', error);
        res.status(500).json({ error: 'Failed to get purchases' });
    }
});
// POST /api/admin/player/:telegramId/adjust - Adjust player balance
router.post('/player/:telegramId/adjust', adminAuth, async (req, res) => {
    try {
        const { telegramId } = req.params;
        const { amount, reason } = req.body;
        if (typeof amount !== 'number') {
            return res.status(400).json({ error: 'Amount must be a number' });
        }
        const result = await (0, index_js_1.query)(`
      UPDATE players 
      SET quack_balance = quack_balance + $1
      WHERE telegram_id = $2
      RETURNING quack_balance
    `, [amount, telegramId]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Player not found' });
        }
        console.log(`Admin adjusted ${telegramId} balance by ${amount}. Reason: ${reason || 'none'}`);
        res.json({
            success: true,
            newBalance: parseInt(result.rows[0].quack_balance)
        });
    }
    catch (error) {
        console.error('Admin adjust error:', error);
        res.status(500).json({ error: 'Failed to adjust balance' });
    }
});
// POST /api/admin/broadcast - Send notification to all users (via bot)
router.post('/broadcast', adminAuth, async (req, res) => {
    try {
        const { message } = req.body;
        if (!message) {
            return res.status(400).json({ error: 'Message required' });
        }
        // Get all player telegram IDs
        const result = await (0, index_js_1.query)('SELECT telegram_id FROM players LIMIT 1000');
        // In production, you'd queue these and send via bot
        // For now, just return the count
        res.json({
            success: true,
            message: 'Broadcast queued',
            recipients: result.rows.length
        });
    }
    catch (error) {
        console.error('Admin broadcast error:', error);
        res.status(500).json({ error: 'Failed to broadcast' });
    }
});
// GET /api/admin/daily-stats - Get daily stats for charts
router.get('/daily-stats', adminAuth, async (req, res) => {
    try {
        const days = parseInt(req.query.days) || 7;
        const stats = [];
        for (let i = 0; i < days; i++) {
            const dayStart = Date.now() - (i + 1) * 86400000;
            const dayEnd = Date.now() - i * 86400000;
            // New players that day
            const newPlayersResult = await (0, index_js_1.query)('SELECT COUNT(*) as count FROM players WHERE created_at >= $1 AND created_at < $2', [dayStart, dayEnd]);
            // Active players that day
            const activeResult = await (0, index_js_1.query)('SELECT COUNT(*) as count FROM players WHERE last_active >= $1 AND last_active < $2', [dayStart, dayEnd]);
            // Purchases that day
            const purchasesResult = await (0, index_js_1.query)('SELECT COUNT(*) as count, COALESCE(SUM(stars_spent), 0) as stars FROM purchases WHERE created_at >= $1 AND created_at < $2', [dayStart, dayEnd]);
            stats.unshift({
                date: new Date(dayEnd).toISOString().split('T')[0],
                newPlayers: parseInt(newPlayersResult.rows[0].count),
                activePlayers: parseInt(activeResult.rows[0].count),
                purchases: parseInt(purchasesResult.rows[0].count),
                starsRevenue: parseInt(purchasesResult.rows[0].stars)
            });
        }
        res.json({ success: true, stats });
    }
    catch (error) {
        console.error('Admin daily stats error:', error);
        res.status(500).json({ error: 'Failed to get daily stats' });
    }
});
// ============================================
// PAYOUT MANAGEMENT - Admin review required for failed payouts
// ============================================
// GET /api/admin/payouts/failed - Get all failed/pending payouts for review
router.get('/payouts/failed', adminAuth, async (req, res) => {
    try {
        const payouts = await jackpotWallet_js_1.default.getFailedPayoutsForReview();
        // Get jackpot wallet balance
        const jackpotBalance = await jackpotWallet_js_1.default.getBalance();
        res.json({
            success: true,
            jackpotBalance,
            payouts: payouts.map(p => ({
                id: p.id,
                raceId: p.race_id,
                telegramId: p.telegram_id,
                username: p.username,
                payoutType: p.payout_type,
                amountTon: parseFloat(p.amount_ton),
                status: p.status,
                txHash: p.tx_hash,
                winnerWallet: p.winner_wallet,
                createdAt: new Date(parseInt(p.created_at)).toISOString(),
            })),
            message: 'Review payouts and approve for retry if needed'
        });
    }
    catch (error) {
        console.error('Error fetching failed payouts:', error);
        res.status(500).json({ error: 'Failed to fetch payouts' });
    }
});
// POST /api/admin/payouts/:id/approve - Approve a failed payout for retry
router.post('/payouts/:id/approve', adminAuth, async (req, res) => {
    try {
        const payoutId = parseInt(req.params.id);
        const adminId = req.headers['x-admin-id'];
        if (!payoutId || isNaN(payoutId)) {
            return res.status(400).json({ error: 'Invalid payout ID' });
        }
        const success = await jackpotWallet_js_1.default.approvePayoutForRetry(payoutId, adminId);
        if (success) {
            res.json({
                success: true,
                message: `Payout #${payoutId} approved for retry. Will be processed in next cycle.`
            });
        }
        else {
            res.status(400).json({ error: 'Failed to approve payout' });
        }
    }
    catch (error) {
        console.error('Error approving payout:', error);
        res.status(500).json({ error: 'Failed to approve payout' });
    }
});
// POST /api/admin/payouts/:id/cancel - Cancel a failed payout (mark as resolved)
router.post('/payouts/:id/cancel', adminAuth, async (req, res) => {
    try {
        const payoutId = parseInt(req.params.id);
        const adminId = req.headers['x-admin-id'];
        const { reason } = req.body;
        if (!payoutId || isNaN(payoutId)) {
            return res.status(400).json({ error: 'Invalid payout ID' });
        }
        await (0, index_js_1.query)(`UPDATE ton_race_payouts SET status = 'cancelled' WHERE id = $1`, [payoutId]);
        console.log(`⚠️ Admin ${adminId} cancelled payout #${payoutId}: ${reason || 'No reason provided'}`);
        res.json({
            success: true,
            message: `Payout #${payoutId} cancelled.`
        });
    }
    catch (error) {
        console.error('Error cancelling payout:', error);
        res.status(500).json({ error: 'Failed to cancel payout' });
    }
});
// GET /api/admin/payouts/all - Get all payouts with filters
router.get('/payouts/all', adminAuth, async (req, res) => {
    try {
        const { status, limit = 50 } = req.query;
        let queryStr = `
      SELECT p.*, pl.ton_wallet_address as winner_wallet, pl.username
      FROM ton_race_payouts p
      LEFT JOIN players pl ON p.telegram_id = pl.telegram_id
    `;
        const params = [];
        if (status) {
            queryStr += ` WHERE p.status = $1`;
            params.push(status);
        }
        queryStr += ` ORDER BY p.created_at DESC LIMIT ${parseInt(limit)}`;
        const result = await (0, index_js_1.query)(queryStr, params);
        res.json({
            success: true,
            payouts: result.rows.map(p => ({
                id: p.id,
                raceId: p.race_id,
                telegramId: p.telegram_id,
                username: p.username,
                payoutType: p.payout_type,
                amountTon: parseFloat(p.amount_ton),
                status: p.status,
                txHash: p.tx_hash,
                winnerWallet: p.winner_wallet,
                createdAt: new Date(parseInt(p.created_at)).toISOString(),
                completedAt: p.completed_at ? new Date(parseInt(p.completed_at)).toISOString() : null,
            }))
        });
    }
    catch (error) {
        console.error('Error fetching all payouts:', error);
        res.status(500).json({ error: 'Failed to fetch payouts' });
    }
});
exports.default = router;
//# sourceMappingURL=admin.js.map