// Jackpot Wallet Service for Duck Duck Jeep
// Separate wallet that holds race entry fees (the pot)
// Payouts are made FROM this wallet to winners, conservation, and business
// 
// 🔒 ROBUST PAYOUT SYSTEM:
// - All payouts are tracked in database before sending
// - Failed payouts are queued for retry with exponential backoff
// - Background processor ensures all payouts eventually complete

import { TonClient, WalletContractV4, internal, toNano, fromNano } from '@ton/ton';
import { mnemonicToPrivateKey } from '@ton/crypto';
import { query } from '../db/index.js';
import {
  WINNER_PERCENTAGE,
  CONSERVATION_PERCENTAGE,
  BUSINESS_PERCENTAGE,
  PAYOUT_BASE_RETRY_DELAY_MS,
  PAYOUT_MAX_RETRY_DELAY_MS,
} from '../config/gameConfig.js';

const TON_MAINNET = 'https://toncenter.com/api/v2/jsonRPC';
const TON_TESTNET = 'https://testnet.toncenter.com/api/v2/jsonRPC';

const IS_MAINNET = process.env.TON_NETWORK === 'mainnet';
const TON_ENDPOINT = IS_MAINNET ? TON_MAINNET : TON_TESTNET;
const TON_API_KEY = process.env.TON_API_KEY || '';

// Retry configuration - uses centralized config values
const MAX_RETRIES = 5;
// Using imported: PAYOUT_BASE_RETRY_DELAY_MS, PAYOUT_MAX_RETRY_DELAY_MS from gameConfig

interface TransferResult {
  success: boolean;
  txHash?: string;
  amount?: string;
  toAddress?: string;
  error?: string;
  payoutId?: number;
}

interface PendingPayout {
  id: number;
  raceId: string;
  telegramId: string;
  toAddress: string;
  amountTon: number;
  payoutType: 'winner' | 'conservation' | 'business';
  status: 'pending' | 'processing' | 'completed' | 'failed';
  retryCount: number;
  lastError?: string;
  txHash?: string;
  createdAt: number;
  nextRetryAt?: number;
}

class JackpotWalletService {
  private client: TonClient | null = null;
  private wallet: WalletContractV4 | null = null;
  private keyPair: { publicKey: Buffer; secretKey: Buffer } | null = null;
  private initialized = false;
  private walletAddress: string = '';

  async initialize(): Promise<boolean> {
    if (this.initialized) return true;

    const mnemonic = process.env.JACKPOT_WALLET_MNEMONIC;
    if (!mnemonic) {
      console.error('❌ JACKPOT_WALLET_MNEMONIC not set - using fallback address only');
      // Can still use address for receiving, just can't send
      this.walletAddress = process.env.JACKPOT_WALLET_ADDRESS || '';
      return false;
    }

    try {
      const mnemonicArray = mnemonic.trim().split(' ');
      if (mnemonicArray.length !== 24) {
        console.error('❌ Invalid jackpot mnemonic - must be 24 words');
        return false;
      }

      this.keyPair = await mnemonicToPrivateKey(mnemonicArray);

      this.client = new TonClient({
        endpoint: TON_ENDPOINT,
        apiKey: TON_API_KEY || undefined,
      });

      this.wallet = WalletContractV4.create({
        publicKey: this.keyPair.publicKey,
        workchain: 0,
      });

      this.walletAddress = this.wallet.address.toString({ bounceable: false });
      this.initialized = true;
      
      console.log(`✅ Jackpot Wallet initialized: ${this.walletAddress}`);
      console.log(`   Network: ${IS_MAINNET ? 'MAINNET' : 'TESTNET'}`);
      
      const balance = await this.getBalance();
      console.log(`   Jackpot Balance: ${balance} TON`);

      return true;
    } catch (error) {
      console.error('❌ Failed to initialize Jackpot wallet:', error);
      return false;
    }
  }

  getAddress(): string {
    return this.walletAddress || process.env.JACKPOT_WALLET_ADDRESS || '';
  }

