// Duck Duck Jeep - Transaction History Routes

import { Router, Request, Response } from 'express';
import { query } from '../db/index.js';

const router = Router();

// GET /api/transactions/:telegramId - Get transaction history
router.get('/:telegramId', async (req: Request, res: Response) => {
  try {
    const { telegramId } = req.params;
    const limit = parseInt(req.query.limit as string) || 50;
    const offset = parseInt(req.query.offset as string) || 0;

    // Get purchases (Stars payments)
    const purchasesResult = await query(`
      SELECT 
        'purchase' as type,
        item_id as description,
        stars_spent as amount,
        created_at as timestamp,
        telegram_payment_id as reference
      FROM purchases 
      WHERE telegram_id = $1
      ORDER BY created_at DESC
      LIMIT $2 OFFSET $3
    `, [telegramId, limit, offset]);

    // Get task completions
    const tasksResult = await query(`
      SELECT 
        'task_reward' as type,
        task_id as description,
        reward_claimed as amount,
        completed_at as timestamp
      FROM tasks_completed 
      WHERE telegram_id = $1 AND reward_claimed > 0
      ORDER BY completed_at DESC
      LIMIT $2 OFFSET $3
    `, [telegramId, limit, offset]);

    // Get referral earnings
    const referralResult = await query(`
      SELECT referral_earnings FROM players WHERE telegram_id = $1
    `, [telegramId]);

    // Combine and sort transactions
    const transactions = [
      ...purchasesResult.rows.map(r => ({
        id: `purchase_${r.timestamp}`,
        type: 'spend' as const,
        category: 'purchase',
        amount: -r.amount, // Stars spent shown as negative
        description: `Stars: ${r.description}`,
        timestamp: parseInt(r.timestamp),
        reference: r.reference
      })),
      ...tasksResult.rows.map(r => ({
        id: `task_${r.timestamp}`,
        type: 'earn' as const,
        category: 'task',
        amount: parseInt(r.amount),
        description: `Task: ${r.description}`,
        timestamp: parseInt(r.timestamp)
      }))
    ].sort((a, b) => b.timestamp - a.timestamp).slice(0, limit);

    res.json({
      success: true,
      transactions,
      referralEarnings: referralResult.rows[0]?.referral_earnings || 0,
      total: transactions.length
    });
  } catch (error) {
    console.error('Transaction history error:', error);
    res.status(500).json({ error: 'Failed to get transactions' });
  }
});

// POST /api/transactions/log - Log a new transaction
router.post('/log', async (req: Request, res: Response) => {
  try {
    const { telegramId, type, category, amount, description } = req.body;

    if (!telegramId || !type || !amount) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // For now, we don't store general transactions separately
    // They're tracked in purchases, tasks_completed, etc.
    // This endpoint can be expanded later for detailed logging

    res.json({ success: true, message: 'Transaction logged' });
  } catch (error) {
    console.error('Log transaction error:', error);
    res.status(500).json({ error: 'Failed to log transaction' });
  }
});

export default router;
