"use strict";
// Payout Routes for Duck Duck Jeep
// Weekly payout distribution from the 30% revenue pool
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const index_js_1 = require("../db/index.js");
const router = (0, express_1.Router)();
// ============================================
// GET /api/payouts/pool
// Get current payout pool status
// ============================================
router.get('/pool', async (req, res) => {
    try {
        const poolResult = await (0, index_js_1.query)('SELECT * FROM payout_pool WHERE id = 1');
        if (poolResult.rows.length === 0) {
            return res.json({
                success: true,
                pool: {
                    balance_stars: 0,
                    total_contributed: 0,
                    total_distributed: 0,
                    last_payout_at: null,
                },
            });
        }
        const pool = poolResult.rows[0];
        // Get next payout date (next Sunday)
        const now = new Date();
        const daysUntilSunday = (7 - now.getDay()) % 7 || 7;
        const nextPayoutDate = new Date(now);
        nextPayoutDate.setDate(now.getDate() + daysUntilSunday);
        nextPayoutDate.setHours(0, 0, 0, 0);
        res.json({
            success: true,
            pool: {
                balance_stars: pool.balance_stars,
                total_contributed: pool.total_contributed,
                total_distributed: pool.total_distributed,
                last_payout_at: pool.last_payout_at,
                next_payout_at: nextPayoutDate.toISOString(),
            },
        });
    }
    catch (error) {
        console.error('Error fetching payout pool:', error);
        res.status(500).json({ error: 'Failed to fetch payout pool' });
    }
});
// ============================================
// GET /api/payouts/eligibility/:telegramId
// Check if a user is eligible for payouts
// ============================================
router.get('/eligibility/:telegramId', async (req, res) => {
    try {
        const { telegramId } = req.params;
        // Get player stats
        const playerResult = await (0, index_js_1.query)(`SELECT 
        p.telegram_id,
        p.total_earned,
        p.total_taps,
        p.ton_wallet_address,
        p.payout_eligible,
        p.total_payouts_received,
        p.last_active,
        p.created_at,
        COALESCE(
          (SELECT COUNT(*) FROM tasks_completed WHERE telegram_id = $1), 0
        ) as tasks_completed,
        COALESCE(
          (SELECT streak_count FROM daily_streaks WHERE telegram_id = $1), 0
        ) as current_streak
      FROM players p
      WHERE p.telegram_id = $1`, [telegramId]);
        if (playerResult.rows.length === 0) {
            return res.status(404).json({ error: 'Player not found' });
        }
        const player = playerResult.rows[0];
        // Eligibility criteria:
        // 1. Account at least 7 days old
        // 2. At least 1000 total taps
        // 3. At least 5 tasks completed
        // 4. Active in the last 7 days
        // 5. Has a TON wallet address (optional for eligibility check)
        const now = Date.now();
        const sevenDaysAgo = now - (7 * 24 * 60 * 60 * 1000);
        const accountAge = now - player.created_at;
        const accountAgeDays = Math.floor(accountAge / (24 * 60 * 60 * 1000));
        const criteria = {
            accountAge: {
                required: 7,
                current: accountAgeDays,
                met: accountAgeDays >= 7,
                label: 'Account age (days)',
            },
            totalTaps: {
                required: 1000,
                current: player.total_taps || 0,
                met: (player.total_taps || 0) >= 1000,
                label: 'Total taps',
            },
            tasksCompleted: {
                required: 5,
                current: parseInt(player.tasks_completed) || 0,
                met: parseInt(player.tasks_completed) >= 5,
                label: 'Tasks completed',
            },
            recentActivity: {
                required: 'Active in last 7 days',
                current: player.last_active > sevenDaysAgo ? 'Active' : 'Inactive',
                met: player.last_active > sevenDaysAgo,
                label: 'Recent activity',
            },
            walletConnected: {
                required: true,
                current: !!player.ton_wallet_address,
                met: !!player.ton_wallet_address,
                label: 'TON wallet connected',
            },
        };
        const isEligible = criteria.accountAge.met &&
            criteria.totalTaps.met &&
            criteria.tasksCompleted.met &&
            criteria.recentActivity.met;
        const canReceivePayout = isEligible && criteria.walletConnected.met;
        res.json({
            success: true,
            eligibility: {
                isEligible,
                canReceivePayout,
                walletAddress: player.ton_wallet_address || null,
                totalPayoutsReceived: player.total_payouts_received || 0,
                criteria,
            },
        });
    }
    catch (error) {
        console.error('Error checking eligibility:', error);
        res.status(500).json({ error: 'Failed to check eligibility' });
    }
});
// ============================================
// POST /api/payouts/wallet
// Set or update TON wallet address for payouts
// ============================================
router.post('/wallet', async (req, res) => {
    try {
        const { telegramId, walletAddress } = req.body;
        if (!telegramId || !walletAddress) {
            return res.status(400).json({ error: 'Missing telegramId or walletAddress' });
        }
        // Basic TON address validation (EQ... or UQ... format)
        const tonAddressRegex = /^(EQ|UQ)[a-zA-Z0-9_-]{46}$/;
        if (!tonAddressRegex.test(walletAddress)) {
            return res.status(400).json({ error: 'Invalid TON wallet address format' });
        }
        await (0, index_js_1.query)('UPDATE players SET ton_wallet_address = $1 WHERE telegram_id = $2', [walletAddress, telegramId]);
        res.json({
            success: true,
            message: 'Wallet address updated successfully',
            walletAddress,
        });
    }
    catch (error) {
        console.error('Error updating wallet:', error);
        res.status(500).json({ error: 'Failed to update wallet address' });
    }
});
// ============================================
// GET /api/payouts/history/:telegramId
// Get payout history for a user
// ============================================
router.get('/history/:telegramId', async (req, res) => {
    try {
        const { telegramId } = req.params;
        const result = await (0, index_js_1.query)(`SELECT * FROM payouts 
       WHERE telegram_id = $1 
       ORDER BY created_at DESC 
       LIMIT 50`, [telegramId]);
        const totalReceived = result.rows.reduce((sum, p) => {
            return p.status === 'completed' ? sum + p.amount_stars : sum;
        }, 0);
        res.json({
            success: true,
            payouts: result.rows,
            totalReceived,
        });
    }
    catch (error) {
        console.error('Error fetching payout history:', error);
        res.status(500).json({ error: 'Failed to fetch payout history' });
    }
});
// ============================================
// GET /api/payouts/leaderboard
// Get weekly leaderboard for payout distribution
// ============================================
router.get('/leaderboard', async (req, res) => {
    try {
        const now = Date.now();
        const oneWeekAgo = now - (7 * 24 * 60 * 60 * 1000);
        // Get top earners from the past week
        const result = await (0, index_js_1.query)(`SELECT 
        p.telegram_id,
        p.username,
        p.total_earned,
        p.total_taps,
        p.ton_wallet_address IS NOT NULL as has_wallet,
        COALESCE(
          (SELECT SUM(amount) FROM transactions 
           WHERE telegram_id = p.telegram_id AND created_at > $1), 0
        ) as weekly_earnings
      FROM players p
      WHERE p.last_active > $1
        AND p.payout_eligible = true
      ORDER BY weekly_earnings DESC
      LIMIT 100`, [oneWeekAgo]);
        res.json({
            success: true,
            leaderboard: result.rows,
            weekStart: new Date(oneWeekAgo).toISOString(),
            weekEnd: new Date(now).toISOString(),
        });
    }
    catch (error) {
        console.error('Error fetching payout leaderboard:', error);
        res.status(500).json({ error: 'Failed to fetch leaderboard' });
    }
});
// ============================================
// POST /api/payouts/distribute (ADMIN ONLY)
// Distribute weekly payouts to eligible players
// ============================================
router.post('/distribute', async (req, res) => {
    try {
        const { adminKey, dryRun = true } = req.body;
        // Simple admin key check (in production, use proper authentication)
        if (adminKey !== process.env.ADMIN_KEY) {
            return res.status(403).json({ error: 'Unauthorized' });
        }
        const now = Date.now();
        const oneWeekAgo = now - (7 * 24 * 60 * 60 * 1000);
        const payoutWeek = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
        // Get payout pool balance
        const poolResult = await (0, index_js_1.query)('SELECT balance_stars FROM payout_pool WHERE id = 1');
        const poolBalance = poolResult.rows[0]?.balance_stars || 0;
        if (poolBalance === 0) {
            return res.json({
                success: false,
                message: 'Payout pool is empty',
                poolBalance: 0,
            });
        }
        // Get eligible players with their weekly activity score
        const eligibleResult = await (0, index_js_1.query)(`SELECT 
        p.telegram_id,
        p.username,
        p.ton_wallet_address,
        p.total_taps,
        COALESCE(
          (SELECT COUNT(*) FROM tasks_completed WHERE telegram_id = p.telegram_id), 0
        ) as tasks_completed,
        COALESCE(
          (SELECT streak_count FROM daily_streaks WHERE telegram_id = p.telegram_id), 0
        ) as streak,
        -- Calculate activity score for this week
        COALESCE(
          (SELECT SUM(amount) FROM transactions 
           WHERE telegram_id = p.telegram_id AND created_at > $1), 0
        ) as weekly_earnings
      FROM players p
      WHERE p.last_active > $1
        AND p.payout_eligible = true
        AND p.ton_wallet_address IS NOT NULL
        AND (p.created_at < $1 OR p.total_taps >= 1000)
        AND (SELECT COUNT(*) FROM tasks_completed WHERE telegram_id = p.telegram_id) >= 5`, [oneWeekAgo]);
        const eligiblePlayers = eligibleResult.rows;
        if (eligiblePlayers.length === 0) {
            return res.json({
                success: false,
                message: 'No eligible players for payout',
                poolBalance,
            });
        }
        // Calculate total activity score
        const totalActivityScore = eligiblePlayers.reduce((sum, p) => {
            // Score = weekly_earnings + (streak * 100) + (tasks * 50)
            const score = parseInt(p.weekly_earnings) +
                (parseInt(p.streak) * 100) +
                (parseInt(p.tasks_completed) * 50);
            return sum + score;
        }, 0);
        // Calculate individual payouts based on share of activity
        const payoutPlan = eligiblePlayers.map(player => {
            const playerScore = parseInt(player.weekly_earnings) +
                (parseInt(player.streak) * 100) +
                (parseInt(player.tasks_completed) * 50);
            const sharePercentage = totalActivityScore > 0
                ? playerScore / totalActivityScore
                : 1 / eligiblePlayers.length;
            const payoutAmount = Math.floor(poolBalance * sharePercentage);
            return {
                telegramId: player.telegram_id,
                username: player.username,
                walletAddress: player.ton_wallet_address,
                activityScore: playerScore,
                sharePercentage: (sharePercentage * 100).toFixed(2),
                payoutAmount,
            };
        }).filter(p => p.payoutAmount > 0); // Only include non-zero payouts
        if (dryRun) {
            return res.json({
                success: true,
                dryRun: true,
                message: 'Dry run completed - no payouts processed',
                poolBalance,
                eligiblePlayers: eligiblePlayers.length,
                totalActivityScore,
                payoutPlan,
                totalToPayout: payoutPlan.reduce((sum, p) => sum + p.payoutAmount, 0),
            });
        }
        // Actually process payouts
        const processedPayouts = [];
        let totalDistributed = 0;
        for (const payout of payoutPlan) {
            // Record the payout
            await (0, index_js_1.query)(`INSERT INTO payouts 
         (telegram_id, amount_stars, ton_wallet_address, status, payout_week, eligibility_reason, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`, [
                payout.telegramId,
                payout.payoutAmount,
                payout.walletAddress,
                'pending', // Will be 'completed' after TON transfer
                payoutWeek,
                `Activity score: ${payout.activityScore}`,
                now,
            ]);
            // Update player's total payouts received
            await (0, index_js_1.query)(`UPDATE players SET total_payouts_received = total_payouts_received + $1 WHERE telegram_id = $2`, [payout.payoutAmount, payout.telegramId]);
            totalDistributed += payout.payoutAmount;
            processedPayouts.push(payout);
        }
        // Update payout pool
        await (0, index_js_1.query)(`UPDATE payout_pool 
       SET balance_stars = balance_stars - $1,
           total_distributed = total_distributed + $1,
           last_payout_at = $2
       WHERE id = 1`, [totalDistributed, now]);
        console.log(`💸 Weekly Payout: Distributed ${totalDistributed}⭐ to ${processedPayouts.length} players`);
        res.json({
            success: true,
            message: 'Weekly payouts processed successfully',
            poolBalance: poolBalance - totalDistributed,
            totalDistributed,
            payoutsProcessed: processedPayouts.length,
            payouts: processedPayouts,
        });
    }
    catch (error) {
        console.error('Error distributing payouts:', error);
        res.status(500).json({ error: 'Failed to distribute payouts' });
    }
});
// ============================================
// GET /api/payouts/stats
// Get overall payout statistics
// ============================================
router.get('/stats', async (req, res) => {
    try {
        // Pool stats
        const poolResult = await (0, index_js_1.query)('SELECT * FROM payout_pool WHERE id = 1');
        const pool = poolResult.rows[0] || { balance_stars: 0, total_contributed: 0, total_distributed: 0 };
        // Total unique recipients
        const recipientsResult = await (0, index_js_1.query)(`SELECT COUNT(DISTINCT telegram_id) as count FROM payouts WHERE status = 'completed'`);
        // Pending payouts
        const pendingResult = await (0, index_js_1.query)(`SELECT COUNT(*) as count, COALESCE(SUM(amount_stars), 0) as total FROM payouts WHERE status = 'pending'`);
        // Eligible players count
        const eligibleResult = await (0, index_js_1.query)(`SELECT COUNT(*) as count FROM players 
       WHERE payout_eligible = true 
         AND ton_wallet_address IS NOT NULL
         AND total_taps >= 1000`);
        res.json({
            success: true,
            stats: {
                pool: {
                    currentBalance: pool.balance_stars,
                    totalContributed: pool.total_contributed,
                    totalDistributed: pool.total_distributed,
                    lastPayoutAt: pool.last_payout_at,
                },
                uniqueRecipients: parseInt(recipientsResult.rows[0]?.count) || 0,
                pendingPayouts: {
                    count: parseInt(pendingResult.rows[0]?.count) || 0,
                    total: parseInt(pendingResult.rows[0]?.total) || 0,
                },
                eligiblePlayers: parseInt(eligibleResult.rows[0]?.count) || 0,
            },
        });
    }
    catch (error) {
        console.error('Error fetching payout stats:', error);
        res.status(500).json({ error: 'Failed to fetch payout stats' });
    }
});
exports.default = router;
//# sourceMappingURL=payouts.js.map