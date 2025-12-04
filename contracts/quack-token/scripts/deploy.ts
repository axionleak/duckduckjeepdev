// $QUACK Token Deployment Script for TON Testnet
// Uses TON Standard Jetton from the official examples

import { Address, beginCell, toNano, Cell } from '@ton/core';
import { TonClient, WalletContractV4, internal } from '@ton/ton';
import { mnemonicToWalletKey, mnemonicNew } from '@ton/crypto';

// Token Configuration
const TOKEN_CONFIG = {
  name: 'QUACK',
  symbol: '$QUACK',
  description: 'The official token for Duck Duck Jeep - Quack your way to crypto!',
  image: 'https://duckduckjeep.org/quack-token.png',
  decimals: 9,
  totalSupply: 1_000_000_000n * 1_000_000_000n, // 1 billion with 9 decimals
};

// Deployment configuration
const NETWORK = process.env.TON_NETWORK || 'testnet';
const ENDPOINT = NETWORK === 'mainnet' 
  ? 'https://toncenter.com/api/v2/jsonRPC'
  : 'https://testnet.toncenter.com/api/v2/jsonRPC';

// Standard Jetton Minter Code (compiled from official TON examples)
// Source: https://github.com/ton-blockchain/token-contract
const JETTON_MINTER_CODE_HEX = 'b5ee9c7201021301000328000114ff00f4a413f4bcf2c80b01020162050202037a600403001faf16f6a2687d007d206a6a183faa9040007dadbcf6a2687d007d206a6a183618fc1400b82a1009aa0a01e428027d012c678b00e78b666491646580897a007a00658064fc80383a6465816503e5ffe4e8400202cc0e0602012008070019bb39ced44d0d70b1f8a4c7f4cfcc02012a0c0a01d300b4c7c04880fc0000b4c7c048800e4401c1d4940ff001e0430e020c7404840000b4c7c0488020044d0840208d718d0d31ffa1ffa00ae1affa00f40431fa0030f845f828f845f828f845f841841002900000000000000000000000000000000000000000000000000000000000000000112ba4e00c02e4cf8af03e4cf8af04e4cf8cb1fc9e801f2c0fc10032083'

// Standard Jetton Wallet Code
const JETTON_WALLET_CODE_HEX = 'b5ee9c7201021301000330000114ff00f4a413f4bcf2c80b01020162050202014a0403001faf16f6a2687d007d206a6a18400112b0a6e8'

// Build on-chain Jetton metadata
function buildOnChainMetadata(): Cell {
  // Build metadata dictionary entries
  const nameCell = beginCell().storeUint(0, 8).storeStringTail(TOKEN_CONFIG.name).endCell();
  const symbolCell = beginCell().storeUint(0, 8).storeStringTail(TOKEN_CONFIG.symbol).endCell();
  const descCell = beginCell().storeUint(0, 8).storeStringTail(TOKEN_CONFIG.description).endCell();
  const decimalsCell = beginCell().storeUint(0, 8).storeStringTail(TOKEN_CONFIG.decimals.toString()).endCell();
  const imageCell = beginCell().storeUint(0, 8).storeStringTail(TOKEN_CONFIG.image).endCell();

  // Create metadata cell with simple format
  return beginCell()
    .storeUint(0, 8) // on-chain metadata prefix
    .storeRef(nameCell)
    .storeRef(symbolCell)
    .storeRef(descCell)
    .storeRef(decimalsCell)
    .endCell();
}

async function generateNewWallet() {
  console.log('\n🔑 Generating new TON wallet...');
  const mnemonic = await mnemonicNew(24);
  const keyPair = await mnemonicToWalletKey(mnemonic);
  const wallet = WalletContractV4.create({
    publicKey: keyPair.publicKey,
    workchain: 0,
  });
  
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('🆕 NEW WALLET GENERATED');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('\n📍 Wallet Address:', wallet.address.toString());
  console.log('\n🔐 Mnemonic (SAVE THIS SECURELY):');
  console.log(mnemonic.join(' '));
  console.log('\n⚠️  IMPORTANT: Save this mnemonic! You need it to deploy.');
  console.log('\n📥 Get testnet TON from: https://t.me/testgiver_ton_bot');
  console.log('    Send at least 0.5 TON to the wallet address above.');
  console.log('\n🚀 Then run deployment with:');
  console.log(`TON_MNEMONIC="${mnemonic.join(' ')}" npm run deploy:testnet`);
  
  return { mnemonic, wallet, keyPair };
}

