// TON Wallet Service for Instant Payouts
// Handles sending TON to lottery winners with LIVE price conversion
// Uses TONAPI (official TON ecosystem API) for pricing

import { TonClient, WalletContractV4, internal, toNano, fromNano } from '@ton/ton';
import { mnemonicToPrivateKey } from '@ton/crypto';

// TON API endpoints
const TON_MAINNET = 'https://toncenter.com/api/v2/jsonRPC';
const TON_TESTNET = 'https://testnet.toncenter.com/api/v2/jsonRPC';

// Use testnet for development, mainnet for production
const IS_MAINNET = process.env.TON_NETWORK === 'mainnet';
const TON_ENDPOINT = IS_MAINNET ? TON_MAINNET : TON_TESTNET;
const TON_API_KEY = process.env.TON_API_KEY || '';

// Telegram Stars fixed USD value (Telegram's official rate)
// 1 Star = $0.02 USD (fixed by Telegram)
const STAR_USD_VALUE = 0.02;

// Network transaction fee (deducted from winner's payout)
// ~0.005-0.01 TON for simple transfer, we use 0.01 to be safe
const NETWORK_FEE_TON = 0.01;

// Maximum retries for price fetch before failing
const MAX_PRICE_RETRIES = 3;
const RETRY_DELAY_MS = 2000; // 2 seconds between retries

// Price cache to avoid hitting API rate limits
interface PriceCache {
  tonUsdPrice: number;
  fetchedAt: number;
  source: 'tonapi';
}

let priceCache: PriceCache | null = null;
const CACHE_DURATION_MS = 60 * 1000; // Cache for 60 seconds

// Fetch live TON/USD price from TONAPI (official TON ecosystem API)
// Returns null if price cannot be fetched - DO NOT PAYOUT without valid price
async function fetchTonPrice(forceRefresh: boolean = false): Promise<PriceCache | null> {
  // Return cached price if still valid (unless force refresh requested)
  if (!forceRefresh && priceCache && Date.now() - priceCache.fetchedAt < CACHE_DURATION_MS) {
    return priceCache;
  }

  // Try multiple times before giving up
  for (let attempt = 1; attempt <= MAX_PRICE_RETRIES; attempt++) {
    try {
      console.log(`📈 Fetching TON price (attempt ${attempt}/${MAX_PRICE_RETRIES})${forceRefresh ? ' [FRESH FOR PAYOUT]' : ''}...`);
      
      // TONAPI - official TON ecosystem price API (free tier available)
      // Endpoint: GET /v2/rates?tokens=ton&currencies=usd
      const response = await fetch(
        'https://tonapi.io/v2/rates?tokens=ton&currencies=usd',
        { 
          headers: { 'Accept': 'application/json' },
          signal: AbortSignal.timeout(5000) // 5 second timeout
        }
      );

      if (!response.ok) {
        throw new Error(`TONAPI error: ${response.status}`);
      }

      const data = await response.json() as { rates?: { TON?: { prices?: { USD?: number } } } };
      // TONAPI response format: { rates: { TON: { prices: { USD: 6.12 } } } }
      const tonPrice = data?.rates?.TON?.prices?.USD;

      if (!tonPrice || typeof tonPrice !== 'number' || tonPrice <= 0) {
        throw new Error('Invalid price data from TONAPI');
      }

      priceCache = {
        tonUsdPrice: tonPrice,
        fetchedAt: Date.now(),
        source: 'tonapi'
      };

      console.log(`✅ TON price: $${tonPrice.toFixed(4)} USD (TONAPI)${forceRefresh ? ' [FRESH]' : ''}`);
      return priceCache;

    } catch (error: any) {
      console.error(`⚠️ Attempt ${attempt} failed:`, error.message);
      
      if (attempt < MAX_PRICE_RETRIES) {
        console.log(`   Retrying in ${RETRY_DELAY_MS / 1000} seconds...`);
        await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS));
      }
    }
  }

  // All retries failed - for payouts we NEVER use stale cache (forceRefresh=true)
  if (forceRefresh) {
    console.error('❌ CRITICAL: Cannot fetch fresh TON price for payout - BLOCKING TRANSACTION');
    return null;
  }

  // For non-payout requests, stale cache within 5 min is acceptable
  if (priceCache && Date.now() - priceCache.fetchedAt < 5 * 60 * 1000) {
    console.log(`⚠️ Using stale cache (${Math.round((Date.now() - priceCache.fetchedAt) / 1000)}s old): $${priceCache.tonUsdPrice.toFixed(2)} USD`);
    return priceCache;
  }

  // NO FALLBACK - return null to prevent payout with wrong price
  console.error('❌ CRITICAL: Cannot fetch TON price - payout will be blocked');
  return null;
}

// Fetch FRESH price for payouts - never uses cache
// This ensures we pay the exact current market rate
async function fetchFreshTonPriceForPayout(): Promise<PriceCache | null> {
  return fetchTonPrice(true);
}

