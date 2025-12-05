// Duck Duck Jeep - Mystery Box Screen Component
// Every 100th box opened triggers 20% conservation for 2 hours!

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Gift, Sparkles, Heart, Timer } from 'lucide-react';
import { useGameStore } from '../store/gameStore';

const API_URL = import.meta.env.VITE_API_URL || 'https://duckduckjeep-api-8e2278289f0b.herokuapp.com';

interface BoxType {
  id: string;
  name: string;
  description: string;
  starsPrice: number;
  quackPrice: number;
  icon: string;
  color: string;
}

interface BoxReward {
  type: string;
  value: number;
  description: string;
  icon: string;
  isJackpot: boolean;
}

interface BoxStats {
  totalBoxesOpened: number;
  boxesUntilBoost: number;
  conservationPercentage: number;
  conservationBoostActive: boolean;
  conservationBoostExpiresAt: number | null;
  conservationBoostTriggeredBy: string | null;
}

export function MysteryBoxScreen() {
  const [boxes, setBoxes] = useState<BoxType[]>([]);
  const [stats, setStats] = useState<BoxStats | null>(null);
  const [selectedBox, setSelectedBox] = useState<BoxType | null>(null);
  const [opening, setOpening] = useState(false);
  const [reward, setReward] = useState<BoxReward | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAnimation, setShowAnimation] = useState(false);
  const [triggeredBoost, setTriggeredBoost] = useState(false);
  
  const { player, addQuack } = useGameStore();

  useEffect(() => {
    fetchBoxTypes();
  }, []);

  const fetchBoxTypes = async () => {
    try {
      const response = await fetch(`${API_URL}/api/mystery-box/types`);
      const data = await response.json();
      if (data.success) {
        setBoxes(data.boxes);
        if (data.stats) {
          setStats(data.stats);
        }
      }
    } catch (error) {
      console.error('Failed to fetch box types:', error);
    } finally {
      setLoading(false);
    }
  };

  // Format time remaining
  const formatTimeRemaining = (expiresAt: number) => {
    const remaining = Math.max(0, expiresAt - Date.now());
    const hours = Math.floor(remaining / (1000 * 60 * 60));
    const mins = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${mins}m`;
  };

  const openBox = async (box: BoxType, paymentType: 'quack' | 'stars') => {
    if (opening) return;
    
    // Check if can afford
    if (paymentType === 'quack' && (player?.quackBalance || 0) < box.quackPrice) {
      window.Telegram?.WebApp?.showAlert?.('Not enough QUACK!', () => {});
      return;
    }

    setOpening(true);
    setSelectedBox(box);
    setShowAnimation(true);
    setTriggeredBoost(false);
    
    // Haptic feedback
    window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('heavy');

    try {
      const response = await fetch(`${API_URL}/api/mystery-box/open`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          telegramId: String(player?.telegramId),
          boxType: box.id,
          paymentType
        })
      });

      const data = await response.json();
      
      // Box shake animation
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      if (data.success) {
        setReward(data.reward);
        
        // Check if this box triggered the conservation boost
        if (data.stats?.triggeredConservationBoost) {
          setTriggeredBoost(true);
        }
        
        // Update stats
        if (data.stats) {
          setStats(prev => prev ? {
            ...prev,
            totalBoxesOpened: data.stats.globalBoxNumber,
            boxesUntilBoost: data.stats.boxesUntilNextBoost,
            conservationBoostActive: data.stats.triggeredConservationBoost || prev.conservationBoostActive,
            conservationBoostExpiresAt: data.stats.conservationBoostExpiresAt || prev.conservationBoostExpiresAt,
            conservationPercentage: data.stats.triggeredConservationBoost ? 20 : prev.conservationPercentage
          } : null);
        }
        
        // Update balance if quack reward
        if (data.reward.type === 'quack' || data.reward.type === 'jackpot') {
          addQuack(data.reward.value);
        }
        
        // Haptic for reward
        if (data.reward.isJackpot) {
          window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('success');
        } else {
          window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('medium');
        }
      }
    } catch (error) {
      console.error('Failed to open box:', error);
    } finally {
      setOpening(false);
    }
  };

  const closeResult = () => {
    setReward(null);
    setSelectedBox(null);
    setShowAnimation(false);
    setTriggeredBoost(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-b from-purple-600 to-indigo-900">
        <div className="animate-bounce text-6xl">🎁</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-600 to-indigo-900 pb-24">
      {/* Header */}
      <div className="text-center p-4 text-white">
        <h1 className="text-3xl font-bold flex items-center justify-center gap-2">
          <Gift className="w-8 h-8" />
          Mystery Boxes
        </h1>
        <p className="text-purple-200">Open boxes to discover amazing rewards!</p>
        
        <div className="bg-white/20 rounded-full px-4 py-2 mt-3 inline-block">
          <span className="font-bold">🪙 {(player?.quackBalance || 0).toLocaleString()}</span>
        </div>
      </div>

      {/* Conservation Boost Banner */}
      {stats && (
        <div className="px-4 mb-4">
          {stats.conservationBoostActive && stats.conservationBoostExpiresAt ? (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl p-4 border border-green-400/50"
            >
              <div className="flex items-center gap-3">
                <div className="text-3xl">🦆💚</div>
                <div className="flex-1">
                  <p className="text-white font-bold">20% Conservation Active!</p>
                  <p className="text-green-100 text-sm">
                    <Timer className="w-4 h-4 inline mr-1" />
                    {formatTimeRemaining(stats.conservationBoostExpiresAt)} remaining
                  </p>
                </div>
                <Heart className="w-8 h-8 text-green-200 animate-pulse" />
              </div>
            </motion.div>
          ) : (
            <div className="bg-white/10 backdrop-blur rounded-xl p-4 border border-white/20">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">🦆</span>
                  <div>
                    <p className="text-white text-sm font-medium">Duck Conservation</p>
                    <p className="text-purple-200 text-xs">{stats.conservationPercentage}% of proceeds</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-yellow-400 font-bold">{stats.boxesUntilBoost}</p>
                  <p className="text-purple-200 text-xs">boxes to 20%!</p>
                </div>
              </div>
              <div className="mt-2">
                <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${((100 - stats.boxesUntilBoost) / 100) * 100}%` }}
                    className="h-full bg-gradient-to-r from-green-400 to-emerald-500"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Boxes Grid */}
      <div className="px-4 space-y-4">
        {boxes.map((box, index) => (
          <motion.div
            key={box.id}
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className="bg-white/10 backdrop-blur rounded-2xl p-4 border border-white/20"
          >
            <div className="flex items-center gap-4">
              {/* Box Icon */}
              <motion.div
                animate={{ rotate: [0, -5, 5, 0] }}
                transition={{ repeat: Infinity, duration: 2, delay: index * 0.3 }}
                className="text-5xl"
                style={{ filter: `drop-shadow(0 0 10px ${box.color})` }}
              >
                {box.icon}
              </motion.div>
              
              {/* Info */}
              <div className="flex-1">
                <h3 className="font-bold text-white text-lg">{box.name}</h3>
                <p className="text-white/70 text-sm">{box.description}</p>
              </div>
            </div>
            
            {/* Purchase Buttons */}
            <div className="flex gap-3 mt-4">
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => openBox(box, 'quack')}
                disabled={opening || (player?.quackBalance || 0) < box.quackPrice}
                className={`flex-1 py-3 rounded-xl font-bold flex items-center justify-center gap-2 ${
                  (player?.quackBalance || 0) >= box.quackPrice
                    ? 'bg-gradient-to-r from-yellow-400 to-orange-500 text-white'
                    : 'bg-gray-500 text-gray-300'
                }`}
              >
                🪙 {box.quackPrice.toLocaleString()}
              </motion.button>
              
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => openBox(box, 'stars')}
                disabled={opening}
                className="flex-1 py-3 rounded-xl font-bold bg-gradient-to-r from-purple-500 to-pink-500 text-white flex items-center justify-center gap-2"
              >
                ⭐ {box.starsPrice}
              </motion.button>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Box Opening Animation */}
      <AnimatePresence>
        {showAnimation && selectedBox && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 flex items-center justify-center z-50"
          >
            <div className="text-center">
              {!reward ? (
                // Opening animation
                <motion.div
                  animate={{ 
                    rotate: [0, -10, 10, -10, 10, 0],
                    scale: [1, 1.1, 1, 1.1, 1, 1.2]
                  }}
                  transition={{ 
                    duration: 2,
                    times: [0, 0.2, 0.4, 0.6, 0.8, 1]
                  }}
                  className="text-9xl"
                >
                  {selectedBox.icon}
                </motion.div>
              ) : (
                // Reward reveal
                <motion.div
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', damping: 10 }}
                  className="bg-white rounded-3xl p-8 mx-4 max-w-sm"
                >
                  {/* Sparkles for jackpot */}
                  {reward.isJackpot && (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 3, ease: 'linear' }}
                      className="absolute inset-0 flex items-center justify-center pointer-events-none"
                    >
                      <Sparkles className="w-40 h-40 text-yellow-400 opacity-50" />
                    </motion.div>
                  )}
                  
                  <motion.div
                    animate={reward.isJackpot ? { scale: [1, 1.2, 1] } : {}}
                    transition={{ repeat: Infinity, duration: 0.5 }}
                    className="text-7xl mb-4"
                  >
                    {reward.icon}
                  </motion.div>
                  
                  <h2 className={`text-2xl font-bold mb-2 ${
                    reward.isJackpot ? 'text-yellow-500' : 'text-gray-800'
                  }`}>
                    {reward.isJackpot ? '🎉 JACKPOT! 🎉' : 'You Got:'}
                  </h2>
                  
                  <p className="text-xl text-gray-600 mb-4">
                    {reward.description}
                  </p>
                  
                  {/* Conservation Boost Triggered! */}
                  {triggeredBoost && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="bg-gradient-to-r from-green-400 to-emerald-500 rounded-xl p-3 mb-4"
                    >
                      <p className="text-white font-bold text-lg">🦆 CONSERVATION BOOST!</p>
                      <p className="text-green-100 text-sm">
                        You triggered 20% conservation for 2 hours!
                      </p>
                    </motion.div>
                  )}
                  
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={closeResult}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold"
                  >
                    Awesome! 🦆
                  </motion.button>
                </motion.div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default MysteryBoxScreen;
