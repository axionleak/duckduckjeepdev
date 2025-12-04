# $QUACK Token - Duck Duck Jeep Jetton

Official token for the Duck Duck Jeep Telegram Mini App game.

## Token Details

| Property | Value |
|----------|-------|
| Name | QUACK |
| Symbol | $QUACK |
| Decimals | 9 |
| Total Supply | 1,000,000,000 (1 billion) |
| Standard | TEP-74 (Jetton) |
| Network | TON Blockchain |

## Deployment Status

### Testnet Deployment

**Wallet Address (for funding):**
```
EQBFZ84qJDdzOCwpcWRiVxtMJNMxHPEHci1N0fdrWjmKt__g
```

**Status:** Awaiting testnet TON for deployment

### Getting Testnet TON

1. Open Telegram: [@testgiver_ton_bot](https://t.me/testgiver_ton_bot)
2. Send the wallet address to receive testnet TON
3. Wait for confirmation (usually instant)

## Deployment Commands

### Generate New Wallet
```bash
cd contracts/quack-token
npm run deploy:testnet -- --new-wallet
```

### Deploy Token
```bash
cd contracts/quack-token
TON_MNEMONIC="your 24 word mnemonic here" npm run deploy:testnet
```

## Token Distribution Plan

| Allocation | Percentage | Amount |
|------------|------------|--------|
| Player Rewards | 40% | 400,000,000 |
| Airdrop | 20% | 200,000,000 |
| Development | 15% | 150,000,000 |
| Marketing | 10% | 100,000,000 |
| Team | 10% | 100,000,000 |
| Liquidity | 5% | 50,000,000 |

## Game Integration

### Earning $QUACK
- Complete daily tasks
- Achieve leaderboard positions
- Participate in squad competitions
- Airdrop eligibility bonuses

### Weekly Prize Pool
| Position | Coins | $QUACK Bonus |
|----------|-------|--------------|
| 1st | 50,000,000 | 100,000 |
| 2nd | 25,000,000 | 75,000 |
| 3rd | 10,000,000 | 50,000 |
| 4th-10th | 5,000,000 | 25,000 |
| 11th-50th | 1,000,000 | 5,000 |
| 51st-100th | 250,000 | 500 |

## Smart Contracts

### Files
- `contracts/quack_minter.fc` - Jetton Minter (TEP-74)
- `contracts/quack_wallet.fc` - Jetton Wallet (TEP-74)

### Compiled (after deployment)
- Minter Address: TBD
- Wallet Code Hash: TBD

## Alternative Deployment

For simplified deployment, you can use:

1. **TON Minter Bot**: [@TONMinterBot](https://t.me/TONMinterBot)
   - Name: QUACK
   - Symbol: $QUACK
   - Decimals: 9
   - Initial Supply: 1,000,000,000

2. **Tonkeeper Wallet** - Create Jetton feature

## Security Notes

⚠️ **IMPORTANT**: 
- Never share your mnemonic phrase
- Store deployment keys securely
- Use a hardware wallet for mainnet

## Links

- Game: https://t.me/duck_duck_jeep_bot/duckduckjeepweb
- Website: https://duckduckjeep.org
- GitHub: https://github.com/axionleak/duckduckjeep