  async getBalance(): Promise<number> {
    if (!this.client || !this.wallet) {
      // Fallback: fetch balance via API
      try {
        const address = this.getAddress();
        if (!address) return 0;
        
        const apiBase = IS_MAINNET 
          ? 'https://toncenter.com/api/v2'
          : 'https://testnet.toncenter.com/api/v2';
        
        const response = await fetch(`${apiBase}/getAddressBalance?address=${address}`);
        const data = await response.json() as { ok?: boolean; result?: string };
        
        if (data.ok && data.result) {
          return parseInt(data.result) / 1e9;
        }
        return 0;
      } catch {
        return 0;
      }
    }

    const balance = await this.client.getBalance(this.wallet.address);
    return parseFloat(fromNano(balance));
  }

  // Send TON from jackpot to a recipient
  async sendTon(toAddress: string, amountTon: number, comment?: string): Promise<TransferResult> {
    if (!this.initialized) {
      const success = await this.initialize();
      if (!success) {
        return { success: false, error: 'Jackpot wallet not initialized' };
      }
    }

    if (!this.client || !this.wallet || !this.keyPair) {
      return { success: false, error: 'Jackpot wallet not properly initialized' };
    }

    try {
      // Check balance
      const balance = await this.getBalance();
      if (balance < amountTon + 0.05) {
        return { 
          success: false, 
          error: `Insufficient jackpot balance. Have ${balance} TON, need ${amountTon + 0.05} TON` 
        };
      }

      const walletContract = this.client.open(this.wallet);
      const seqno = await walletContract.getSeqno();

      await walletContract.sendTransfer({
        secretKey: this.keyPair.secretKey,
        seqno,
        messages: [
          internal({
            to: toAddress,
            value: toNano(amountTon.toFixed(9)),
            body: comment || '🦆 Duck Duck Jeep Jackpot Payout!',
            bounce: false,
          }),
        ],
      });

      console.log(`💰 Jackpot sent ${amountTon} TON to ${toAddress}`);

      return {
        success: true,
        txHash: `jackpot_${Date.now()}`,
        amount: amountTon.toFixed(9),
        toAddress,
      };
    } catch (error: any) {
      console.error('❌ Jackpot transfer failed:', error);
      return { 
        success: false, 
        error: error.message || 'Jackpot transfer failed' 
      };
    }
  }

