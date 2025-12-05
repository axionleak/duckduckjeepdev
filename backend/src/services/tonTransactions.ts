// Duck Duck Jeep - TON Transaction Service
// Uses TxTracer for payment verification and transaction monitoring
// Supports batch payouts and real-time monitoring

import { TonClient, Address, fromNano, toNano, internal, WalletContractV4 } from '@ton/ton';
import { mnemonicToPrivateKey } from '@ton/crypto';

// Note: TxTracer types - we'll use any for now since the types are complex
// import { retrace, retraceBaseTx } from 'txtracer-core';

// TON API endpoints
const TON_MAINNET = 'https://toncenter.com/api/v2/jsonRPC';
const TON_TESTNET = 'https://testnet.toncenter.com/api/v2/jsonRPC';

const IS_TESTNET = process.env.TON_NETWORK !== 'mainnet';
const TON_ENDPOINT = IS_TESTNET ? TON_TESTNET : TON_MAINNET;

interface PaymentVerification {
  verified: boolean;
  amount: number;
  sender: string;
  timestamp: number;
  txHash: string;
  error?: string;
}

interface BatchPayout {
  recipient: string;
  amount: number; // in TON
  comment?: string;
}

interface BatchPayoutResult {
  success: boolean;
  txHash?: string;
  totalSent: number;
  recipientCount: number;
  error?: string;
}

interface TransactionMonitor {
  address: string;
  callback: (tx: any) => void;
  minAmount?: number;
}

class TonTransactionService {
  private client: TonClient;
  private wallet: WalletContractV4 | null = null;
  private keyPair: { publicKey: Buffer; secretKey: Buffer } | null = null;
  private monitors: Map<string, TransactionMonitor> = new Map();
  private lastCheckedLt: Map<string, bigint> = new Map();
  private monitorInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.client = new TonClient({
      endpoint: TON_ENDPOINT,
      apiKey: process.env.TON_API_KEY || undefined,
    });
    
