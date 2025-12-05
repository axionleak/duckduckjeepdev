// Duck Duck Jeep - Main App

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TonConnectUIProvider } from '@tonconnect/ui-react';
import { useGameStore } from './store/gameStore';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { TapArea } from './components/TapArea';
import { DuckScreen } from './components/DuckScreen';
import { GarageScreen } from './components/GarageScreen';
import { TracksScreen } from './components/TracksScreen';
import { RewardsScreen } from './components/RewardsScreen';
import { FriendsScreen } from './components/FriendsScreen';
import { WalletScreen } from './components/WalletScreen';
import { EarnScreen } from './components/EarnScreen';
import { AirdropScreen } from './components/AirdropScreen';
import { LeaderboardScreen } from './components/LeaderboardScreen';
import { SquadScreen } from './components/SquadScreen';
import ShopScreen from './components/ShopScreen';
import LuckyWheelScreen from './components/LuckyWheelScreen';
import AchievementsScreen from './components/AchievementsScreen';
import MysteryBoxScreen from './components/MysteryBoxScreen';
import RacingScreen from './components/RacingScreen';
import { TelegramDuck } from './components/TelegramDuck';
import './App.css';

// TON Connect manifest (would be hosted on your domain in production)
const MANIFEST_URL = 'https://duckduckjeep.game/tonconnect-manifest.json';

function App() {
  const [activeTab, setActiveTab] = useState('home');
  const { player, isInitialized, initializeGame, regenerateEnergy } = useGameStore();

  // Initialize game on mount
  useEffect(() => {
    // Get Telegram WebApp data if available
    const tg = (window as any).Telegram?.WebApp;
    
    let telegramId: number | string;
    let username: string;
    
    if (tg?.initDataUnsafe?.user) {
      // Real Telegram Mini App
      telegramId = tg.initDataUnsafe.user.id;
      username = tg.initDataUnsafe.user.username || tg.initDataUnsafe.user.first_name || 'Player';
      console.log('🦆 Telegram user:', { telegramId, username });
      
      // Expand the app to full height
      tg.expand();
      tg.ready();
    } else {
      // Development fallback
      telegramId = 7306041271; // Your real Telegram ID for testing
      username = 'DevPlayer';
      console.log('🦆 Dev mode - using test user');
    }
    
    initializeGame(Number(telegramId), username);
  }, [initializeGame]);

  // Energy regeneration timer
  useEffect(() => {
    const interval = setInterval(() => {
      regenerateEnergy();
    }, 1000);

    return () => clearInterval(interval);
  }, [regenerateEnergy]);

  // Show loading screen while initializing
  if (!isInitialized || !player) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center"
        >
          <motion.div
            animate={{ rotate: [0, 10, -10, 0] }}
            transition={{ duration: 0.5, repeat: Infinity }}
            className="mb-4 flex justify-center"
          >
            <TelegramDuck size={120} />
          </motion.div>
          <h1 className="text-3xl font-bold text-white mb-2">Duck Duck Jeep</h1>
          <p className="text-yellow-400">Loading...</p>
        </motion.div>
      </div>
    );
  }

  return (
    <TonConnectUIProvider manifestUrl={MANIFEST_URL}>
      <div className="min-h-screen bg-gray-900 flex flex-col">
        <Header />
        
        <AnimatePresence mode="wait">
          <motion.main
            key={activeTab}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
            className="flex-1 flex flex-col"
          >
            {activeTab === 'home' && <TapArea />}
            {activeTab === 'earn' && <EarnScreen onNavigate={setActiveTab} />}
            {activeTab === 'leaderboard' && <LeaderboardScreen />}
            {activeTab === 'squads' && <SquadScreen />}
            {activeTab === 'ducks' && <DuckScreen />}
            {activeTab === 'garage' && <GarageScreen />}
            {activeTab === 'tracks' && <TracksScreen />}
            {activeTab === 'rewards' && <RewardsScreen />}
            {activeTab === 'friends' && <FriendsScreen />}
            {activeTab === 'airdrop' && <AirdropScreen />}
            {activeTab === 'wallet' && <WalletScreen />}
            {activeTab === 'shop' && <ShopScreen />}
            {activeTab === 'wheel' && <LuckyWheelScreen />}
            {activeTab === 'achievements' && <AchievementsScreen />}
            {activeTab === 'boxes' && <MysteryBoxScreen />}
            {activeTab === 'racing' && <RacingScreen telegramId={String(player.telegramId)} />}
          </motion.main>
        </AnimatePresence>

        <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />
      </div>
    </TonConnectUIProvider>
  );
}

export default App;