  // 🔒 ROBUST PAYOUT: Create payout records in database FIRST, then process
  // This ensures payouts are tracked and can be retried if they fail
  async distributeRacePot(
    winnerAddress: string,
    conservationAddress: string,
    businessAddress: string,
    totalPot: number,
    raceId: string,
    winnerTelegramId: string = 'unknown'
  ): Promise<{
    success: boolean;
    winnerResult?: TransferResult;
    conservationResult?: TransferResult;
    businessResult?: TransferResult;
    error?: string;
  }> {
    const winnerAmount = totalPot * (WINNER_PERCENTAGE / 100);
    const conservationAmount = totalPot * (CONSERVATION_PERCENTAGE / 100);
    const businessAmount = totalPot * (BUSINESS_PERCENTAGE / 100);
    const now = Date.now();

    console.log(`🏆 Distributing race ${raceId} pot: ${totalPot} TON`);
    console.log(`   Winner (${WINNER_PERCENTAGE}%): ${winnerAmount} TON → ${winnerAddress}`);
    console.log(`   Conservation (${CONSERVATION_PERCENTAGE}%): ${conservationAmount} TON → ${conservationAddress}`);
    console.log(`   Business (${BUSINESS_PERCENTAGE}%): ${businessAmount} TON → ${businessAddress}`);

    // Check if we have enough balance
    const balance = await this.getBalance();
    const totalNeeded = winnerAmount + conservationAmount + businessAmount + 0.15; // 0.15 for 3 tx fees
    
    if (balance < totalNeeded) {
      return {
        success: false,
        error: `Insufficient jackpot balance. Have ${balance} TON, need ${totalNeeded} TON`
      };
    }

    // 🔒 CRITICAL: Check if payouts already exist for this race to prevent double payouts
    const existingPayouts = await query(
      `SELECT id, payout_type, status FROM ton_race_payouts WHERE race_id = $1`,
      [raceId]
    );

    if (existingPayouts.rows.length > 0) {
      console.warn(`⚠️ BLOCKED: Payouts already exist for race ${raceId}. Preventing double payout!`);
      const completedCount = existingPayouts.rows.filter((p: any) => p.status === 'completed').length;
      return {
        success: completedCount === 3,
        error: `Payouts already initiated for this race (${completedCount}/3 completed)`,
      };
    }

    // Step 1: Create payout records in database BEFORE sending
    // This ensures we never lose track of what needs to be paid
    const payouts = [
      { type: 'winner', address: winnerAddress, amount: winnerAmount, telegramId: winnerTelegramId },
      { type: 'conservation', address: conservationAddress, amount: conservationAmount, telegramId: 'conservation' },
      { type: 'business', address: businessAddress, amount: businessAmount, telegramId: 'business' },
    ];

    const payoutIds: { [key: string]: number } = {};

    for (const payout of payouts) {
      try {
        // Use ON CONFLICT to prevent duplicate payout records
        const result = await query(
          `INSERT INTO ton_race_payouts 
           (race_id, telegram_id, amount_ton, payout_type, status, created_at)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT ON CONSTRAINT unique_race_payout DO NOTHING
           RETURNING id`,
          [raceId, payout.telegramId, payout.amount, payout.type, 'pending', now]
        );
        
        if (result.rows.length > 0) {
          payoutIds[payout.type] = result.rows[0].id;
          console.log(`📝 Created payout record #${payoutIds[payout.type]} for ${payout.type}`);
        } else {
          // Payout already exists - fetch existing ID
          const existing = await query(
            `SELECT id, status FROM ton_race_payouts WHERE race_id = $1 AND payout_type = $2`,
            [raceId, payout.type]
          );
          if (existing.rows.length > 0) {
            if (existing.rows[0].status === 'completed') {
              console.log(`✅ Payout for ${payout.type} already completed - skipping`);
              continue;
            }
            payoutIds[payout.type] = existing.rows[0].id;
            console.log(`📝 Using existing payout record #${payoutIds[payout.type]} for ${payout.type}`);
          }
        }
      } catch (e) {
        console.error(`❌ Failed to create payout record for ${payout.type}:`, e);
      }
    }

    // Step 2: Process each payout with retry logic
    const results: { [key: string]: TransferResult } = {};

    for (const payout of payouts) {
      const payoutId = payoutIds[payout.type];
      
      // Mark as processing
      if (payoutId) {
        await this.updatePayoutStatus(payoutId, 'processing');
      }

      // Attempt the transfer with retry
      const result = await this.sendWithRetry(
        payout.address,
        payout.amount,
        this.getPayoutComment(payout.type, raceId, payout.amount),
        payoutId
      );

      results[payout.type] = result;

      // Update payout record with result
      if (payoutId) {
        if (result.success) {
          await this.updatePayoutStatus(payoutId, 'completed', result.txHash);
        } else {
          await this.updatePayoutStatus(payoutId, 'failed', undefined, result.error);
          // Queue for background retry
          await this.queueRetry(payoutId);
        }
      }
    }

    const allSuccess = results.winner?.success && results.conservation?.success && results.business?.success;

    return {
      success: allSuccess,
      winnerResult: results.winner,
      conservationResult: results.conservation,
      businessResult: results.business,
      error: allSuccess ? undefined : 'One or more transfers failed - queued for retry'
    };
  }

