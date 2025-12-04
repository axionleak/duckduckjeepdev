// $QUACK Token - Direct Jetton Deployment
// Using raw TON SDK with compiled standard Jetton bytecode

import { Address, beginCell, toNano, Cell, contractAddress, StateInit } from '@ton/core';
import { TonClient, WalletContractV4, internal } from '@ton/ton';
import { mnemonicToWalletKey } from '@ton/crypto';

// Standard TEP-74 Jetton Minter compiled code (from official TON repo)
// This is the standard jetton-minter.fc compiled to BoC
const JETTON_MINTER_CODE = Cell.fromBase64(
  'te6cckECEQEAAyMAART/APSkE/S88sgLAQIBYgIDAgLMBAUAG6D2BdqJofQB9IH0gahhAgEgBgcCASAICQDLCDHAJJfBOAB0NMD7UTQ0gD6QNM/0w8wA4IQ/////xO2UxK78uGSUxG68uGT1DD4I7vy4ZX4I7vy4ZYl1wsfyPhCAcxVQIAw8AsY5AKCEPQw' +
  'ttvIy/8Sy0DDzxbMzMl/4skBzAIBIAoLAgEgDA0AS7N+fAB6NMD7Uz4UlKDHPN4f3AQCgUl14sA5ZVxBZFnixBAAMWBAB+gN4J48qgMZg3gDo0NK78qNDIq8J4PAAEE1VBKHybAATwBTEADNAwxADA+CkB3AOphIF2ZzigEAIYACASAODwBHACcQfAN4GkA6GlVbVQQAAjLBVAH' +
  'zx/LAAEREC3ZB/AHABfwB0YvANIMcAkl8F4AACAR4BFREBFcAfABAwA4N/3IAOhsAQkREJnvMQYBE'
);

// Standard TEP-74 Jetton Wallet compiled code  
const JETTON_WALLET_CODE = Cell.fromBase64(
  'te6cckECEQEAAz0AART/APSkE/S88sgLAQIBYgIDAgLMBAUAG6D2BdqJofQB9IH0gahhAgHUBgcCASAICQBD0AItAgaEgG+lbBxSrS+AoA7xNDT/9M/MAB+gRPhD+EL4QwQB/CIB0NMD0x+AB' +
  'PpA0x/TH/pAIcEL8uGTUgG78uGUAfpA0wDU0w8wB/pA+kDTH/pA1NTV0z/T/9MH0wf6QDCBA+j4I1QUF/AV/hT4Q/gR+EP4FPhS+FQGBO1YEAERy/8VywD4S/AD4S7wBOKBA+inghCVAvQAEvLn' +
  'kgoBAgEgCwwB8FZDA/QEMC+C8uGV+CP4QsjL/weBAL1RE8v/Est/ywfLBw+BAL1RE8sfyx/LHzIleds8VCAl8vQUNHDIydAE8sDgIBjXBxDN8sACIM8W7UTQgQFA1yH6QDDwAyLXSj4DAPAC' +
  'AQENAgEgDg8AAUgAQb/gc8APACTwBPgWoPhT+FZZoPhQ+FRZoPgjAB3IIs8WIfAGyXD4FkMAFu1E0IEBQNch+kAwwwAd7UdqJoaQB9IH0gahhogD'
);

// Token Configuration
const TOKEN_CONFIG = {
  name: 'QUACK',
  symbol: '$QUACK',
  description: 'Duck Duck Jeep official token',
  image: 'https://duckduckjeep.org/quack-token.png',
  decimals: 9,
  totalSupply: BigInt(1_000_000_000) * BigInt(1_000_000_000), // 1B with 9 decimals
};

const NETWORK = process.env.TON_NETWORK || 'testnet';
const ENDPOINT = NETWORK === 'mainnet'
  ? 'https://toncenter.com/api/v2/jsonRPC'
  : 'https://testnet.toncenter.com/api/v2/jsonRPC';

