// $QUACK Token Deployment using TonWeb
// TonWeb has built-in Jetton contract codes

const TonWeb = require('tonweb');
const { mnemonicToKeyPair } = require('tonweb-mnemonic');

const TOKEN_CONFIG = {
  name: 'QUACK',
  symbol: '$QUACK', 
  description: 'Duck Duck Jeep official token - Quack your way to crypto!',
  image: 'https://duckduckjeep.org/quack-token.png',
  decimals: 9,
  totalSupply: '1000000000000000000', // 1B with 9 decimals as string
};

const NETWORK = process.env.TON_NETWORK || 'testnet';
const ENDPOINT = NETWORK === 'mainnet'
  ? 'https://toncenter.com/api/v2/jsonRPC'
  : 'https://testnet.toncenter.com/api/v2/jsonRPC';

async function deploy() {
  console.log('🦆 $QUACK Token Deployment');
  console.log('━'.repeat(50));
  console.log(`Network: ${NETWORK.toUpperCase()}`);
  console.log(`Token: ${TOKEN_CONFIG.name} (${TOKEN_CONFIG.symbol})`);
  console.log('━'.repeat(50));

  const mnemonic = process.env.TON_MNEMONIC;
  if (!mnemonic) {
    console.log('❌ No TON_MNEMONIC provided');
    return;
  }

  try {
    const tonweb = new TonWeb(new TonWeb.HttpProvider(ENDPOINT));
    
    const mnemonicArray = mnemonic.split(' ').filter(w => w.length > 0);
    const keyPair = await mnemonicToKeyPair(mnemonicArray);
    
    const WalletClass = tonweb.wallet.all.v4R2;
    const wallet = new WalletClass(tonweb.provider, {
      publicKey: keyPair.publicKey,
    });

    const walletAddress = await wallet.getAddress();
    console.log(`\n📍 Wallet: ${walletAddress.toString(true, true, true)}`);

    const balance = await tonweb.getBalance(walletAddress);
    const balanceTon = TonWeb.utils.fromNano(balance);
    console.log(`💰 Balance: ${balanceTon} TON`);

    if (parseFloat(balanceTon) < 0.1) {
      console.log('❌ Need at least 0.1 TON');
      return;
    }

    // Create Jetton metadata (simple on-chain)
    // Using a short IPFS-style URI for metadata
    const jettonContentUri = 'https://duckduckjeep.org/quack-metadata.json';

    // Use TonWeb's built-in Jetton Minter
    const { JettonMinter, JettonWallet } = TonWeb.token.jetton;

    const minter = new JettonMinter(tonweb.provider, {
      adminAddress: walletAddress,
      jettonContentUri: jettonContentUri,
      jettonWalletCodeHex: JettonWallet.codeHex,
    });

    const minterAddress = await minter.getAddress();
    console.log(`\n📄 Minter Address: ${minterAddress.toString(true, true, true)}`);
    console.log(`🔗 Explorer: https://testnet.tonscan.org/address/${minterAddress.toString(true, true, true)}`);

    // Check if already deployed
    try {
      const info = await tonweb.provider.getAddressInfo(minterAddress.toString(true, true, true));
      if (info.state === 'active') {
        console.log('\n✅ Already deployed!');
        return;
      }
    } catch (e) {
      // Not deployed
    }

    console.log('\n🚀 Deploying...');

    // Deploy the minter
    const seqno = await wallet.methods.seqno().call() || 0;
    
    const deployMessage = await wallet.methods.transfer({
      secretKey: keyPair.secretKey,
      toAddress: minterAddress.toString(true, true, true),
      amount: TonWeb.utils.toNano('0.05'),
      seqno: seqno,
      payload: null,
      sendMode: 3,
      stateInit: await minter.createStateInit(),
    });

    await deployMessage.send();
    console.log('📤 Deploy transaction sent!');
    console.log('⏳ Waiting for confirmation...');

    // Wait for deployment
    for (let i = 0; i < 30; i++) {
      await new Promise(r => setTimeout(r, 2000));
      try {
        const info = await tonweb.provider.getAddressInfo(minterAddress.toString(true, true, true));
        if (info.state === 'active') {
          console.log('\n' + '━'.repeat(50));
          console.log('✅ $QUACK TOKEN DEPLOYED!');
          console.log('━'.repeat(50));
          console.log(`📍 Minter: ${minterAddress.toString(true, true, true)}`);
          console.log(`🔗 https://testnet.tonscan.org/address/${minterAddress.toString(true, true, true)}`);
          
          // Save deployment info
          const fs = require('fs');
          const path = require('path');
          fs.writeFileSync(
            path.join(__dirname, '..', 'deployed-contract.json'),
            JSON.stringify({
              network: NETWORK,
              minterAddress: minterAddress.toString(true, true, true),
              adminAddress: walletAddress.toString(true, true, true),
              token: TOKEN_CONFIG,
              deployedAt: new Date().toISOString(),
            }, null, 2)
          );
          console.log('\n💾 Saved to deployed-contract.json');
          
          // Now mint initial supply
          console.log('\n🪙 Minting initial supply...');
          const mintSeqno = await wallet.methods.seqno().call();
          
          const mintMessage = await wallet.methods.transfer({
            secretKey: keyPair.secretKey,
            toAddress: minterAddress.toString(true, true, true),
            amount: TonWeb.utils.toNano('0.05'),
            seqno: mintSeqno,
            payload: await minter.createMintBody({
              jettonAmount: new TonWeb.utils.BN(TOKEN_CONFIG.totalSupply),
              destination: walletAddress,
              amount: TonWeb.utils.toNano('0.02'),
            }),
            sendMode: 3,
          });
          
          await mintMessage.send();
          console.log('✅ Mint transaction sent!');
          console.log(`   Minting ${parseInt(TOKEN_CONFIG.totalSupply) / 1e9} $QUACK to admin wallet`);
          
          return;
        }
      } catch (e) {
        process.stdout.write('.');
      }
    }

    console.log('\n⚠️ Timeout - check explorer');

  } catch (error) {
    console.error('❌ Error:', error.message || error);
  }
}

deploy();
