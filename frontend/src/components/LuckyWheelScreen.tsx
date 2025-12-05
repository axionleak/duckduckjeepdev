// Duck Duck Jeep - Lucky Wheel Component

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '../store/gameStore';

const API_URL = import.meta.env.VITE_API_URL || 'https://duckduckjeep-api-8e2278289f0b.herokuapp.com';

interface WheelSegment {
  id: number;
  label: string;
  color: string;
  type: string;
}

interface SpinResult {
  segment: {
    id: number;
    label: string;
    color: string;
    type: string;
    reward: number;
  };
  rewardDescription: string;
  isJackpot: boolean;
}

export function LuckyWheelScreen() {
  const [segments, setSegments] = useState<WheelSegment[]>([]);
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [result, setResult] = useState<SpinResult | null>(null);
  const [canFreeSpin, setCanFreeSpin] = useState(false);
  const [timeUntilFreeSpin, setTimeUntilFreeSpin] = useState(0);
  const [extraSpins, setExtraSpins] = useState(0);
  const [totalSpins, setTotalSpins] = useState(0);
  const [loading, setLoading] = useState(true);
  const wheelRef = useRef<HTMLDivElement>(null);
  
  const { player, addQuack } = useGameStore();

  useEffect(() => {
    if (player?.telegramId) {
      fetchWheelStatus();
    }
  }, [player?.telegramId]);

  // Countdown timer
  useEffect(() => {
    if (timeUntilFreeSpin > 0) {
      const timer = setInterval(() => {
        setTimeUntilFreeSpin(prev => {
          if (prev <= 1000) {
            setCanFreeSpin(true);
            return 0;
          }
          return prev - 1000;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [timeUntilFreeSpin]);

  const fetchWheelStatus = async () => {
    try {
      const response = await fetch(`${API_URL}/api/lucky-wheel/status/${player?.telegramId}`);
      const data = await response.json();
      if (data.success) {
        setSegments(data.segments);
        setCanFreeSpin(data.canFreeSpin);
        setTimeUntilFreeSpin(data.timeUntilFreeSpin);
        setExtraSpins(data.extraSpins);
        setTotalSpins(data.totalSpins);
      }
    } catch (error) {
      console.error('Failed to fetch wheel status:', error);
    } finally {
      setLoading(false);
    }
  };

  const spin = async (useExtra = false) => {
    if (spinning || (!canFreeSpin && !useExtra)) return;
    if (useExtra && extraSpins <= 0) return;

    setSpinning(true);
    setResult(null);
    
    // Haptic feedback
    window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('heavy');

    try {
      const response = await fetch(`${API_URL}/api/lucky-wheel/spin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          telegramId: String(player?.telegramId),
          useExtra
        })
      });

      const data = await response.json();
      
      if (data.success) {
        // Calculate rotation to land on the winning segment
        const segmentAngle = 360 / segments.length;
        const segmentIndex = segments.findIndex(s => s.id === data.segment.id);
        const targetAngle = 360 - (segmentIndex * segmentAngle) - (segmentAngle / 2);
        const spins = 5 + Math.random() * 3; // 5-8 full rotations
        const finalRotation = rotation + (spins * 360) + targetAngle;
        
        setRotation(finalRotation);

        // Show result after animation
        setTimeout(() => {
          setResult(data);
          setSpinning(false);
          
          // Update local state
          if (data.segment.type === 'quack') {
            addQuack(data.segment.reward);
          }
          
          if (useExtra) {
            setExtraSpins(prev => prev - 1);
          } else {
            setCanFreeSpin(false);
            setTimeUntilFreeSpin(24 * 60 * 60 * 1000);
          }
          setTotalSpins(prev => prev + 1);

          // Haptic for result
          if (data.isJackpot) {
            window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('success');
          } else {
            window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('medium');
          }
        }, 5000);
      }
    } catch (error) {
      console.error('Spin failed:', error);
      setSpinning(false);
    }
  };

  const formatTime = (ms: number) => {
    const hours = Math.floor(ms / (60 * 60 * 1000));
    const minutes = Math.floor((ms % (60 * 60 * 1000)) / (60 * 1000));
    const seconds = Math.floor((ms % (60 * 1000)) / 1000);
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-b from-purple-600 to-purple-900">
        <div className="animate-spin text-6xl">🎰</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-600 to-purple-900 pb-24 overflow-hidden">
      {/* Header */}
      <div className="text-center p-4 text-white">
        <h1 className="text-3xl font-bold">🎰 Lucky Wheel</h1>
        <p className="text-purple-200">Spin to win amazing rewards!</p>
        
        <div className="flex justify-center gap-4 mt-3">
          <div className="bg-white/20 rounded-full px-4 py-1">
            <span className="text-sm">Total Spins: {totalSpins}</span>
          </div>
          <div className="bg-white/20 rounded-full px-4 py-1">
            <span className="text-sm">🎟️ {extraSpins}</span>
          </div>
        </div>
      </div>

      {/* Wheel Container */}
      <div className="relative flex justify-center items-center my-8">
        {/* Pointer */}
        <div className="absolute top-0 z-20 text-4xl" style={{ transform: 'translateY(-10px)' }}>
          🔻
        </div>
        
        {/* Wheel */}
        <motion.div
          ref={wheelRef}
          className="relative w-72 h-72 rounded-full border-8 border-yellow-400 shadow-2xl"
          style={{
            background: `conic-gradient(${segments.map((s, i) => 
              `${s.color} ${(i / segments.length) * 100}% ${((i + 1) / segments.length) * 100}%`
            ).join(', ')})`,
            rotate: rotation
          }}
          animate={{ rotate: rotation }}
          transition={{ duration: 5, ease: [0.17, 0.67, 0.12, 0.99] }}
        >
          {/* Segment Labels */}
          {segments.map((segment, i) => {
            const angle = (i / segments.length) * 360 + (180 / segments.length);
            return (
              <div
                key={segment.id}
                className="absolute w-full h-full flex items-center justify-center"
                style={{ transform: `rotate(${angle}deg)` }}
              >
                <span 
                  className="text-xs font-bold text-white drop-shadow-lg"
                  style={{ 
                    transform: `translateY(-100px) rotate(180deg)`,
                    textShadow: '1px 1px 2px rgba(0,0,0,0.8)'
                  }}
                >
                  {segment.label}
                </span>
              </div>
            );
          })}
          
          {/* Center */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-16 h-16 rounded-full bg-yellow-400 border-4 border-yellow-600 flex items-center justify-center text-2xl shadow-lg">
              🦆
            </div>
          </div>
        </motion.div>
      </div>

      {/* Spin Buttons */}
      <div className="px-4 space-y-3">
        {/* Free Spin */}
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={() => spin(false)}
          disabled={spinning || !canFreeSpin}
          className={`w-full py-4 rounded-2xl font-bold text-xl shadow-lg ${
            canFreeSpin && !spinning
              ? 'bg-gradient-to-r from-yellow-400 to-orange-500 text-white'
              : 'bg-gray-400 text-gray-600'
          }`}
        >
          {spinning ? (
            <span className="animate-pulse">Spinning...</span>
          ) : canFreeSpin ? (
            '🎰 FREE SPIN!'
          ) : (
            `⏰ ${formatTime(timeUntilFreeSpin)}`
          )}
        </motion.button>

        {/* Extra Spin */}
        {extraSpins > 0 && (
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => spin(true)}
            disabled={spinning}
            className="w-full py-3 rounded-2xl font-bold bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg"
          >
            🎟️ Use Extra Spin ({extraSpins} left)
          </motion.button>
        )}

        {/* Buy Spins */}
        <motion.button
          whileTap={{ scale: 0.95 }}
          className="w-full py-3 rounded-2xl font-bold bg-white/20 text-white border border-white/30"
        >
          ⭐ Buy Spins (5 Stars each)
        </motion.button>
      </div>

      {/* Result Modal */}
      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4"
            onClick={() => setResult(null)}
          >
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.5, opacity: 0 }}
              className={`bg-white rounded-3xl p-8 text-center max-w-sm w-full ${
                result.isJackpot ? 'ring-4 ring-yellow-400' : ''
              }`}
              onClick={e => e.stopPropagation()}
            >
              {result.isJackpot && (
                <motion.div
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{ repeat: Infinity, duration: 0.5 }}
                  className="text-6xl mb-4"
                >
                  🎉
                </motion.div>
              )}
              
              <div 
                className="w-20 h-20 rounded-full mx-auto mb-4 flex items-center justify-center text-3xl"
                style={{ backgroundColor: result.segment.color }}
              >
                {result.segment.label.split(' ')[0]}
              </div>
              
              <h2 className={`text-2xl font-bold mb-2 ${result.isJackpot ? 'text-yellow-500' : 'text-gray-800'}`}>
                {result.isJackpot ? '🎉 JACKPOT! 🎉' : 'You Won!'}
              </h2>
              
              <p className="text-xl text-gray-600 mb-6">
                {result.rewardDescription}
              </p>
              
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => setResult(null)}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold"
              >
                Awesome! 🦆
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default LuckyWheelScreen;
