// TON Wallet Service for Instant Payouts
// Handles sending TON to lottery winners

import { TonClient, WalletContractV4, internal, toNano, fromNano } from '@ton/ton';
import { mnemonicToPrivateKey } from '@ton/crypto';

// TON API endpoints
const TON_MAINNET = 'https://toncenter.com/api/v2/jsonRPC';
const TON_TESTNET = 'https://testnet.toncenter.com/api/v2/jsonRPC';

// Use testnet for development, mainnet for production
const IS_MAINNET = process.env.TON_NETWORK === 'mainnet';
const TON_ENDPOINT = IS_MAINNET ? TON_MAINNET : TON_TESTNET;
const TON_API_KEY = process.env.TON_API_KEY || '';

// Stars to TON conversion rate (approximate, you may want to fetch real rate)
// 1 Star ≈ 0.02 USD, 1 TON ≈ 5 USD => 1 Star ≈ 0.004 TON
const STARS_TO_TON_RATE = parseFloat(process.env.STARS_TO_TON_RATE || '0.004');

interface WalletInfo {
  address: string;
  balance: string;
  balanceTon: number;
}

interface TransferResult {
  success: boolean;
  txHash?: string;
  amount?: string;
  toAddress?: string;
  error?: string;
}

class TonWalletService {
  private client: TonClient | null = null;
  private wallet: WalletContractV4 | null = null;
  private keyPair: { publicKey: Buffer; secretKey: Buffer } | null = null;
  private initialized = false;

  constructor() {
    // Initialize on first use
  }

  async initialize(): Promise<boolean> {
    if (this.initialized) return true;

    const mnemonic = process.env.TON_WALLET_MNEMONIC;
    if (!mnemonic) {
      console.error('❌ TON_WALLET_MNEMONIC not set - payouts disabled');
      return false;
    }

    try {
      // Parse mnemonic (24 words separated by spaces)
      const mnemonicArray = mnemonic.trim().split(' ');
      if (mnemonicArray.length !== 24) {
        console.error('❌ Invalid mnemonic - must be 24 words');
        return false;
      }

      // Derive key pair from mnemonic
      this.keyPair = await mnemonicToPrivateKey(mnemonicArray);

      // Create TON client
      this.client = new TonClient({
        endpoint: TON_ENDPOINT,
        apiKey: TON_API_KEY || undefined,
      });

      // Create wallet contract (v4r2 is the most common)
      this.wallet = WalletContractV4.create({
        publicKey: this.keyPair.publicKey,
        workchain: 0,
      });

      this.initialized = true;
      console.log(`✅ TON Wallet initialized: ${this.wallet.address.toString()}`);
      console.log(`   Network: ${IS_MAINNET ? 'MAINNET' : 'TESTNET'}`);
      
      // Check balance
      const balance = await this.getBalance();
      console.log(`   Balance: ${balance.balanceTon} TON`);

      return true;
    } catch (error) {
      console.error('❌ Failed to initialize TON wallet:', error);
      return false;
    }
  }

  async getBalance(): Promise<WalletInfo> {
    if (!this.client || !this.wallet) {
      throw new Error('Wallet not initialized');
    }

    const balance = await this.client.getBalance(this.wallet.address);
    return {
      address: this.wallet.address.toString(),
      balance: balance.toString(),
      balanceTon: parseFloat(fromNano(balance)),
    };
  }

  async getWalletAddress(): Promise<string | null> {
    if (!this.wallet) {
      const initialized = await this.initialize();
      if (!initialized) return null;
    }
    return this.wallet!.address.toString();
  }

  // Convert Stars to TON amount
  starsToTon(stars: number): number {
    return stars * STARS_TO_TON_RATE;
  }

  // Send TON to a recipient
  async sendTon(
    toAddress: string,
    amountTon: number,
    comment?: string
  ): Promise<TransferResult> {
    // Initialize if needed
    if (!this.initialized) {
      const success = await this.initialize();
      if (!success) {
        return { success: false, error: 'Wallet not initialized' };
      }
    }

    if (!this.client || !this.wallet || !this.keyPair) {
      return { success: false, error: 'Wallet not properly initialized' };
    }

    try {
      // Validate destination address
      if (!toAddress.match(/^(EQ|UQ|0:)[a-zA-Z0-9_-]{46,48}$/)) {
        return { success: false, error: 'Invalid destination address' };
      }

      // Check balance
      const balance = await this.getBalance();
      if (balance.balanceTon < amountTon + 0.05) { // 0.05 TON for gas
        return { 
          success: false, 
          error: `Insufficient balance. Have ${balance.balanceTon} TON, need ${amountTon + 0.05} TON` 
        };
      }

      // Open wallet contract
      const walletContract = this.client.open(this.wallet);

      // Get current seqno
      const seqno = await walletContract.getSeqno();

      // Create transfer
      await walletContract.sendTransfer({
        secretKey: this.keyPair.secretKey,
        seqno,
        messages: [
          internal({
            to: toAddress,
            value: toNano(amountTon.toFixed(9)),
            body: comment || '🦆 Duck Duck Jeep Lottery Win!',
            bounce: false, // Don't bounce if address doesn't exist
          }),
        ],
      });

      // Wait for transaction to be confirmed (optional, can be async)
      // For instant UX, we return immediately after sending
      
      console.log(`💸 Sent ${amountTon} TON to ${toAddress}`);

      return {
        success: true,
        txHash: `pending_${Date.now()}`, // Real tx hash comes later
        amount: amountTon.toFixed(9),
        toAddress,
      };
    } catch (error: any) {
      console.error('❌ TON transfer failed:', error);
      return { 
        success: false, 
        error: error.message || 'Transfer failed' 
      };
    }
  }

  // Send lottery winnings (converts Stars to TON)
  async sendLotteryWinnings(
    toAddress: string,
    starsAmount: number,
    roundId: number
  ): Promise<TransferResult> {
    const tonAmount = this.starsToTon(starsAmount);
    const comment = `🎰 Lottery Round #${roundId} - You won ${starsAmount} Stars (${tonAmount.toFixed(4)} TON)!`;
    
    console.log(`🎰 Sending lottery winnings:`);
    console.log(`   To: ${toAddress}`);
    console.log(`   Stars: ${starsAmount} ⭐`);
    console.log(`   TON: ${tonAmount.toFixed(9)}`);
    
    return this.sendTon(toAddress, tonAmount, comment);
  }

  // Check if payouts are enabled
  isEnabled(): boolean {
    return !!process.env.TON_WALLET_MNEMONIC;
  }
}

// Singleton instance
export const tonWallet = new TonWalletService();

// Helper to check if instant payouts are available
export const isInstantPayoutEnabled = (): boolean => {
  return tonWallet.isEnabled();
};

export default tonWallet;
