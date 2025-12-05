"use strict";
// Payout Routes for Duck Duck Jeep
// Weekly payout distribution from the 30% revenue pool
// Payouts scheduled for Monday at 12:01 AM UTC
// NOW WITH INSTANT TON PAYOUTS!
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const index_js_1 = require("../db/index.js");
const tonWallet_js_1 = __importStar(require("../services/tonWallet.js"));
const router = (0, express_1.Router)();
// Bot owner Telegram ID - only this user can approve payouts
const BOT_OWNER_TELEGRAM_ID = process.env.BOT_OWNER_ID || '7306041271';
// Helper to verify bot owner
const verifyBotOwner = (telegramId) => {
    return telegramId === BOT_OWNER_TELEGRAM_ID;
};
// Helper to get next Monday at 12:01 AM UTC
const getNextPayoutDate = () => {
    const now = new Date();
    const daysUntilMonday = (8 - now.getUTCDay()) % 7 || 7; // Monday = 1
    const nextMonday = new Date(now);
    nextMonday.setUTCDate(now.getUTCDate() + daysUntilMonday);
    nextMonday.setUTCHours(0, 1, 0, 0); // 12:01 AM UTC
    return nextMonday;
};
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
        const nextPayoutDate = getNextPayoutDate();
        res.json({
            success: true,
            pool: {
                balance_stars: pool.balance_stars,
                total_contributed: pool.total_contributed,
                total_distributed: pool.total_distributed,
                last_payout_at: pool.last_payout_at,
                next_payout_at: nextPayoutDate.toISOString(),
                payout_schedule: 'Distributed every Monday',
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
// GET /api/payouts/pending
// Get pending payout batch awaiting bot owner approval
// ============================================
router.get('/pending', async (req, res) => {
    try {
        const telegramId = req.query.telegramId;
        // Only bot owner can view pending batches
        if (!verifyBotOwner(telegramId)) {
            return res.status(403).json({
                error: 'Unauthorized. Only the bot owner can view pending payouts.',
                requiredId: BOT_OWNER_TELEGRAM_ID,
            });
        }
        // Check if there's a pending batch
        const batchResult = await (0, index_js_1.query)(`SELECT * FROM payout_batches WHERE status = 'pending' ORDER BY created_at DESC LIMIT 1`);
        if (batchResult.rows.length === 0) {
            return res.json({
                success: true,
                hasPendingBatch: false,
                message: 'No pending payout batch. Use /preview to generate one.',
                nextPayoutDate: getNextPayoutDate().toISOString(),
            });
        }
        const batch = batchResult.rows[0];
        // Get payouts in this batch
        const payoutsResult = await (0, index_js_1.query)(`SELECT * FROM payouts WHERE batch_id = $1 ORDER BY amount_stars DESC`, [batch.id]);
        res.json({
            success: true,
            hasPendingBatch: true,
            batch: {
                id: batch.id,
                poolBalance: batch.pool_balance,
                totalToPayout: batch.total_amount,
                recipientCount: batch.recipient_count,
                createdAt: batch.created_at,
                expiresAt: batch.expires_at,
                payoutWeek: batch.payout_week,
            },
            payouts: payoutsResult.rows.map(p => ({
                telegramId: p.telegram_id,
                amount: p.amount_stars,
                walletAddress: p.ton_wallet_address,
                reason: p.eligibility_reason,
            })),
        });
    }
    catch (error) {
        console.error('Error fetching pending batch:', error);
        res.status(500).json({ error: 'Failed to fetch pending batch' });
    }
});
// ============================================
// POST /api/payouts/preview (BOT OWNER ONLY)
// Generate a payout preview batch for approval
// This creates a pending batch that must be approved
// ============================================
router.post('/preview', async (req, res) => {
    try {
        const { telegramId } = req.body;
        // Only bot owner can generate preview
        if (!verifyBotOwner(telegramId)) {
            return res.status(403).json({
                error: 'Unauthorized. Only the bot owner can generate payout previews.',
            });
        }
        const now = Date.now();
        const oneWeekAgo = now - (7 * 24 * 60 * 60 * 1000);
        const payoutWeek = new Date().toISOString().split('T')[0];
        // Check if there's already a pending batch
        const existingBatch = await (0, index_js_1.query)(`SELECT id FROM payout_batches WHERE status = 'pending'`);
        if (existingBatch.rows.length > 0) {
            return res.status(400).json({
                error: 'A pending batch already exists. Approve or reject it first.',
                batchId: existingBatch.rows[0].id,
            });
        }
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
        // Get eligible players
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
        // Calculate activity scores and payouts
        const totalActivityScore = eligiblePlayers.reduce((sum, p) => {
            const score = parseInt(p.weekly_earnings) + (parseInt(p.streak) * 100) + (parseInt(p.tasks_completed) * 50);
            return sum + score;
        }, 0);
        const payoutPlan = eligiblePlayers.map(player => {
            const playerScore = parseInt(player.weekly_earnings) + (parseInt(player.streak) * 100) + (parseInt(player.tasks_completed) * 50);
            const sharePercentage = totalActivityScore > 0 ? playerScore / totalActivityScore : 1 / eligiblePlayers.length;
            const payoutAmount = Math.floor(poolBalance * sharePercentage);
            return {
                telegramId: player.telegram_id,
                username: player.username,
                walletAddress: player.ton_wallet_address,
                activityScore: playerScore,
                sharePercentage: (sharePercentage * 100).toFixed(2),
                payoutAmount,
            };
        }).filter(p => p.payoutAmount > 0);
        const totalToPayout = payoutPlan.reduce((sum, p) => sum + p.payoutAmount, 0);
        // Create the batch (expires in 24 hours if not approved)
        const expiresAt = now + (24 * 60 * 60 * 1000);
        const batchResult = await (0, index_js_1.query)(`INSERT INTO payout_batches 
       (pool_balance, total_amount, recipient_count, status, payout_week, created_at, expires_at)
       VALUES ($1, $2, $3, 'pending', $4, $5, $6) RETURNING id`, [poolBalance, totalToPayout, payoutPlan.length, payoutWeek, now, expiresAt]);
        const batchId = batchResult.rows[0].id;
        // Create pending payout records linked to this batch
        for (const payout of payoutPlan) {
            await (0, index_js_1.query)(`INSERT INTO payouts 
         (telegram_id, amount_stars, ton_wallet_address, status, payout_week, eligibility_reason, created_at, batch_id)
         VALUES ($1, $2, $3, 'awaiting_approval', $4, $5, $6, $7)`, [
                payout.telegramId,
                payout.payoutAmount,
                payout.walletAddress,
                payoutWeek,
                `Score: ${payout.activityScore} (${payout.sharePercentage}%)`,
                now,
                batchId,
            ]);
        }
        console.log(`📋 Payout Preview: Batch #${batchId} created with ${payoutPlan.length} recipients for ${totalToPayout}⭐`);
        res.json({
            success: true,
            message: 'Payout batch created and awaiting your approval',
            batch: {
                id: batchId,
                poolBalance,
                totalToPayout,
                recipientCount: payoutPlan.length,
                expiresAt: new Date(expiresAt).toISOString(),
                payoutWeek,
                scheduledPayoutDate: getNextPayoutDate().toISOString(),
            },
            payoutPlan,
            instructions: {
                approve: 'POST /api/payouts/approve with { telegramId, batchId }',
                reject: 'POST /api/payouts/reject with { telegramId, batchId, reason }',
            },
        });
    }
    catch (error) {
        console.error('Error creating payout preview:', error);
        res.status(500).json({ error: 'Failed to create payout preview' });
    }
});
// ============================================
// POST /api/payouts/approve (BOT OWNER ONLY)
// Approve and execute a pending payout batch
// ============================================
router.post('/approve', async (req, res) => {
    try {
        const { telegramId, batchId } = req.body;
        // Only bot owner can approve payouts
        if (!verifyBotOwner(telegramId)) {
            return res.status(403).json({
                error: 'Unauthorized. Only the bot owner can approve payouts.',
            });
        }
        if (!batchId) {
            return res.status(400).json({ error: 'batchId is required' });
        }
        const now = Date.now();
        // Get the batch
        const batchResult = await (0, index_js_1.query)(`SELECT * FROM payout_batches WHERE id = $1 AND status = 'pending'`, [batchId]);
        if (batchResult.rows.length === 0) {
            return res.status(404).json({ error: 'Pending batch not found' });
        }
        const batch = batchResult.rows[0];
        // Check if expired
        if (batch.expires_at < now) {
            await (0, index_js_1.query)(`UPDATE payout_batches SET status = 'expired' WHERE id = $1`, [batchId]);
            await (0, index_js_1.query)(`UPDATE payouts SET status = 'expired' WHERE batch_id = $1`, [batchId]);
            return res.status(400).json({ error: 'Batch has expired. Generate a new preview.' });
        }
        // Get payouts in this batch
        const payoutsResult = await (0, index_js_1.query)(`SELECT * FROM payouts WHERE batch_id = $1 AND status = 'awaiting_approval'`, [batchId]);
        if (payoutsResult.rows.length === 0) {
            return res.status(400).json({ error: 'No payouts found in batch' });
        }
        // Check if instant payouts are enabled
        const instantPayoutsEnabled = (0, tonWallet_js_1.isInstantPayoutEnabled)();
        console.log(`💰 Processing batch #${batchId} with ${payoutsResult.rows.length} payouts (Instant: ${instantPayoutsEnabled})`);
        // Process each payout with INSTANT TON TRANSFER
        let totalDistributed = 0;
        let successfulTransfers = 0;
        let failedTransfers = 0;
        const processedPayouts = [];
        for (const payout of payoutsResult.rows) {
            let transferResult = { success: false, txHash: null, tonAmount: null, error: null };
            // Attempt instant TON transfer if enabled
            if (instantPayoutsEnabled && payout.ton_wallet_address) {
                try {
                    const result = await tonWallet_js_1.default.sendLotteryWinnings(payout.ton_wallet_address, payout.amount_stars, batchId // Use batch ID as reference
                    );
                    if (result.success) {
                        transferResult = {
                            success: true,
                            txHash: result.txHash || null,
                            tonAmount: result.amount || null,
                            error: null
                        };
                        successfulTransfers++;
                        console.log(`  ✅ Sent ${result.amount} TON to ${payout.telegram_id}`);
                    }
                    else {
                        transferResult.error = result.error || 'Transfer failed';
                        failedTransfers++;
                        console.log(`  ❌ Failed for ${payout.telegram_id}: ${result.error}`);
                    }
                }
                catch (e) {
                    transferResult.error = e.message;
                    failedTransfers++;
                    console.log(`  ❌ Exception for ${payout.telegram_id}: ${e.message}`);
                }
            }
            else if (!payout.ton_wallet_address) {
                transferResult.error = 'No wallet address';
                failedTransfers++;
            }
            // Update payout status based on transfer result
            const status = transferResult.success ? 'completed' : 'pending';
            await (0, index_js_1.query)(`UPDATE payouts SET status = $1, processed_at = $2, tx_hash = $3 WHERE id = $4`, [status, now, transferResult.txHash, payout.id]);
            // Update player's total payouts received
            await (0, index_js_1.query)(`UPDATE players SET total_payouts_received = COALESCE(total_payouts_received, 0) + $1 WHERE telegram_id = $2`, [payout.amount_stars, payout.telegram_id]);
            totalDistributed += payout.amount_stars;
            processedPayouts.push({
                telegramId: payout.telegram_id,
                amount: payout.amount_stars,
                walletAddress: payout.ton_wallet_address,
                tonSent: transferResult.success,
                tonAmount: transferResult.tonAmount,
                txHash: transferResult.txHash,
                error: transferResult.error,
            });
        }
        // Update payout pool
        await (0, index_js_1.query)(`UPDATE payout_pool 
       SET balance_stars = balance_stars - $1,
           total_distributed = total_distributed + $1,
           last_payout_at = $2
       WHERE id = 1`, [totalDistributed, now]);
        // Mark batch as approved/completed
        const batchStatus = failedTransfers === 0 ? 'completed' : 'approved';
        await (0, index_js_1.query)(`UPDATE payout_batches SET status = $1, approved_at = $2 WHERE id = $3`, [batchStatus, now, batchId]);
        console.log(`✅ Payout Batch #${batchId}: ${totalDistributed}⭐ | ${successfulTransfers} sent, ${failedTransfers} pending`);
        res.json({
            success: true,
            message: instantPayoutsEnabled
                ? `Payouts approved! ${successfulTransfers} instant TON transfers sent.`
                : 'Payouts approved! TON transfers pending (wallet not configured).',
            batchId,
            totalDistributed,
            recipientsCount: processedPayouts.length,
            instantPayouts: {
                enabled: instantPayoutsEnabled,
                successful: successfulTransfers,
                failed: failedTransfers,
            },
            payouts: processedPayouts,
        });
    }
    catch (error) {
        console.error('Error approving payout:', error);
        res.status(500).json({ error: 'Failed to approve payout' });
    }
});
// ============================================
// POST /api/payouts/reject (BOT OWNER ONLY)
// Reject a pending payout batch
// ============================================
router.post('/reject', async (req, res) => {
    try {
        const { telegramId, batchId, reason } = req.body;
        // Only bot owner can reject payouts
        if (!verifyBotOwner(telegramId)) {
            return res.status(403).json({
                error: 'Unauthorized. Only the bot owner can reject payouts.',
            });
        }
        if (!batchId) {
            return res.status(400).json({ error: 'batchId is required' });
        }
        const now = Date.now();
        // Update batch status
        await (0, index_js_1.query)(`UPDATE payout_batches SET status = 'rejected', rejected_reason = $1, rejected_at = $2 WHERE id = $3 AND status = 'pending'`, [reason || 'Rejected by admin', now, batchId]);
        // Update all payouts in batch
        await (0, index_js_1.query)(`UPDATE payouts SET status = 'rejected' WHERE batch_id = $1`, [batchId]);
        console.log(`❌ Payout Rejected: Batch #${batchId} - Reason: ${reason || 'No reason given'}`);
        res.json({
            success: true,
            message: 'Payout batch rejected',
            batchId,
            reason: reason || 'No reason given',
        });
    }
    catch (error) {
        console.error('Error rejecting payout:', error);
        res.status(500).json({ error: 'Failed to reject payout' });
    }
});
// ============================================
// POST /api/payouts/distribute (BOT OWNER ONLY)
// Dry run only - use /preview + /approve flow for actual payouts
// ============================================
router.post('/distribute', async (req, res) => {
    try {
        const { telegramId, dryRun = true } = req.body;
        // Only bot owner can run distribution
        if (!verifyBotOwner(telegramId)) {
            return res.status(403).json({
                error: 'Unauthorized. Only the bot owner can run payout distribution.',
            });
        }
        // Force dryRun - direct distribution is disabled
        if (!dryRun) {
            return res.status(400).json({
                error: 'Direct distribution is disabled. Use the preview → approve flow instead.',
                instructions: {
                    step1: 'POST /api/payouts/preview - Generate payout batch',
                    step2: 'GET /api/payouts/pending - Review the batch',
                    step3: 'POST /api/payouts/approve - Approve and execute',
                },
                schedule: 'Payouts are processed every Monday at 12:01 AM UTC',
            });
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