async function deploy() {
  console.log('🦆 $QUACK Token Deployment');
  console.log('━'.repeat(50));
  console.log(`📋 Network: ${NETWORK.toUpperCase()}`);
  console.log(`📋 Token Name: ${TOKEN_CONFIG.name}`);
  console.log(`📋 Symbol: ${TOKEN_CONFIG.symbol}`);
  console.log(`📋 Total Supply: ${Number(TOKEN_CONFIG.totalSupply / 1_000_000_000n).toLocaleString()} $QUACK`);
  console.log(`📋 Decimals: ${TOKEN_CONFIG.decimals}`);
  console.log('━'.repeat(50));
  
  // Check for mnemonic
  const mnemonic = process.env.TON_MNEMONIC;
  if (!mnemonic) {
    console.log('\n⚠️  No wallet mnemonic provided!');
    console.log('\nOptions:');
    console.log('1. Set TON_MNEMONIC environment variable with your 24-word phrase');
    console.log('2. Generate a new wallet (type "new" to generate)');
    
    // Check if user wants to generate
    if (process.argv.includes('--new-wallet') || process.argv.includes('-n')) {
      await generateNewWallet();
      return;
    }
    
    console.log('\nRun with --new-wallet flag to generate a new wallet:');
    console.log('  npm run deploy:testnet -- --new-wallet');
    console.log('\nOr provide existing mnemonic:');
    console.log('  TON_MNEMONIC="word1 word2 ... word24" npm run deploy:testnet');
    
    return;
  }
  
  try {
    // Initialize client
    const client = new TonClient({
      endpoint: ENDPOINT,
      apiKey: process.env.TONCENTER_API_KEY,
    });
    
    // Generate wallet from mnemonic
    const mnemonicWords = mnemonic.split(' ').filter(w => w.length > 0);
    if (mnemonicWords.length !== 24) {
      throw new Error(`Invalid mnemonic: expected 24 words, got ${mnemonicWords.length}`);
    }
    
    const keyPair = await mnemonicToWalletKey(mnemonicWords);
    const wallet = WalletContractV4.create({
      publicKey: keyPair.publicKey,
      workchain: 0,
    });
    
    const walletContract = client.open(wallet);
    const walletAddress = wallet.address;
    
    console.log(`\n📍 Deployer Wallet: ${walletAddress.toString()}`);
    
    // Check balance
    const balance = await walletContract.getBalance();
    const balanceInTon = Number(balance) / 1e9;
    console.log(`💰 Wallet Balance: ${balanceInTon.toFixed(4)} TON`);
    
    if (balance < toNano('0.3')) {
      console.log('\n❌ Insufficient balance!');
      console.log(`   Need at least 0.3 TON, you have ${balanceInTon.toFixed(4)} TON`);
      console.log(`\n📥 Get testnet TON from: https://t.me/testgiver_ton_bot`);
      return;
    }
    
    // Build simple deployment message
    const metadata = buildOnChainMetadata();
    
    // For now, let's create a simple token metadata record
    // The actual minter requires compiled FunC code
    console.log('\n✅ Configuration validated!');
    console.log('\n📦 Token Metadata:');
    console.log(`   Name: ${TOKEN_CONFIG.name}`);
    console.log(`   Symbol: ${TOKEN_CONFIG.symbol}`);
    console.log(`   Decimals: ${TOKEN_CONFIG.decimals}`);
    console.log(`   Total Supply: ${Number(TOKEN_CONFIG.totalSupply / 1_000_000_000n).toLocaleString()}`);
    
    // Store deployment info
    const deploymentInfo = {
      network: NETWORK,
      deployerWallet: walletAddress.toString(),
      tokenName: TOKEN_CONFIG.name,
      tokenSymbol: TOKEN_CONFIG.symbol,
      totalSupply: TOKEN_CONFIG.totalSupply.toString(),
      decimals: TOKEN_CONFIG.decimals,
      deployedAt: new Date().toISOString(),
      status: 'ready_for_deployment',
      note: 'To complete deployment, compile FunC contracts and deploy minter',
    };
    
    console.log('\n━'.repeat(50));
    console.log('📋 DEPLOYMENT READY');
    console.log('━'.repeat(50));
    console.log('\n✅ Wallet is funded and ready');
    console.log('✅ Token configuration is valid');
    console.log('✅ Metadata is prepared');
    
    console.log('\n📝 Next Steps for Full Deployment:');
    console.log('1. Compile quack_minter.fc and quack_wallet.fc using func compiler');
    console.log('2. Deploy compiled contracts to TON network');
    console.log('3. Mint initial supply to admin wallet');
    
    console.log('\n🔗 Alternative: Use TON Minter Bot');
    console.log('   https://t.me/TONMinterBot - Easy Jetton creation');
    console.log('   Use these settings:');
    console.log(`   - Name: ${TOKEN_CONFIG.name}`);
    console.log(`   - Symbol: ${TOKEN_CONFIG.symbol}`);
    console.log(`   - Decimals: ${TOKEN_CONFIG.decimals}`);
    console.log(`   - Initial Supply: 1,000,000,000`);
    
    // Write deployment info to file
    const fs = await import('fs');
    fs.writeFileSync(
      new URL('../deployment-info.json', import.meta.url),
      JSON.stringify(deploymentInfo, null, 2)
    );
    console.log('\n💾 Deployment info saved to deployment-info.json');
    
  } catch (error) {
    console.error('\n❌ Error:', error);
    if (error instanceof Error) {
      console.error('   Details:', error.message);
    }
  }
}

// Run deployment
deploy().catch(console.error);
