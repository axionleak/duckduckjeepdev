// Duck Duck Jeep - Daily Streak Popup Component

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { dailyStreakApi } from '../api/client';
import { useGameStore } from '../store/gameStore';
import { hapticFeedback, hapticNotification } from '../utils/telegram';

interface DailyStreakPopupProps {
  isOpen: boolean;
  onClose: () => void;
  telegramId: string;
}

const STREAK_REWARDS = [
  { day: 1, reward: 100, icon: '🎁' },
  { day: 2, reward: 150, icon: '🎁' },
  { day: 3, reward: 200, icon: '🎁' },
  { day: 4, reward: 300, icon: '🎁' },
  { day: 5, reward: 500, icon: '��' },
  { day: 6, reward: 600, icon: '🎁' },
  { day: 7, reward: 1000, bonus: '⚡ Energy Refill', icon: '🏆' },
  { day: 14, reward: 2500, bonus: '2x Boost (1hr)', icon: '💎' },
  { day: 21, reward: 5000, bonus: '🎲 Mystery Box', icon: '👑' },
  { day: 30, reward: 10000, bonus: '⭐ Premium (1 Day)', icon: '🌟' },
];

export default function DailyStreakPopup({ isOpen, onClose, telegramId }: DailyStreakPopupProps) {
  const [streak, setStreak] = useState(0);
  const [canClaim, setCanClaim] = useState(false);
  const [highestStreak, setHighestStreak] = useState(0);
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [lastReward, setLastReward] = useState<{ reward: number; bonus?: string } | null>(null);
  const addQuack = useGameStore((state) => state.addQuack);

  useEffect(() => {
    if (isOpen && telegramId) {
      loadStreak();
    }
  }, [isOpen, telegramId]);

  const loadStreak = async () => {
    setLoading(true);
    const { data } = await dailyStreakApi.get(telegramId);
    if (data?.success) {
      setStreak(data.streak);
      setCanClaim(data.canClaim);
      setHighestStreak(data.highestStreak);
    }
    setLoading(false);
  };

  const handleClaim = async () => {
    if (!canClaim || claiming) return;

    setClaiming(true);
    hapticFeedback('medium');

    const { data } = await dailyStreakApi.claim(telegramId);
    
    if (data?.success) {
      hapticNotification('success');
      setStreak(data.newStreak);
      setCanClaim(false);
      setClaimed(true);
      setLastReward({ reward: data.reward, bonus: data.bonus?.type });
      addQuack(data.reward);

      // Auto-close after showing reward
      setTimeout(() => {
        onClose();
      }, 3000);
    } else {
      hapticNotification('error');
    }
    setClaiming(false);
  };

  const getRewardForDay = (day: number) => {
    const milestone = STREAK_REWARDS.find(r => r.day === day);
    if (milestone) return milestone;
    
    // Default rewards for non-milestone days
    if (day <= 7) return { day, reward: 100 + (day - 1) * 50, icon: '🎁' };
    if (day <= 14) return { day, reward: 200 + (day - 7) * 75, icon: '🎁' };
    if (day <= 21) return { day, reward: 300 + (day - 14) * 100, icon: '🎁' };
    return { day, reward: 500 + (day - 21) * 150, icon: '🎁' };
  };

  const upcomingDays = Array.from({ length: 7 }, (_, i) => streak + i + 1);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-gray-800 rounded-2xl p-6 max-w-sm w-full relative"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="text-center mb-6">
            <div className="text-4xl mb-2">🔥</div>
            <h2 className="text-xl font-bold text-white">Daily Streak</h2>
            <p className="text-gray-400 text-sm">Log in daily to earn rewards!</p>
          </div>

          {loading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-yellow-400" />
            </div>
          ) : claimed && lastReward ? (
            // Claimed state
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="text-center py-6"
            >
              <div className="text-6xl mb-4">🎉</div>
              <h3 className="text-2xl font-bold text-yellow-400 mb-2">
                +{lastReward.reward} QUACK!
              </h3>
              {lastReward.bonus && (
                <p className="text-green-400 text-lg">{lastReward.bonus}</p>
              )}
              <p className="text-gray-400 mt-4">Day {streak} streak! 🔥</p>
            </motion.div>
          ) : (
            <>
              {/* Current Streak */}
              <div className="bg-gray-700 rounded-xl p-4 mb-4 text-center">
                <div className="flex items-center justify-center gap-4">
                  <div>
                    <p className="text-gray-400 text-sm">Current Streak</p>
                    <p className="text-3xl font-bold text-yellow-400">{streak} 🔥</p>
                  </div>
                  <div className="w-px h-12 bg-gray-600" />
                  <div>
                    <p className="text-gray-400 text-sm">Best</p>
                    <p className="text-2xl font-bold text-gray-300">{highestStreak}</p>
                  </div>
                </div>
              </div>

              {/* Upcoming Rewards */}
              <div className="mb-6">
                <p className="text-gray-400 text-sm mb-2">Upcoming Rewards</p>
                <div className="grid grid-cols-7 gap-1">
                  {upcomingDays.map((day, i) => {
                    const reward = getRewardForDay(day);
                    const isMilestone = STREAK_REWARDS.some(r => r.day === day);
                    return (
                      <div
                        key={day}
                        className={`p-2 rounded-lg text-center ${
                          i === 0 && canClaim
                            ? 'bg-yellow-500 animate-pulse'
                            : isMilestone
                            ? 'bg-purple-600'
                            : 'bg-gray-700'
                        }`}
                      >
                        <p className="text-xs text-gray-300">D{day}</p>
                        <p className="text-lg">{reward.icon || '🎁'}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Today's Reward */}
              <div className="bg-gradient-to-r from-yellow-500/20 to-orange-500/20 rounded-xl p-4 mb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-300 text-sm">Today's Reward</p>
                    <p className="text-2xl font-bold text-yellow-400">
                      {getRewardForDay(streak + 1).reward} QUACK
                    </p>
                    {getRewardForDay(streak + 1).bonus && (
                      <p className="text-green-400 text-sm">
                        + {getRewardForDay(streak + 1).bonus}
                      </p>
                    )}
                  </div>
                  <div className="text-4xl">
                    {getRewardForDay(streak + 1).icon || '🎁'}
                  </div>
                </div>
              </div>

              {/* Claim Button */}
              <button
                onClick={handleClaim}
                disabled={!canClaim || claiming}
                className={`w-full py-4 rounded-xl font-bold text-lg transition-all ${
                  canClaim
                    ? 'bg-gradient-to-r from-yellow-500 to-orange-500 text-black hover:scale-105 active:scale-95'
                    : 'bg-gray-600 text-gray-400 cursor-not-allowed'
                }`}
              >
                {claiming ? (
                  <span className="animate-pulse">Claiming...</span>
                ) : canClaim ? (
                  '🎁 Claim Reward!'
                ) : (
                  '✅ Come back tomorrow!'
                )}
              </button>
            </>
          )}

          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center rounded-full bg-gray-700 text-gray-400 hover:bg-gray-600"
          >
            ✕
          </button>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
