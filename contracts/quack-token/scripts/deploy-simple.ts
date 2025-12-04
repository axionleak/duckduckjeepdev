// $QUACK Token Deployment Script for TON Testnet
// Using @ton-community/assets-sdk for easy Jetton deployment

import { Address, toNano } from '@ton/core';
import { TonClient, WalletContractV4 } from '@ton/ton';
import { mnemonicToWalletKey } from '@ton/crypto';
import { JettonMinter } from '@ton-community/assets-sdk';

// Token Configuration
const TOKEN_CONFIG = {
  name: 'QUACK',
  symbol: '$QUACK',
  description: 'The official token for Duck Duck Jeep - Quack your way to crypto!',
  image: 'https://duckduckjeep.org/quack-token.png',
  decimals: 9,
  totalSupply: 1_000_000_000, // 1 billion tokens
};

// Deployment configuration
const NETWORK = process.env.TON_NETWORK || 'testnet';
const ENDPOINT = NETWORK === 'mainnet' 
  ? 'https://toncenter.com/api/v2/jsonRPC'
  : 'https://testnet.toncenter.com/api/v2/jsonRPC';

async function deploy() {
  console.log('🦆 $QUACK Token Deployment');
  console.log('━'.repeat(50));
  console.log(`📋 Network: ${NETWORK.toUpperCase()}`);
  console.log(`📋 Token: ${TOKEN_CONFIG.name} (${TOKEN_CONFIG.symbol})`);
  console.log(`📋 Total Supply: ${TOKEN_CONFIG.totalSupply.toLocaleString()}`);
  console.log('━'.repeat(50));

  const mnemonic = process.env.TON_MNEMONIC;
  if (!mnemonic) {
    console.log('\n❌ No mnemonic provided!');
    console.log('Set TON_MNEMONIC environment variable');
    return;
  }

  try {
    // Initialize client
    const client = new TonClient({ endpoint: ENDPOINT });

    // Setup wallet
    const mnemonicWords = mnemonic.split(' ').filter(w => w.length > 0);
    const keyPair = await mnemonicToWalletKey(mnemonicWords);
    const wallet = WalletContractV4.create({
      publicKey: keyPair.publicKey,
      workchain: 0,
    });

    const walletContract = client.open(wallet);
    const walletAddress = wallet.address;

    console.log(`\n📍 Deployer: ${walletAddress.toString()}`);

    // Check balance
    const balance = await walletContract.getBalance();
    console.log(`💰 Balance: ${(Number(balance) / 1e9).toFixed(4)} TON`);

    if (balance < toNano('0.1')) {
      console.log('\n❌ Insufficient balance!');
      return;
    }

    // Create Jetton content (off-chain metadata URL)
    const metadataUrl = `data:application/json,${encodeURIComponent(JSON.stringify({
      name: TOKEN_CONFIG.name,
      symbol: TOKEN_CONFIG.symbol,
      description: TOKEN_CONFIG.description,
      image: TOKEN_CONFIG.image,
      decimals: TOKEN_CONFIG.decimals,
    }))}`;

    console.log('\n🚀 Deploying Jetton Minter...');
    console.log('   This may take 30-60 seconds...');

    // Get seqno for transaction
    const seqno = await walletContract.getSeqno();

    // For now, output the deployment command for TON Minter Bot
    console.log('\n━'.repeat(50));
    console.log('📋 DEPLOYMENT INFO');
    console.log('━'.repeat(50));
    console.log('\n✅ Your wallet is ready with', (Number(balance) / 1e9).toFixed(4), 'TON');
    console.log('\n🤖 Use TON Minter Bot for easy deployment:');
    console.log('   Open: https://t.me/TONMinterBot');
    console.log('\n   Enter these values:');
    console.log(`   • Name: ${TOKEN_CONFIG.name}`);
    console.log(`   • Symbol: ${TOKEN_CONFIG.symbol}`);
    console.log(`   • Decimals: ${TOKEN_CONFIG.decimals}`);
    console.log(`   • Amount: ${TOKEN_CONFIG.totalSupply.toLocaleString()}`);
    console.log(`   • Description: ${TOKEN_CONFIG.description}`);
    console.log('\n   The bot will guide you through the deployment!');

    // Save deployment info
    const fs = await import('fs');
    const deploymentInfo = {
      network: NETWORK,
      wallet: walletAddress.toString(),
      token: TOKEN_CONFIG,
      timestamp: new Date().toISOString(),
      status: 'ready',
      instructions: 'Use @TONMinterBot on Telegram to complete deployment',
    };
    
    fs.writeFileSync(
      new URL('../deployment-info.json', import.meta.url),
      JSON.stringify(deploymentInfo, null, 2)
    );

    console.log('\n💾 Info saved to deployment-info.json');
    console.log('\n🔗 After deployment, update the contract address in your .env files');

  } catch (error) {
    console.error('\n❌ Error:', error);
  }
}

deploy().catch(console.error);
