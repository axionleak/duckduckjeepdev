// Duck Duck Jeep - Main App

import { useState, useEffect, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TonConnectUIProvider } from '@tonconnect/ui-react';
import { Loader2 } from 'lucide-react';
import { useGameStore } from './store/gameStore';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { TapArea } from './components/TapArea';
import { TelegramDuck } from './components/TelegramDuck';
import { LandingPage } from './components/LandingPage';
import { TermsOfUse } from './components/TermsOfUse';
import './App.css';

// Lazy load screens for code splitting
const DuckScreen = lazy(() => import('./components/DuckScreen'));
const GarageScreen = lazy(() => import('./components/GarageScreen'));
const TracksScreen = lazy(() => import('./components/TracksScreen'));
const RewardsScreen = lazy(() => import('./components/RewardsScreen'));
const FriendsScreen = lazy(() => import('./components/FriendsScreen'));
const WalletScreen = lazy(() => import('./components/WalletScreen'));
const EarnScreen = lazy(() => import('./components/EarnScreen'));
const AirdropScreen = lazy(() => import('./components/AirdropScreen'));
const LeaderboardScreen = lazy(() => import('./components/LeaderboardScreen'));
const SquadScreen = lazy(() => import('./components/SquadScreen'));
const ShopScreen = lazy(() => import('./components/ShopScreen'));
const LuckyWheelScreen = lazy(() => import('./components/LuckyWheelScreen'));
const AchievementsScreen = lazy(() => import('./components/AchievementsScreen'));
const MysteryBoxScreen = lazy(() => import('./components/MysteryBoxScreen'));
const TonRacingScreen = lazy(() => import('./components/TonRacingScreen'));
const ConservationScreen = lazy(() => import('./components/ConservationScreen'));
const RaceHistoryScreen = lazy(() => import('./components/RaceHistoryScreen'));

// Loading fallback component
const ScreenLoader = () => (
  <div className="flex-1 flex items-center justify-center">
    <Loader2 className="w-8 h-8 animate-spin text-blue-400" />
  </div>
);

// TON Connect manifest (would be hosted on your domain in production)
const MANIFEST_URL = 'https://duckduckjeep.game/tonconnect-manifest.json';

function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [showTerms, setShowTerms] = useState(false);
  const [isTelegramApp, setIsTelegramApp] = useState<boolean | null>(null);
  const { player, isInitialized, initializeGame, regenerateEnergy } = useGameStore();

  // Initialize game on mount
  useEffect(() => {
    // Get Telegram WebApp data if available
    const tg = (window as any).Telegram?.WebApp;
    
    // Check if we're in Telegram - multiple detection methods
    const isInTelegram = !!(
      tg?.initData || 
      tg?.initDataUnsafe?.user ||
      window.location.hash.includes('tgWebAppData') ||
      window.location.search.includes('tgWebAppData')
    );
    
    console.log('🦆 Telegram detection:', { 
      hasTg: !!tg, 
      hasInitData: !!tg?.initData,
      hasUser: !!tg?.initDataUnsafe?.user,
      isInTelegram 
    });
    
    if (isInTelegram && tg) {
      // Real Telegram Mini App
      const user = tg.initDataUnsafe?.user;
      const telegramId = user?.id || Date.now(); // Fallback for testing
      const username = user?.username || user?.first_name || 'Player';
      
      console.log('🦆 Telegram user:', { telegramId, username });
      
      // Expand the app to full height
      tg.expand();
      tg.ready();
      
      setIsTelegramApp(true);
      initializeGame(Number(telegramId), username);
    } else {
      // Not in Telegram - show landing page
      console.log('🦆 Not in Telegram - showing landing page');
      setIsTelegramApp(false);
    }
  }, [initializeGame]);

  // Energy regeneration timer
  useEffect(() => {
    if (!isTelegramApp) return;
    
    const interval = setInterval(() => {
      regenerateEnergy();
    }, 1000);

    return () => clearInterval(interval);
  }, [regenerateEnergy, isTelegramApp]);

  // Show landing page if not in Telegram
  if (isTelegramApp === false) {
    return <LandingPage />;
  }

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
        {/* Terms of Use Modal */}
        {showTerms && (
          <div className="fixed inset-0 z-50">
            <TermsOfUse onBack={() => setShowTerms(false)} />
          </div>
        )}
        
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
            <Suspense fallback={<ScreenLoader />}>
              {activeTab === 'home' && <TapArea onShowTerms={() => setShowTerms(true)} />}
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
              {activeTab === 'racing' && <TonRacingScreen telegramId={String(player.telegramId)} username={player.username} onNavigate={setActiveTab} />}
              {activeTab === 'race-history' && <RaceHistoryScreen telegramId={String(player.telegramId)} onBack={() => setActiveTab('racing')} />}
              {activeTab === 'conservation' && <ConservationScreen />}
            </Suspense>
          </motion.main>
        </AnimatePresence>

        <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />
      </div>
    </TonConnectUIProvider>
  );
}

export default App;