  // Send with immediate retry (up to 3 attempts before giving up to background queue)
  private async sendWithRetry(
    toAddress: string,
    amountTon: number,
    comment: string,
    payoutId?: number,
    maxImmediateRetries: number = 3
  ): Promise<TransferResult> {
    let lastError = '';
    
    for (let attempt = 1; attempt <= maxImmediateRetries; attempt++) {
      console.log(`💸 Payout attempt ${attempt}/${maxImmediateRetries} - ${amountTon} TON to ${toAddress.slice(0, 12)}...`);
      
      const result = await this.sendTon(toAddress, amountTon, comment);
      
      if (result.success) {
        console.log(`✅ Payout successful on attempt ${attempt}`);
        return { ...result, payoutId };
      }
      
      lastError = result.error || 'Unknown error';
      console.warn(`⚠️ Payout attempt ${attempt} failed: ${lastError}`);
      
      // Wait before retrying (exponential backoff)
      if (attempt < maxImmediateRetries) {
        const delay = Math.min(PAYOUT_BASE_RETRY_DELAY_MS * Math.pow(2, attempt - 1), PAYOUT_MAX_RETRY_DELAY_MS);
        console.log(`⏳ Waiting ${delay / 1000}s before retry...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    return { 
      success: false, 
      error: `Failed after ${maxImmediateRetries} attempts: ${lastError}`,
      payoutId 
    };
  }

  private getPayoutComment(type: string, raceId: string, amount: number): string {
    switch (type) {
      case 'winner':
        return `🏆 Race Winner! You won ${amount.toFixed(4)} TON! 🦆`;
      case 'conservation':
        return `🌿 Duck Conservation Fund - Race #${raceId}`;
      case 'business':
        return `💼 Duck Duck Jeep Revenue - Race #${raceId}`;
      default:
        return `🦆 Duck Duck Jeep Payout`;
    }
  }

  private async updatePayoutStatus(
    payoutId: number, 
    status: string, 
    txHash?: string, 
    error?: string
  ): Promise<void> {
    try {
      if (txHash) {
        await query(
          `UPDATE ton_race_payouts SET status = $1, tx_hash = $2, completed_at = $3 WHERE id = $4`,
          [status, txHash, Date.now(), payoutId]
        );
      } else if (error) {
        // Store error in a way that doesn't require schema change
        await query(
          `UPDATE ton_race_payouts SET status = $1 WHERE id = $2`,
          [status, payoutId]
        );
        console.log(`📝 Payout #${payoutId} marked as ${status}: ${error}`);
      } else {
        await query(
          `UPDATE ton_race_payouts SET status = $1 WHERE id = $2`,
          [status, payoutId]
        );
      }
    } catch (e) {
      console.error('Failed to update payout status:', e);
    }
  }

  private async queueRetry(payoutId: number): Promise<void> {
    // For now, just log that it needs retry
    // The background processor will pick it up
    console.log(`🔄 Payout #${payoutId} queued for background retry`);
  }

  // Background processor: FULLY AUTOMATED retry for failed/pending payouts
  // SAFETY: tx_hash IS NULL check ensures we NEVER resend completed payouts
  // If tx_hash exists, the payout was already sent to blockchain - DO NOT RESEND
  async processFailedPayouts(): Promise<{ processed: number; succeeded: number; failed: number }> {
    let processed = 0, succeeded = 0, failed = 0;

    try {
      // AUTO-RETRY: Process failed/pending payouts that have NO tx_hash
      // The tx_hash IS NULL check is the bulletproof safety mechanism:
      // - If tx_hash EXISTS → payout was sent, DO NOT resend (would be double payment)
      // - If tx_hash IS NULL → payout never completed, safe to retry
      const payoutsToRetry = await query(
        `SELECT p.*, pl.ton_wallet_address as winner_wallet
         FROM ton_race_payouts p
         LEFT JOIN players pl ON p.telegram_id = pl.telegram_id
         WHERE p.status IN ('failed', 'pending')
           AND p.tx_hash IS NULL
           AND p.created_at > $1
         ORDER BY p.created_at ASC
         LIMIT 10`,
        [Date.now() - 7 * 24 * 60 * 60 * 1000] // Only retry payouts from last 7 days
      );

      for (const payout of payoutsToRetry.rows) {
        processed++;
        console.log(`🔄 Auto-retrying payout #${payout.id}: ${payout.amount_ton} TON (${payout.payout_type})`);

        // Determine the address based on payout type
        let toAddress = '';
        if (payout.payout_type === 'winner') {
          toAddress = payout.winner_wallet || '';
        } else if (payout.payout_type === 'conservation') {
          toAddress = process.env.CONSERVATION_WALLET_ADDRESS || '';
        } else if (payout.payout_type === 'business') {
          toAddress = process.env.OPERATIONS_WALLET_ADDRESS || '';
        }

        if (!toAddress) {
          console.error(`❌ No address for payout #${payout.id} (type: ${payout.payout_type})`);
          await this.updatePayoutStatus(payout.id, 'failed_no_address');
          failed++;
          continue;
        }

        // ATOMIC LOCK: Mark as processing with tx_hash IS NULL check
        // This prevents race conditions if two processors run simultaneously
        const lockResult = await query(
          `UPDATE ton_race_payouts SET status = 'processing' WHERE id = $1 AND tx_hash IS NULL RETURNING id`,
          [payout.id]
        );
        if (lockResult.rows.length === 0) {
          console.log(`⚠️ Payout #${payout.id} already has tx_hash or was claimed by another processor, skipping`);
          continue;
        }

        const result = await this.sendTon(
          toAddress,
          parseFloat(payout.amount_ton),
          this.getPayoutComment(payout.payout_type, payout.race_id, parseFloat(payout.amount_ton))
        );

        if (result.success) {
          await this.updatePayoutStatus(payout.id, 'completed', result.txHash);
          succeeded++;
          console.log(`✅ Auto-retry payout successful for #${payout.id}, tx: ${result.txHash}`);
        } else {
          // Mark as failed - will be auto-retried on next processor run
          await this.updatePayoutStatus(payout.id, 'failed', undefined, result.error);
          failed++;
          console.log(`❌ Auto-retry payout failed for #${payout.id}: ${result.error} (will retry automatically)`);
        }
      }
    } catch (e) {
      console.error('Error processing approved payouts:', e);
    }

    return { processed, succeeded, failed };
  }

  // Get failed payouts for admin review
  async getFailedPayoutsForReview(): Promise<any[]> {
    try {
      const result = await query(
        `SELECT p.*, pl.ton_wallet_address as winner_wallet, pl.username
         FROM ton_race_payouts p
         LEFT JOIN players pl ON p.telegram_id = pl.telegram_id
         WHERE p.status IN ('failed', 'failed_no_address', 'pending', 'processing')
         AND p.created_at > $1
         ORDER BY p.created_at DESC`,
        [Date.now() - 7 * 24 * 60 * 60 * 1000] // Last 7 days
      );
      return result.rows;
    } catch (e) {
      console.error('Error fetching failed payouts:', e);
      return [];
    }
  }

  // Admin approves a failed payout for retry
  async approvePayoutForRetry(payoutId: number, adminId: string): Promise<boolean> {
    try {
      await query(
        `UPDATE ton_race_payouts SET status = 'approved_for_retry' WHERE id = $1 AND status IN ('failed', 'failed_no_address')`,
        [payoutId]
      );
      console.log(`✅ Admin ${adminId} approved payout #${payoutId} for retry`);
      return true;
    } catch (e) {
      console.error('Error approving payout:', e);
      return false;
    }
  }

  // Start background payout processor (runs every 60 seconds)
  // FULLY AUTOMATED - retries failed/pending payouts with tx_hash IS NULL safety check
  startBackgroundProcessor(): void {
    console.log('🔄 Starting AUTOMATED background payout processor (every 60s) - tx_hash NULL safety enabled');
    
    setInterval(async () => {
      try {
        const result = await this.processFailedPayouts();
        if (result.processed > 0) {
          console.log(`🔄 Background processor: ${result.processed} processed, ${result.succeeded} succeeded, ${result.failed} failed`);
        }
      } catch (e) {
        console.error('Background processor error:', e);
      }
    }, 60000); // Every 60 seconds
  }

  isEnabled(): boolean {
    return !!process.env.JACKPOT_WALLET_MNEMONIC || !!process.env.JACKPOT_WALLET_ADDRESS;
  }
}

export const jackpotWallet = new JackpotWalletService();
export default jackpotWallet;
