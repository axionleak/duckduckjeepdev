"use strict";
// Duck Duck Jeep - Lucky Wheel / Group Lottery Routes
// 50 players buy in, random winner gets 70% of pool
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const index_js_1 = require("../db/index.js");
const router = (0, express_1.Router)();
// Lottery configuration
const MIN_PLAYERS = 50;
const SPIN_COST_STARS = 10; // 10 Telegram Stars per entry
const WINNER_PERCENTAGE = 70; // Winner gets 70% of pool
const HOUSE_PERCENTAGE = 30; // 30% goes to house/payout pool
// ============================================
// GET /api/lucky-wheel/status/:telegramId
// Get current lottery round status
// ============================================
router.get('/status/:telegramId', async (req, res) => {
    try {
        const { telegramId } = req.params;
        // Get current active round
        const roundResult = await (0, index_js_1.query)(`
      SELECT id, total_entries, pool_amount, status, created_at
      FROM lottery_rounds
      WHERE status = 'active'
      ORDER BY created_at DESC
      LIMIT 1
    `);
        let currentRound = roundResult.rows[0];
        // If no active round, create one
        if (!currentRound) {
            const newRoundResult = await (0, index_js_1.query)(`
        INSERT INTO lottery_rounds (total_entries, pool_amount, status, created_at)
        VALUES (0, 0, 'active', $1)
        RETURNING id, total_entries, pool_amount, status, created_at
      `, [Date.now()]);
            currentRound = newRoundResult.rows[0];
        }
        // Check if player has entered this round
        const entryResult = await (0, index_js_1.query)(`
      SELECT id, entry_count FROM lottery_entries
      WHERE round_id = $1 AND telegram_id = $2
    `, [currentRound.id, telegramId]);
        const hasEntered = entryResult.rows.length > 0;
        const playerEntries = parseInt(entryResult.rows[0]?.entry_count) || 0;
        // Get all participants in this round
        const participantsResult = await (0, index_js_1.query)(`
      SELECT 
        le.telegram_id,
        le.entry_count,
        p.username
      FROM lottery_entries le
      JOIN players p ON p.telegram_id = le.telegram_id
      WHERE le.round_id = $1
      ORDER BY le.entry_count DESC
      LIMIT 50
    `, [currentRound.id]);
        // Get player's lottery history
        const historyResult = await (0, index_js_1.query)(`
      SELECT 
        lr.id as round_id,
        lr.pool_amount,
        lr.winner_telegram_id,
        lr.winner_amount,
        lr.completed_at,
        (lr.winner_telegram_id = $1) as is_winner
      FROM lottery_rounds lr
      WHERE lr.status = 'completed'
      AND EXISTS (
        SELECT 1 FROM lottery_entries le 
        WHERE le.round_id = lr.id AND le.telegram_id = $1
      )
      ORDER BY lr.completed_at DESC
      LIMIT 10
    `, [telegramId]);
        // Get player's total wins
        const winsResult = await (0, index_js_1.query)(`
      SELECT COUNT(*) as win_count, COALESCE(SUM(winner_amount), 0) as total_won
      FROM lottery_rounds
      WHERE winner_telegram_id = $1
    `, [telegramId]);
        const totalEntries = parseInt(currentRound.total_entries) || 0;
        const poolAmount = parseInt(currentRound.pool_amount) || 0;
        const potentialWinnings = Math.floor(poolAmount * (WINNER_PERCENTAGE / 100));
        const entriesNeeded = Math.max(0, MIN_PLAYERS - totalEntries);
        res.json({
            success: true,
            round: {
                id: currentRound.id,
                totalEntries,
                poolAmount,
                potentialWinnings,
                entriesNeeded,
                isReady: totalEntries >= MIN_PLAYERS,
                minPlayers: MIN_PLAYERS,
                spinCost: SPIN_COST_STARS,
                winnerPercentage: WINNER_PERCENTAGE,
            },
            player: {
                hasEntered,
                entryCount: playerEntries,
                winChance: totalEntries > 0 ? ((playerEntries / totalEntries) * 100).toFixed(2) : '0',
            },
            participants: participantsResult.rows.map(p => ({
                telegramId: p.telegram_id,
                username: p.username || `Duck${p.telegram_id?.slice(0, 6)}`,
                entries: parseInt(p.entry_count),
            })),
            history: historyResult.rows.map(h => ({
                roundId: h.round_id,
                poolAmount: parseInt(h.pool_amount),
                winnerAmount: parseInt(h.winner_amount),
                completedAt: parseInt(h.completed_at),
                isWinner: h.is_winner,
            })),
            stats: {
                totalWins: parseInt(winsResult.rows[0]?.win_count) || 0,
                totalWon: parseInt(winsResult.rows[0]?.total_won) || 0,
            },
        });
    }
    catch (error) {
        console.error('Get lottery status error:', error);
        res.status(500).json({ error: 'Failed to get lottery status' });
    }
});
// ============================================
// POST /api/lucky-wheel/enter
// Enter the current lottery round
// ============================================
router.post('/enter', async (req, res) => {
    try {
        const { telegramId, entries = 1 } = req.body;
        if (!telegramId) {
            return res.status(400).json({ error: 'Missing telegramId' });
        }
        if (entries < 1 || entries > 10) {
            return res.status(400).json({ error: 'Entries must be between 1 and 10' });
        }
        const totalCost = SPIN_COST_STARS * entries;
        // Get current active round
        const roundResult = await (0, index_js_1.query)(`
      SELECT id, total_entries, pool_amount, status
      FROM lottery_rounds
      WHERE status = 'active'
      ORDER BY created_at DESC
      LIMIT 1
    `);
        let round = roundResult.rows[0];
        // Create round if none exists
        if (!round) {
            const newRound = await (0, index_js_1.query)(`
        INSERT INTO lottery_rounds (total_entries, pool_amount, status, created_at)
        VALUES (0, 0, 'active', $1)
        RETURNING id, total_entries, pool_amount, status
      `, [Date.now()]);
            round = newRound.rows[0];
        }
        // Add entry (upsert)
        await (0, index_js_1.query)(`
      INSERT INTO lottery_entries (round_id, telegram_id, entry_count, created_at)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (round_id, telegram_id)
      DO UPDATE SET entry_count = lottery_entries.entry_count + $3
    `, [round.id, telegramId, entries, Date.now()]);
        // Update round totals
        const poolIncrease = totalCost * 100; // Convert stars to QUACK equivalent (1 star = 100 QUACK in pool)
        await (0, index_js_1.query)(`
      UPDATE lottery_rounds 
      SET total_entries = total_entries + $1, pool_amount = pool_amount + $2
      WHERE id = $3
      RETURNING total_entries, pool_amount
    `, [entries, poolIncrease, round.id]);
        // Get updated round info
        const updatedRound = await (0, index_js_1.query)(`
      SELECT total_entries, pool_amount FROM lottery_rounds WHERE id = $1
    `, [round.id]);
        const totalEntries = parseInt(updatedRound.rows[0].total_entries);
        const poolAmount = parseInt(updatedRound.rows[0].pool_amount);
        console.log(`🎰 Lottery entry: ${telegramId} bought ${entries} entries. Round ${round.id}: ${totalEntries}/${MIN_PLAYERS} entries`);
        // Check if we should trigger the draw
        let drawResult = null;
        if (totalEntries >= MIN_PLAYERS) {
            try {
                drawResult = await triggerDraw(round.id);
            }
            catch (e) {
                console.error('Auto-draw failed:', e);
            }
        }
        res.json({
            success: true,
            entriesAdded: entries,
            starsCost: totalCost,
            round: {
                totalEntries,
                poolAmount,
                potentialWinnings: Math.floor(poolAmount * (WINNER_PERCENTAGE / 100)),
                isReady: totalEntries >= MIN_PLAYERS,
            },
            draw: drawResult,
        });
    }
    catch (error) {
        console.error('Enter lottery error:', error);
        res.status(500).json({ error: 'Failed to enter lottery' });
    }
});
// ============================================
// POST /api/lucky-wheel/draw
// Manually trigger draw (admin only or auto when MIN_PLAYERS reached)
// ============================================
router.post('/draw', async (req, res) => {
    try {
        const { roundId, adminKey } = req.body;
        // Only allow admin or automated triggers
        if (adminKey !== process.env.ADMIN_KEY && !req.body.automated) {
            return res.status(403).json({ error: 'Unauthorized' });
        }
        const result = await triggerDraw(roundId);
        res.json(result);
    }
    catch (error) {
        console.error('Draw error:', error);
        res.status(500).json({ error: error.message || 'Failed to execute draw' });
    }
});
// ============================================
// Helper: Trigger lottery draw
// ============================================
async function triggerDraw(roundId) {
    // Get round info
    const roundResult = await (0, index_js_1.query)(`
    SELECT id, total_entries, pool_amount, status
    FROM lottery_rounds
    WHERE id = $1
  `, [roundId]);
    if (roundResult.rows.length === 0) {
        throw new Error('Round not found');
    }
    const round = roundResult.rows[0];
    if (round.status !== 'active') {
        throw new Error('Round is not active');
    }
    if (parseInt(round.total_entries) < MIN_PLAYERS) {
        throw new Error(`Not enough entries. Need ${MIN_PLAYERS}, have ${round.total_entries}`);
    }
    // Get all entries for weighted random selection
    const entriesResult = await (0, index_js_1.query)(`
    SELECT telegram_id, entry_count
    FROM lottery_entries
    WHERE round_id = $1
  `, [roundId]);
    if (entriesResult.rows.length === 0) {
        throw new Error('No entries found');
    }
    // Build weighted selection array
    const weightedPool = [];
    entriesResult.rows.forEach(entry => {
        const count = parseInt(entry.entry_count);
        for (let i = 0; i < count; i++) {
            weightedPool.push(entry.telegram_id);
        }
    });
    // Random selection
    const winnerIndex = Math.floor(Math.random() * weightedPool.length);
    const winnerId = weightedPool[winnerIndex];
    // Calculate winnings
    const poolAmount = parseInt(round.pool_amount);
    const winnerAmount = Math.floor(poolAmount * (WINNER_PERCENTAGE / 100));
    const houseAmount = poolAmount - winnerAmount;
    // Update round as completed
    await (0, index_js_1.query)(`
    UPDATE lottery_rounds
    SET 
      status = 'completed',
      winner_telegram_id = $1,
      winner_amount = $2,
      house_amount = $3,
      completed_at = $4
    WHERE id = $5
  `, [winnerId, winnerAmount, houseAmount, Date.now(), roundId]);
    // Add winnings to winner's balance
    await (0, index_js_1.query)(`
    UPDATE players
    SET 
      quack_balance = quack_balance + $1,
      total_earned = total_earned + $1
    WHERE telegram_id = $2
  `, [winnerAmount, winnerId]);
    // Add house portion to payout pool
    await (0, index_js_1.query)(`
    INSERT INTO payout_pool (source, amount, created_at)
    VALUES ('lottery', $1, $2)
  `, [houseAmount, Date.now()]);
    // Get winner username
    const winnerResult = await (0, index_js_1.query)(`
    SELECT username FROM players WHERE telegram_id = $1
  `, [winnerId]);
    const winnerUsername = winnerResult.rows[0]?.username || `Duck${winnerId.slice(0, 6)}`;
    // Create new round
    await (0, index_js_1.query)(`
    INSERT INTO lottery_rounds (total_entries, pool_amount, status, created_at)
    VALUES (0, 0, 'active', $1)
  `, [Date.now()]);
    console.log(`🎉 LOTTERY WINNER: ${winnerUsername} (${winnerId}) won ${winnerAmount} QUACK from pool of ${poolAmount}!`);
    return {
        success: true,
        winner: {
            telegramId: winnerId,
            username: winnerUsername,
            amount: winnerAmount,
        },
        round: {
            id: roundId,
            poolAmount,
            winnerAmount,
            houseAmount,
            totalEntries: parseInt(round.total_entries),
        },
    };
}
// ============================================
// GET /api/lucky-wheel/history
// Get recent lottery winners
// ============================================
router.get('/history', async (_req, res) => {
    try {
        const result = await (0, index_js_1.query)(`
      SELECT 
        lr.id,
        lr.pool_amount,
        lr.winner_telegram_id,
        lr.winner_amount,
        lr.total_entries,
        lr.completed_at,
        p.username as winner_username
      FROM lottery_rounds lr
      LEFT JOIN players p ON p.telegram_id = lr.winner_telegram_id
      WHERE lr.status = 'completed'
      ORDER BY lr.completed_at DESC
      LIMIT 20
    `);
        res.json({
            success: true,
            history: result.rows.map(r => ({
                roundId: r.id,
                poolAmount: parseInt(r.pool_amount),
                winnerAmount: parseInt(r.winner_amount),
                totalEntries: parseInt(r.total_entries),
                completedAt: parseInt(r.completed_at),
                winner: {
                    telegramId: r.winner_telegram_id,
                    username: r.winner_username || `Duck${r.winner_telegram_id?.slice(0, 6)}`,
                },
            })),
        });
    }
    catch (error) {
        console.error('Get lottery history error:', error);
        res.status(500).json({ error: 'Failed to get lottery history' });
    }
});
exports.default = router;
//# sourceMappingURL=luckyWheel.js.map