    this.initializeWallet().catch(console.error);
  }

  private async initializeWallet(): Promise<boolean> {
    const mnemonic = process.env.TON_WALLET_MNEMONIC;
    if (!mnemonic) {
      console.log('⚠️ TON_WALLET_MNEMONIC not set - batch payouts disabled');
      return false;
    }

    try {
      const mnemonicArray = mnemonic.trim().split(' ');
      if (mnemonicArray.length !== 24) {
        console.error('❌ Invalid mnemonic - must be 24 words');
        return false;
      }

      this.keyPair = await mnemonicToPrivateKey(mnemonicArray);
      this.wallet = WalletContractV4.create({
        publicKey: this.keyPair.publicKey,
        workchain: 0,
      });

      console.log(`✅ TON Transaction Service initialized`);
      console.log(`   Wallet: ${this.wallet.address.toString()}`);
      console.log(`   Network: ${IS_TESTNET ? 'TESTNET' : 'MAINNET'}`);
      
      return true;
    } catch (error) {
      console.error('❌ Failed to initialize wallet:', error);
      return false;
    }
  }

  // ============================================
  // PAYMENT VERIFICATION using TON Client
  // ============================================
  
  /**
   * Verify a TON payment by checking recent transactions
   * @param txHash - Transaction hash to verify (or empty to search by sender/amount)
   * @param expectedAmount - Expected amount in TON
   * @param expectedSender - Expected sender address (optional)
   */
  async verifyPayment(
    txHash: string,
    expectedAmount: number,
    expectedSender?: string
  ): Promise<PaymentVerification> {
    try {
      console.log(`🔍 Verifying payment: ${txHash || 'by amount/sender'}`);
      
      if (!this.wallet) {
        return {
          verified: false,
          amount: 0,
          sender: '',
          timestamp: 0,
          txHash,
          error: 'Wallet not initialized'
        };
      }

      // Get recent transactions to our wallet
      const transactions = await this.client.getTransactions(this.wallet.address, {
        limit: 50,
      });

      // If we have a specific txHash, look for it
      if (txHash) {
        const targetHash = txHash.toLowerCase();
        
        for (const tx of transactions) {
          const hash = tx.hash().toString('hex').toLowerCase();
          
          if (hash === targetHash || hash.includes(targetHash) || targetHash.includes(hash)) {
            const inMsg = tx.inMessage;
            if (inMsg && inMsg.info.type === 'internal') {
              const amount = parseFloat(fromNano(inMsg.info.value.coins));
              const sender = inMsg.info.src?.toString() || '';
              
              // Verify amount matches (with 1% tolerance for fees)
              const amountMatches = amount >= expectedAmount * 0.99;
              
              // Verify sender if specified
              const senderMatches = !expectedSender || 
                sender.toLowerCase().includes(expectedSender.toLowerCase().slice(-20));

              const verified = amountMatches && senderMatches;

              console.log(`   Found TX: ${hash}`);
              console.log(`   Amount: ${amount} TON (expected: ${expectedAmount})`);
              console.log(`   Sender: ${sender}`);
              console.log(`   Verified: ${verified}`);

              return {
                verified,
                amount,
                sender,
                timestamp: tx.now,
                txHash: hash,
                error: verified ? undefined : 'Amount or sender mismatch'
              };
            }
          }
        }

        // Transaction not found by hash - might not be confirmed yet
        console.log(`   Transaction ${txHash} not found yet`);
        return {
          verified: false,
          amount: 0,
          sender: '',
          timestamp: 0,
          txHash,
          error: 'Transaction not found - may still be pending'
        };
      }

      // If no txHash provided, search by sender and amount
      if (expectedSender) {
        const senderLower = expectedSender.toLowerCase();
        
        for (const tx of transactions) {
          const inMsg = tx.inMessage;
          if (inMsg && inMsg.info.type === 'internal') {
            const amount = parseFloat(fromNano(inMsg.info.value.coins));
            const sender = inMsg.info.src?.toString() || '';
            
            // Check if sender matches (last 20 chars for address variations)
            const senderMatches = sender.toLowerCase().includes(senderLower.slice(-20));
            const amountMatches = Math.abs(amount - expectedAmount) < expectedAmount * 0.02;
            
            // Check if transaction is recent (within last 10 minutes)
            const isRecent = (Date.now() / 1000 - tx.now) < 600;

            if (senderMatches && amountMatches && isRecent) {
              const hash = tx.hash().toString('hex');
              console.log(`   Found matching TX: ${hash}`);
              console.log(`   Amount: ${amount} TON`);
              console.log(`   Sender: ${sender}`);

              return {
                verified: true,
                amount,
                sender,
                timestamp: tx.now,
                txHash: hash
              };
            }
          }
        }
      }

      return {
        verified: false,
        amount: 0,
        sender: expectedSender || '',
        timestamp: 0,
        txHash,
        error: 'No matching transaction found'
      };

    } catch (error: any) {
      console.error('Payment verification error:', error);
      return {
        verified: false,
        amount: 0,
        sender: '',
        timestamp: 0,
        txHash,
        error: error.message || 'Verification failed'
      };
    }
  }

  /**
   * Verify a race entry payment
   * @param txHash - Transaction hash
   * @param entryFee - Expected entry fee in TON
   * @param senderTelegramId - Telegram ID for logging
   */
  async verifyRaceEntry(
    txHash: string,
    entryFee: number,
    senderTelegramId: string
  ): Promise<PaymentVerification> {
    const walletAddress = this.wallet?.address.toString();
    
    console.log(`🏎️ Verifying race entry from ${senderTelegramId}`);
    console.log(`   Expected fee: ${entryFee} TON`);
    console.log(`   TX Hash: ${txHash}`);
    
    const result = await this.verifyPayment(txHash, entryFee, walletAddress);
    
    if (result.verified) {
      console.log(`   ✅ Race entry verified!`);
    } else {
      console.log(`   ❌ Race entry failed: ${result.error}`);
    }
    
    return result;
  }

  // ============================================
  // BATCH PAYOUTS - Send to multiple winners at once
  // ============================================

  /**
   * Send TON to multiple recipients in a single transaction
   * More gas efficient than individual transfers
   * @param payouts - Array of recipients and amounts
   */
  async batchPayout(payouts: BatchPayout[]): Promise<BatchPayoutResult> {
    if (!this.wallet || !this.keyPair) {
      return {
        success: false,
        totalSent: 0,
        recipientCount: 0,
        error: 'Wallet not initialized'
      };
    }

    if (payouts.length === 0) {
      return {
        success: false,
        totalSent: 0,
        recipientCount: 0,
        error: 'No payouts specified'
      };
    }

    try {
      console.log(`💸 Processing batch payout to ${payouts.length} recipients`);
      
      // Calculate total
      const totalAmount = payouts.reduce((sum, p) => sum + p.amount, 0);
      console.log(`   Total: ${totalAmount} TON`);

      // Check balance
      const balance = await this.client.getBalance(this.wallet.address);
      const balanceTon = parseFloat(fromNano(balance));
      
      if (balanceTon < totalAmount + 0.1) { // +0.1 for fees
        return {
          success: false,
          totalSent: 0,
          recipientCount: payouts.length,
          error: `Insufficient balance: ${balanceTon} TON (need ${totalAmount + 0.1})`
        };
      }

      // Get wallet contract and seqno
      const contract = this.client.open(this.wallet);
      const seqno = await contract.getSeqno();

      // Build batch message (up to 4 messages per transaction in V4)
      // For more, we'd need to split into multiple transactions
      const messages = payouts.slice(0, 4).map(payout => 
        internal({
          to: Address.parse(payout.recipient),
          value: toNano(payout.amount.toString()),
          body: payout.comment || '🦆 Duck Duck Jeep Prize!',
          bounce: false,
        })
      );

      // Send transaction
      await contract.sendTransfer({
        secretKey: this.keyPair.secretKey,
        seqno,
        messages,
      });

      console.log(`   ✅ Batch payout sent!`);

      // If more than 4 payouts, recursively send the rest
      if (payouts.length > 4) {
        console.log(`   Sending remaining ${payouts.length - 4} payouts...`);
        // Wait a bit for the first transaction to process
        await new Promise(resolve => setTimeout(resolve, 5000));
        const remaining = await this.batchPayout(payouts.slice(4));
        
        return {
          success: remaining.success,
          totalSent: totalAmount,
          recipientCount: payouts.length,
          txHash: 'batch_transaction',
        };
      }

      return {
        success: true,
        totalSent: totalAmount,
        recipientCount: payouts.length,
        txHash: 'batch_transaction',
      };

    } catch (error: any) {
      console.error('Batch payout error:', error);
      return {
        success: false,
        totalSent: 0,
        recipientCount: payouts.length,
        error: error.message || 'Batch payout failed'
      };
    }
  }

  /**
   * Pay race winners (optimized batch payout)
   * @param winners - Array of {telegramId, walletAddress, prize}
   */
  async payRaceWinners(winners: Array<{
    telegramId: string;
    walletAddress: string;
    prize: number;
    position: number;
  }>): Promise<BatchPayoutResult> {
    console.log(`🏆 Paying ${winners.length} race winners`);
    
    const payouts: BatchPayout[] = winners.map(w => ({
      recipient: w.walletAddress,
      amount: w.prize,
      comment: `🏎️ Race Prize #${w.position}! 🦆`
    }));

    return this.batchPayout(payouts);
  }

  // ============================================
  // REAL-TIME TRANSACTION MONITORING
  // ============================================

  /**
   * Start monitoring an address for incoming transactions
   * @param address - Address to monitor
   * @param callback - Function to call when transaction detected
   * @param minAmount - Minimum amount to trigger callback (optional)
   */
  startMonitoring(
    address: string,
    callback: (tx: any) => void,
    minAmount?: number
  ): string {
    const monitorId = `monitor_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    
    this.monitors.set(monitorId, {
      address,
      callback,
      minAmount
    });

    console.log(`👀 Started monitoring ${address}`);
    console.log(`   Monitor ID: ${monitorId}`);
    if (minAmount) console.log(`   Min amount: ${minAmount} TON`);

    // Start the polling interval if not already running
    if (!this.monitorInterval) {
      this.startPolling();
    }

    return monitorId;
  }

  /**
   * Stop monitoring a specific address
   * @param monitorId - ID returned from startMonitoring
   */
  stopMonitoring(monitorId: string): boolean {
    const removed = this.monitors.delete(monitorId);
    
    if (removed) {
      console.log(`🛑 Stopped monitoring: ${monitorId}`);
    }

    // Stop polling if no more monitors
    if (this.monitors.size === 0 && this.monitorInterval) {
      clearInterval(this.monitorInterval);
      this.monitorInterval = null;
      console.log(`🛑 All monitors stopped, polling disabled`);
    }

    return removed;
  }

  private startPolling() {
    console.log(`📡 Starting transaction polling (every 5s)`);
    
    this.monitorInterval = setInterval(async () => {
      for (const [id, monitor] of this.monitors.entries()) {
        try {
          await this.checkForNewTransactions(id, monitor);
        } catch (error) {
          console.error(`Monitor ${id} error:`, error);
        }
      }
    }, 5000); // Check every 5 seconds
  }

  private async checkForNewTransactions(
    monitorId: string,
    monitor: TransactionMonitor
  ) {
    try {
      const address = Address.parse(monitor.address);
      
      // Get latest transactions
      const transactions = await this.client.getTransactions(address, {
        limit: 10,
      });

      if (transactions.length === 0) return;

      // Get the last checked lt for this monitor
      const lastLt = this.lastCheckedLt.get(monitorId) || 0n;
      
      // Process new transactions
      for (const tx of transactions) {
        if (tx.lt <= lastLt) continue; // Already processed

        // Check if it's an incoming transaction with value
        const inMsg = tx.inMessage;
        if (!inMsg || inMsg.info.type !== 'internal') continue;

        const value = parseFloat(fromNano(inMsg.info.value.coins));
        
        // Check minimum amount filter
        if (monitor.minAmount && value < monitor.minAmount) continue;

        console.log(`📥 New transaction detected!`);
        console.log(`   Amount: ${value} TON`);
        console.log(`   From: ${inMsg.info.src?.toString()}`);

        // Call the callback
        monitor.callback({
          lt: tx.lt.toString(),
          hash: tx.hash().toString('hex'),
          amount: value,
          sender: inMsg.info.src?.toString() || '',
          timestamp: tx.now,
        });
      }

      // Update last checked lt
      if (transactions.length > 0) {
        this.lastCheckedLt.set(monitorId, transactions[0].lt);
      }

    } catch (error) {
      console.error(`Error checking transactions for ${monitor.address}:`, error);
    }
  }

  /**
   * Monitor race wallet for incoming entry payments
   * @param onPayment - Callback when payment received
   * @param entryFee - Expected entry fee (for filtering)
   */
  monitorRacePayments(
    onPayment: (payment: {
      amount: number;
      sender: string;
      txHash: string;
      timestamp: number;
    }) => void,
    entryFee?: number
  ): string {
    if (!this.wallet) {
      console.error('Cannot monitor - wallet not initialized');
      return '';
    }

    return this.startMonitoring(
      this.wallet.address.toString(),
      (tx) => {
        onPayment({
          amount: tx.amount,
          sender: tx.sender,
          txHash: tx.hash,
          timestamp: tx.timestamp,
        });
      },
      entryFee ? entryFee * 0.99 : undefined // 1% tolerance
    );
  }

  // ============================================
  // UTILITY METHODS
  // ============================================

  /**
   * Get wallet address
   */
  getWalletAddress(): string | null {
    return this.wallet?.address.toString() || null;
  }

  /**
   * Get wallet balance
   */
  async getBalance(): Promise<number> {
    if (!this.wallet) return 0;
    const balance = await this.client.getBalance(this.wallet.address);
    return parseFloat(fromNano(balance));
  }

  /**
   * Check if wallet is initialized
   */
  isInitialized(): boolean {
    return this.wallet !== null && this.keyPair !== null;
  }
}

// Export singleton instance
const tonTransactions = new TonTransactionService();
export default tonTransactions;

export type { PaymentVerification, BatchPayout, BatchPayoutResult };