// Convert Stars to TON using live price
// Winner pays the network fee (deducted from their winnings)
// Returns null if price cannot be fetched - BLOCKS PAYOUT
async function starsToTonLive(stars: number, forPayout: boolean = false): Promise<{ 
  tonAmount: number; 
  tonAmountAfterFee: number;
  networkFee: number;
  usdValue: number; 
  tonPrice: number; 
  source: string 
} | null> {
  // For payouts, ALWAYS fetch fresh price
  const price = forPayout ? await fetchFreshTonPriceForPayout() : await fetchTonPrice();
  
  // If we can't get the price, return null - DO NOT PAYOUT
  if (!price) {
    return null;
  }
  
  // Stars have fixed USD value ($0.02 each)
  const usdValue = stars * STAR_USD_VALUE;
  
  // Convert USD to TON at current price
  const tonAmount = usdValue / price.tonUsdPrice;
  
  // Deduct network fee from winner's payout (they pay the transfer cost)
  const tonAmountAfterFee = Math.max(0, tonAmount - NETWORK_FEE_TON);
  
  return {
    tonAmount,
    tonAmountAfterFee,
    networkFee: NETWORK_FEE_TON,
    usdValue,
    tonPrice: price.tonUsdPrice,
    source: price.source
  };
}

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

  // Convert Stars to TON with live price (async)
  // For display/estimates - uses cached price
  // Returns null if price cannot be fetched - BLOCKS PAYOUT
  async starsToTonWithPrice(stars: number): Promise<{ 
    tonAmount: number; 
    tonAmountAfterFee: number;
    networkFee: number;
    usdValue: number; 
    tonPrice: number; 
    source: string 
  } | null> {
    return starsToTonLive(stars, false); // Use cache for display
  }

  // Convert Stars to TON with FRESH price (for actual payouts)
  // ALWAYS fetches new price from TONAPI - never uses cache
  async starsToTonFreshForPayout(stars: number): Promise<{ 
    tonAmount: number; 
    tonAmountAfterFee: number;
    networkFee: number;
    usdValue: number; 
    tonPrice: number; 
    source: string 
  } | null> {
    return starsToTonLive(stars, true); // Force fresh price for payout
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

  // Send lottery winnings (converts Stars to TON with FRESH LIVE price)
  // Winner pays the network fee (~0.01 TON) - deducted from their winnings
  // BLOCKS PAYOUT if price cannot be fetched - protects the business
  // ALWAYS fetches fresh price from TONAPI at payout time
  async sendLotteryWinnings(
    toAddress: string,
    starsAmount: number,
    roundId: number
  ): Promise<TransferResult> {
    // Get FRESH price conversion (never cached) - this is real money!
    console.log(`💰 PAYOUT: Fetching FRESH TON price for Round #${roundId}...`);
    const conversion = await this.starsToTonFreshForPayout(starsAmount);
    
    // CRITICAL: If we can't get a valid price, DO NOT PAYOUT
    // This protects the business from sending wrong amounts
    if (!conversion) {
      console.error('❌ PAYOUT BLOCKED: Cannot fetch fresh TON price from TONAPI');
      console.error('   Round:', roundId);
      console.error('   Winner:', toAddress);
      console.error('   Stars:', starsAmount);
      console.error('   ACTION REQUIRED: Payout queued for auto-retry');
      return { 
        success: false, 
        error: 'Price fetch failed - payout blocked for safety. Will retry automatically.' 
      };
    }
    
    const comment = `🎰 Duck Lottery #${roundId} - Won ${starsAmount}⭐ ($${conversion.usdValue.toFixed(2)}) = ${conversion.tonAmountAfterFee.toFixed(4)} TON @ $${conversion.tonPrice.toFixed(4)}/TON`;
    
    console.log(`🎰 Sending lottery winnings (FRESH TONAPI PRICE):`);
    console.log(`   To: ${toAddress}`);
    console.log(`   Stars: ${starsAmount} ⭐`);
    console.log(`   USD Value: $${conversion.usdValue.toFixed(2)}`);
    console.log(`   TON Price: $${conversion.tonPrice.toFixed(4)} (${conversion.source} - FRESH)`);
    console.log(`   TON Gross: ${conversion.tonAmount.toFixed(9)}`);
    console.log(`   Network Fee: ${conversion.networkFee} TON (paid by winner)`);
    console.log(`   TON Net (sent): ${conversion.tonAmountAfterFee.toFixed(9)}`);
    
    // Send the net amount (after fee deduction) - we don't pay the fee, winner does
    return this.sendTon(toAddress, conversion.tonAmountAfterFee, comment);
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

// Export price fetching for API use
export const getTonPrice = fetchTonPrice;
export const convertStarsToTon = starsToTonLive;
export { STAR_USD_VALUE };

export default tonWallet;
