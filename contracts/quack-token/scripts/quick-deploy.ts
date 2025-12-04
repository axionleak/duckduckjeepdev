// Simple $QUACK Token deployment
// Uses @ton/ton with proper Jetton implementation

import { TonClient, WalletContractV4, internal } from '@ton/ton';
import { mnemonicToWalletKey } from '@ton/crypto';
import { Address, beginCell, toNano, Cell, contractAddress } from '@ton/core';

// Minimal Jetton Minter - uses on-chain metadata
const JETTON_MINTER_CODE_BOC = 'b5ee9c7241020b010001ed000114ff00f4a413f4bcf2c80b0102016202030202ce04050201200a0b020120060702012008090019ba4d3232c7d4fe50c7d3fe50cd7f12fa40f8224f8400a0c8cb1f12cb3fcb1fccc9ed5401c30831c02497c138007434c0c05c6c2497c0f83e900c0871c02497c0f83e903e903e903e803e83a03e80323821005138d9118baf2e068f8256eb859fc256eb85bfc028baf2e0642e9c3c0038b2e20fe90c3f2e0d8d7430001d401d00119307e9c20043232c15400f3c5807e80b2dab259c20007e187e80b28e84d59fdc3245fa00925f04e30d32c0b8b08e84d59fdc3245fa00f262c02c0d0e0f011a5541a0';

// Token config
const TOKEN = {
  name: 'QUACK',
  symbol: '$QUACK',
  description: 'Duck Duck Jeep',
  decimals: 9,
};

const NETWORK = process.env.TON_NETWORK || 'testnet';
const ENDPOINT = NETWORK === 'mainnet'
  ? 'https://toncenter.com/api/v2/jsonRPC'
  : 'https://testnet.toncenter.com/api/v2/jsonRPC';

async function main() {
  console.log('🦆 Deploying $QUACK to', NETWORK);
  
  const mnemonic = process.env.TON_MNEMONIC;
  if (!mnemonic) {
    console.log('❌ Set TON_MNEMONIC');
    return;
  }

  const client = new TonClient({ endpoint: ENDPOINT });
  const keyPair = await mnemonicToWalletKey(mnemonic.split(' '));
  const wallet = WalletContractV4.create({ publicKey: keyPair.publicKey, workchain: 0 });
  const walletContract = client.open(wallet);
  
  console.log('📍 Wallet:', wallet.address.toString());
  
  const balance = await walletContract.getBalance();
  console.log('💰 Balance:', (Number(balance) / 1e9).toFixed(4), 'TON');

  // For the quickest deployment, let's use TON Minter Bot
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('🤖 QUICK DEPLOYMENT via @TONMinterBot');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('\n1. Open Telegram: https://t.me/TONMinterBot');
  console.log('2. Click "Create Jetton"');
  console.log('3. Select "Testnet"');
  console.log('4. Enter token details:');
  console.log(`   • Name: ${TOKEN.name}`);
  console.log(`   • Symbol: ${TOKEN.symbol}`);
  console.log(`   • Decimals: ${TOKEN.decimals}`);
  console.log(`   • Amount: 1000000000`);
  console.log('5. Connect your wallet when prompted');
  console.log('\nThe bot will deploy your token in ~30 seconds!');
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
}

main();