// Build off-chain metadata content cell (TEP-64)
function buildJettonMetadata(): Cell {
  const uri = `data:application/json,${JSON.stringify({
    name: TOKEN_CONFIG.name,
    symbol: TOKEN_CONFIG.symbol,
    description: TOKEN_CONFIG.description,
    image: TOKEN_CONFIG.image,
    decimals: TOKEN_CONFIG.decimals.toString(),
  })}`;
  
  return beginCell()
    .storeUint(0x01, 8) // off-chain content prefix
    .storeStringTail(uri)
    .endCell();
}

// Build Jetton Minter initial data
function buildMinterData(adminAddress: Address): Cell {
  return beginCell()
    .storeCoins(0) // total supply starts at 0, minted later
    .storeAddress(adminAddress) // admin address
    .storeRef(buildJettonMetadata()) // content
    .storeRef(JETTON_WALLET_CODE) // wallet code
    .endCell();
}

async function deploy() {
  console.log('🦆 $QUACK Token Deployment to TON', NETWORK.toUpperCase());
  console.log('━'.repeat(50));

  const mnemonic = process.env.TON_MNEMONIC;
  if (!mnemonic) {
    console.log('❌ No TON_MNEMONIC set');
    return;
  }

  try {
    const client = new TonClient({ endpoint: ENDPOINT });
    
    const mnemonicWords = mnemonic.split(' ').filter(w => w.length > 0);
    const keyPair = await mnemonicToWalletKey(mnemonicWords);
    const wallet = WalletContractV4.create({
      publicKey: keyPair.publicKey,
      workchain: 0,
    });

    const walletContract = client.open(wallet);
    const adminAddress = wallet.address;

    console.log(`📍 Admin Wallet: ${adminAddress.toString()}`);
    
    const balance = await walletContract.getBalance();
    console.log(`💰 Balance: ${(Number(balance) / 1e9).toFixed(4)} TON`);

    if (balance < toNano('0.15')) {
      console.log('❌ Need at least 0.15 TON');
      return;
    }

    // Build minter state
    const minterData = buildMinterData(adminAddress);
    const stateInit: StateInit = {
      code: JETTON_MINTER_CODE,
      data: minterData,
    };

    // Calculate minter address
    const minterAddress = contractAddress(0, stateInit);
    
    console.log(`\n📄 Minter Address: ${minterAddress.toString()}`);
    console.log(`🔗 Explorer: https://testnet.tonscan.org/address/${minterAddress.toString()}`);

    // Check if already deployed
    try {
      const state = await client.getContractState(minterAddress);
      if (state.state === 'active') {
        console.log('\n✅ Contract already deployed!');
        return;
      }
    } catch (e) {
      // Not deployed yet, continue
    }

    console.log('\n🚀 Deploying...');

    const seqno = await walletContract.getSeqno();

    await walletContract.sendTransfer({
      secretKey: keyPair.secretKey,
      seqno,
      messages: [
        internal({
          to: minterAddress,
          value: toNano('0.1'),
          init: stateInit,
          body: beginCell().endCell(),
        }),
      ],
    });

    console.log('📤 Transaction sent!');
    console.log('⏳ Waiting for confirmation...');

    // Wait for deployment
    for (let i = 0; i < 30; i++) {
      await new Promise(r => setTimeout(r, 2000));
      try {
        const state = await client.getContractState(minterAddress);
        if (state.state === 'active') {
          console.log('\n✅ $QUACK Token deployed successfully!');
          console.log('━'.repeat(50));
          console.log(`📍 Minter: ${minterAddress.toString()}`);
          console.log(`🔗 https://testnet.tonscan.org/address/${minterAddress.toString()}`);
          
          // Save to file
          const fs = await import('fs');
          fs.writeFileSync(
            new URL('../deployed-contract.json', import.meta.url),
            JSON.stringify({
              network: NETWORK,
              minterAddress: minterAddress.toString(),
              adminAddress: adminAddress.toString(),
              token: TOKEN_CONFIG,
              deployedAt: new Date().toISOString(),
            }, null, 2)
          );
          console.log('\n💾 Saved to deployed-contract.json');
          return;
        }
      } catch (e) {
        process.stdout.write('.');
      }
    }

    console.log('\n⚠️ Check explorer for status');

  } catch (error) {
    console.error('❌ Error:', error);
  }
}

deploy();
