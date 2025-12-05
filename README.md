# 🦆 Duck Duck Jeep

A tap-to-earn Telegram Mini App game inspired by Hamster Kombat and Notcoin, featuring cultural ducks driving jeeps through global terrains!

![Duck Duck Jeep Banner](./assets/banner.png)

## 🎮 Game Overview

Duck Duck Jeep is a fun, addictive tap-to-earn game where players:
- **Tap** to earn $QUACK tokens
- **Collect** unique cultural ducks with different personalities
- **Upgrade** their jeeps for better earnings
- **Race** through 10 world tracks (Moab, Fuji, Highlands, etc.)
- **Refer** friends to earn bonus rewards
- **Connect** TON wallet for future token airdrops

## 🦆 The Ducks

Each duck has a unique personality and attitude that affects your earnings:

| Duck | Region | Attitude | Catchphrase |
|------|--------|----------|-------------|
| Snowbird | Arctic | +10% | "No rush, we got 4-wheel drive!" |
| Redneck | Southern USA | +15% | "Hold my beer and watch this!" |
| Shadow Duck | Urban | +20% | "Slide through, no drama." |
| Curry Duck | India | +12% | "The journey matters more than speed." |
| Dragon Duck | China | +25% | "The mountain bows to persistence." |
| K-Pop Duck | South Korea | +18% | "Let's make this legendary!" |
| Samurai Duck | Japan | +22% | "The path of the jeep requires discipline." |
| Aloha Duck | Hawaii | +8% | "Hang loose, we'll get there!" |
| Royal Duck | Britain | +14% | "One simply does not rush." |
| Mariachi Duck | Mexico | +16% | "¡Arriba! Let's fiesta on wheels!" |

## 🚙 Upgrade System

### Jeep Upgrades
- **Engine** - Increases base tap earnings
- **Suspension** - Unlocks tougher terrain tracks
- **Tires** - Faster energy regeneration
- **Armor** - Protects passive income
- **Lift Kit** - Special terrain bonuses
- **Winch** - Recovery bonuses
- **Light Bar** - Night mode bonuses

### Tracks
1. 🏜️ **Moab Madness** (USA) - Starter track
2. 🗻 **Fuji Foothills** (Japan) - Mountain challenge
3. 🏴󠁧󠁢󠁳󠁣󠁴󠁿 **Highlands Heist** (Scotland) - Rugged terrain
4. 🌴 **Outback Odyssey** (Australia) - Desert expedition
5. 🌿 **Amazon Adventure** (Brazil) - Jungle trails
6. 🏔️ **Alpine Assault** (Switzerland) - Snow peaks
7. 🐘 **Safari Sprint** (Kenya) - Wildlife run
8. 🌊 **Nordic Nights** (Iceland) - Arctic challenge
9. 🏛️ **Petra Passage** (Jordan) - Ancient paths
10. 🌋 **Volcanic Victory** (Hawaii) - Ultimate challenge

## 🛠️ Tech Stack

### Frontend
- React 19 + TypeScript
- Vite for build tooling
- Zustand for state management
- Framer Motion for animations
- Tailwind CSS for styling
- @tma.js/sdk for Telegram Mini App
- @tonconnect/ui-react for wallet

### Backend
- Node.js + Express
- TypeScript
- PostgreSQL for data persistence
- Redis for caching & sessions
- @ton/ton for blockchain integration

### Blockchain
- TON blockchain
- $QUACK Jetton token
- NFT ducks & jeeps (future)

## 📁 Project Structure

```
DuckDuckJeep/
├── frontend/                # React Telegram Mini App
│   ├── src/
│   │   ├── components/     # UI Components
│   │   ├── store/         # Zustand game store
│   │   ├── data/          # Game data (ducks, tracks, jeeps)
│   │   ├── types/         # TypeScript types
│   │   ├── api/           # Backend API client
│   │   └── utils/         # Utilities (TON, etc.)
│   └── public/            # Static assets
├── backend/                # Express API server
│   ├── src/
│   │   ├── routes/        # API endpoints
│   │   └── index.ts       # Server entry
│   └── database/          # SQL schemas
└── contracts/             # TON smart contracts (future)
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn
- PostgreSQL (optional, uses in-memory for dev)
- Telegram Bot Token (for production)

### Development Setup

1. **Clone the repository**
```bash
git clone https://github.com/yourusername/duckduckjeep.git
cd duckduckjeep
```

2. **Install dependencies**
```bash
# Frontend
cd frontend && npm install

# Backend
cd ../backend && npm install
```

3. **Start development servers**
```bash
# Terminal 1 - Backend
cd backend && npm run dev

# Terminal 2 - Frontend
cd frontend && npm run dev
```

4. **Open in browser**
```
http://localhost:5173
```

### Environment Variables

**Backend (.env)**
```env
PORT=3001
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
DATABASE_URL=postgresql://user:pass@localhost:5432/duckduckjeep
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-secret-key
TON_API_KEY=your-toncenter-api-key
```

## 📱 Telegram Mini App Setup

1. Create a bot with [@BotFather](https://t.me/BotFather)
2. Get your bot token
3. Set the Mini App URL in BotFather
4. Configure webhook for game events

## 🪙 Tokenomics

### $QUACK Token
- **Total Supply**: 1,000,000,000 $QUACK
- **Earning**: Tap-to-earn + Passive income
- **Utility**: Upgrades, NFT minting, governance

### Distribution (Planned)
- 40% - Player rewards (tap-to-earn)
- 20% - Referral rewards
- 15% - Airdrop to early players
- 15% - Liquidity
- 10% - Team & development

## 🎯 Roadmap

### Phase 1 - MVP ✅
- [x] Core tap-to-earn mechanic
- [x] 10 cultural ducks
- [x] Jeep upgrade system
- [x] 10 world tracks
- [x] Referral system
- [x] TON Connect integration

### Phase 2 - Social
- [ ] Friend challenges
- [ ] Guilds/Clans
- [ ] Leaderboards
- [ ] Achievements

### Phase 3 - Blockchain
- [ ] $QUACK token launch
- [ ] NFT ducks minting
- [ ] NFT jeeps minting
- [ ] DEX listing

### Phase 4 - Expansion
- [ ] Racing minigame
- [ ] More ducks
- [ ] Special events
- [ ] Merchandise

## 🤝 Contributing

Contributions are welcome! Please read our contributing guidelines first.

## 📄 License

MIT License - see [LICENSE](LICENSE)

## 🙏 Credits

- Inspired by Hamster Kombat & Notcoin
- Built for the TON ecosystem
- Duck emoji by Twemoji

---

**QUACK QUACK! 🦆🚙**

Join us on Telegram: [@DuckDuckJeepBot](https://t.me/DuckDuckJeepBot)

