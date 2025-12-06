// Jackpot Wallet Service for Duck Duck Jeep
// Separate wallet that holds race entry fees (the pot)
// Payouts are made FROM this wallet to winners, conservation, and business

import { TonClient, WalletContractV4, internal, toNano, fromNano } from '@ton/ton';
import { mnemonicToPrivateKey } from '@ton/crypto';

const TON_MAINNET = 'https://toncenter.com/api/v2/jsonRPC';
const TON_TESTNET = 'https://testnet.toncenter.com/api/v2/jsonRPC';

const IS_MAINNET = process.env.TON_NETWORK === 'mainnet';
const TON_ENDPOINT = IS_MAINNET ? TON_MAINNET : TON_TESTNET;
const TON_API_KEY = process.env.TON_API_KEY || '';

interface TransferResult {
  success: boolean;
  txHash?: string;
  amount?: string;
  toAddress?: string;
  error?: string;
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

  // Distribute race winnings: 50% winner, 30% conservation, 20% business
  async distributeRacePot(
    winnerAddress: string,
    conservationAddress: string,
    businessAddress: string,
    totalPot: number,
    raceId: string
  ): Promise<{
    success: boolean;
    winnerResult?: TransferResult;
    conservationResult?: TransferResult;
    businessResult?: TransferResult;
    error?: string;
  }> {
    const winnerAmount = totalPot * 0.50;
    const conservationAmount = totalPot * 0.30;
    const businessAmount = totalPot * 0.20;

    console.log(`🏆 Distributing race ${raceId} pot: ${totalPot} TON`);
    console.log(`   Winner (50%): ${winnerAmount} TON → ${winnerAddress}`);
    console.log(`   Conservation (30%): ${conservationAmount} TON → ${conservationAddress}`);
    console.log(`   Business (20%): ${businessAmount} TON → ${businessAddress}`);

    // Check if we have enough balance
    const balance = await this.getBalance();
    const totalNeeded = winnerAmount + conservationAmount + businessAmount + 0.15; // 0.15 for 3 tx fees
    
    if (balance < totalNeeded) {
      return {
        success: false,
        error: `Insufficient jackpot balance. Have ${balance} TON, need ${totalNeeded} TON`
      };
    }

    // Send to winner
    const winnerResult = await this.sendTon(
      winnerAddress,
      winnerAmount,
      `🏆 Race Winner! You won ${winnerAmount.toFixed(4)} TON! 🦆`
    );

    // Send to conservation (even if winner fails, conservation should still receive)
    const conservationResult = await this.sendTon(
      conservationAddress,
      conservationAmount,
      `🌿 Duck Conservation Fund - Race #${raceId}`
    );

    // Send to business
    const businessResult = await this.sendTon(
      businessAddress,
      businessAmount,
      `💼 Duck Duck Jeep Revenue - Race #${raceId}`
    );

    const allSuccess = winnerResult.success && conservationResult.success && businessResult.success;

    return {
      success: allSuccess,
      winnerResult,
      conservationResult,
      businessResult,
      error: allSuccess ? undefined : 'One or more transfers failed'
    };
  }

  isEnabled(): boolean {
    return !!process.env.JACKPOT_WALLET_MNEMONIC || !!process.env.JACKPOT_WALLET_ADDRESS;
  }
}

export const jackpotWallet = new JackpotWalletService();
export default jackpotWallet;
