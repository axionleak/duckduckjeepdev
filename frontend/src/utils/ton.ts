// Duck Duck Jeep - TON Wallet Integration

import { TonConnectUI, THEME } from '@tonconnect/ui-react';

// TON Connect manifest URL (needs to be hosted publicly)
export const MANIFEST_URL = 'https://duckduckjeep.game/tonconnect-manifest.json';

// Contract addresses (these would be deployed contracts)
export const CONTRACTS = {
  QUACK_JETTON: 'EQ...', // $QUACK Jetton master contract
  NFT_COLLECTION: 'EQ...', // Duck NFT collection
  STAKING: 'EQ...', // Staking contract
};

// TON amounts in nanoTON (1 TON = 1,000,000,000 nanoTON)
export const TON_AMOUNTS = {
  MIN_TRANSACTION: 50_000_000n, // 0.05 TON
  GAS_FEE: 10_000_000n, // 0.01 TON
};

// Create TonConnect UI instance
export function createTonConnectUI(): TonConnectUI {
  return new TonConnectUI({
    manifestUrl: MANIFEST_URL,
    uiPreferences: {
      theme: THEME.DARK,
    },
  });
}

// Format TON balance
export function formatTON(nanoTon: bigint | number): string {
  const value = typeof nanoTon === 'number' ? BigInt(nanoTon) : nanoTon;
  const ton = Number(value) / 1_000_000_000;
  return ton.toFixed(4);
}

// Format $QUACK balance
export function formatQUACK(amount: number): string {
  if (amount >= 1_000_000_000) {
    return `${(amount / 1_000_000_000).toFixed(2)}B`;
  }
  if (amount >= 1_000_000) {
    return `${(amount / 1_000_000).toFixed(2)}M`;
  }
  if (amount >= 1_000) {
    return `${(amount / 1_000).toFixed(2)}K`;
  }
  return amount.toFixed(0);
}

// Build Jetton transfer payload
export function buildJettonTransferPayload(
  to: string,
  amount: bigint,
  forwardPayload?: string
): any {
  // This would use @ton/core to build the actual cell payload
  // Simplified for now
  return {
    to,
    amount: amount.toString(),
    forwardPayload,
  };
}

// Transaction types
export interface WalletTransaction {
  to: string;
  value: string;
  body?: string;
}

// Send TON transaction
export async function sendTonTransaction(
  tonConnectUI: TonConnectUI,
  transactions: WalletTransaction[]
): Promise<{ success: boolean; hash?: string; error?: string }> {
  try {
    const result = await tonConnectUI.sendTransaction({
      validUntil: Math.floor(Date.now() / 1000) + 600, // 10 minutes
      messages: transactions.map((tx) => ({
        address: tx.to,
        amount: tx.value,
        payload: tx.body,
      })),
    });

    return {
      success: true,
      hash: result.boc,
    };
  } catch (error: any) {
    console.error('Transaction error:', error);
    return {
      success: false,
      error: error.message || 'Transaction failed',
    };
  }
}

// Purchase item with TON
export async function purchaseWithTON(
  tonConnectUI: TonConnectUI,
  priceNanoTon: bigint,
  itemType: string,
  itemId: string
): Promise<{ success: boolean; hash?: string; error?: string }> {
  // In production, this would call a backend endpoint to get the
  // contract address and exact payload for the purchase
  const purchaseAddress = CONTRACTS.QUACK_JETTON; // Would be actual contract

  return sendTonTransaction(tonConnectUI, [
    {
      to: purchaseAddress,
      value: priceNanoTon.toString(),
      body: JSON.stringify({ itemType, itemId }),
    },
  ]);
}

// API URL for backend
const API_URL = import.meta.env.VITE_API_URL || 'https://duckduckjeep-api-8e2278289f0b.herokuapp.com';

// Airdrop claim - records claim in backend with wallet address
export async function claimAirdrop(
  tonConnectUI: TonConnectUI,
  telegramId: string,
  phase: number = 1
): Promise<{ success: boolean; claimed?: number; error?: string }> {
  if (!tonConnectUI.connected) {
    return { success: false, error: 'Wallet not connected' };
  }

  const walletAddress = tonConnectUI.wallet?.account?.address;
  if (!walletAddress) {
    return { success: false, error: 'Could not get wallet address' };
  }

  try {
    const response = await fetch(`${API_URL}/api/airdrop/claim`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        telegramId,
        phase,
        walletAddress,
      }),
    });

    const data = await response.json();

    if (data.success) {
      return {
        success: true,
        claimed: data.claimed,
      };
    } else {
      return {
        success: false,
        error: data.error || 'Claim failed',
      };
    }
  } catch (error: any) {
    console.error('Airdrop claim error:', error);
    return {
      success: false,
      error: error.message || 'Network error',
    };
  }
}

// Get wallet info
export function getWalletInfo(tonConnectUI: TonConnectUI) {
  if (!tonConnectUI.connected || !tonConnectUI.wallet) {
    return null;
  }

  return {
    address: tonConnectUI.wallet.account.address,
    chain: tonConnectUI.wallet.account.chain,
    name: 'name' in tonConnectUI.wallet ? tonConnectUI.wallet.name : 'Unknown',
  };
}

// Disconnect wallet
export async function disconnectWallet(tonConnectUI: TonConnectUI) {
  await tonConnectUI.disconnect();
}

export default {
  createTonConnectUI,
  formatTON,
  formatQUACK,
  sendTonTransaction,
  purchaseWithTON,
  claimAirdrop,
  getWalletInfo,
  disconnectWallet,
};
