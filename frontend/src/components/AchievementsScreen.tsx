// Duck Duck Jeep - Achievements Screen Component

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, Check } from 'lucide-react';
import { useGameStore } from '../store/gameStore';

const API_URL = import.meta.env.VITE_API_URL || 'https://duckduckjeep-api-8e2278289f0b.herokuapp.com';

interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  requirement: number;
  reward: number;
  unlocked: boolean;
  unlockedAt: number | null;
  progress: number;
  current: number;
}

const CATEGORY_ICONS: Record<string, string> = {
  tapping: '👆',
  earning: '💰',
  streak: '🔥',
  social: '👥',
  racing: '🏎️',
  wheel: '🎰',
  special: '⭐'
};

const CATEGORY_NAMES: Record<string, string> = {
  tapping: 'Tapping',
  earning: 'Earning',
  streak: 'Streaks',
  social: 'Social',
  racing: 'Racing',
  wheel: 'Ducky Lottery',
  special: 'Special'
};

export function AchievementsScreen() {
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [grouped, setGrouped] = useState<Record<string, Achievement[]>>({});
  const [stats, setStats] = useState({ unlocked: 0, total: 0, percentage: 0 });
  const [activeCategory, setActiveCategory] = useState('all');
  const [selectedAchievement, setSelectedAchievement] = useState<Achievement | null>(null);
  const [loading, setLoading] = useState(true);
  const [newUnlocks, setNewUnlocks] = useState<Achievement[]>([]);
  
  const { player } = useGameStore();

  useEffect(() => {
    if (player?.telegramId) {
      fetchAchievements();
      checkAchievements();
    }
  }, [player?.telegramId]);

  const fetchAchievements = async () => {
    try {
      const response = await fetch(`${API_URL}/api/achievements/${player?.telegramId}`);
      const data = await response.json();
      if (data.success) {
        setAchievements(data.achievements);
        setGrouped(data.grouped);
        setStats(data.stats);
      }
    } catch (error) {
      console.error('Failed to fetch achievements:', error);
    } finally {
      setLoading(false);
    }
  };

  const checkAchievements = async () => {
    try {
      const response = await fetch(`${API_URL}/api/achievements/check`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ telegramId: String(player?.telegramId) })
      });
      const data = await response.json();
      if (data.success && data.newlyUnlocked.length > 0) {
        setNewUnlocks(data.newlyUnlocked);
        // Refresh achievements
        fetchAchievements();
      }
    } catch (error) {
      console.error('Failed to check achievements:', error);
    }
  };

  const categories = ['all', ...Object.keys(CATEGORY_NAMES)];
  
  const filteredAchievements = activeCategory === 'all' 
    ? achievements 
    : grouped[activeCategory] || [];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-b from-yellow-400 to-orange-500">
        <div className="animate-spin text-6xl">🏆</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-yellow-400 to-orange-500 pb-24">
      {/* Header */}
      <div className="bg-gradient-to-r from-amber-500 to-orange-600 p-4 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Trophy className="w-6 h-6" />
              Achievements
            </h1>
            <p className="text-amber-100 text-sm">Collect them all!</p>
          </div>
          
          <div className="text-right">
            <div className="text-2xl font-bold">{stats.unlocked}/{stats.total}</div>
            <div className="text-amber-100 text-sm">{stats.percentage}% Complete</div>
          </div>
        </div>
        
        {/* Progress Bar */}
        <div className="mt-3 bg-white/20 rounded-full h-3 overflow-hidden">
          <motion.div
            className="h-full bg-white rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${stats.percentage}%` }}
            transition={{ duration: 1, ease: 'easeOut' }}
          />
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex gap-2 p-4 overflow-x-auto">
        {categories.map(cat => (
          <motion.button
            key={cat}
            whileTap={{ scale: 0.95 }}
            onClick={() => setActiveCategory(cat)}
            className={`px-3 py-2 rounded-full font-bold whitespace-nowrap text-sm ${
              activeCategory === cat
                ? 'bg-white text-orange-600 shadow-lg'
                : 'bg-white/30 text-white'
            }`}
          >
            {cat === 'all' ? '🏆 All' : `${CATEGORY_ICONS[cat]} ${CATEGORY_NAMES[cat]}`}
          </motion.button>
        ))}
      </div>

      {/* Achievements Grid */}
      <div className="px-4 grid grid-cols-2 gap-3">
        {filteredAchievements.map((achievement, index) => (
          <motion.div
            key={achievement.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            onClick={() => setSelectedAchievement(achievement)}
            className={`bg-white rounded-xl p-3 shadow-lg cursor-pointer relative overflow-hidden ${
              achievement.unlocked ? 'ring-2 ring-yellow-400' : 'opacity-80'
            }`}
          >
            {/* Unlocked Badge */}
            {achievement.unlocked && (
              <div className="absolute top-1 right-1">
                <Check className="w-5 h-5 text-green-500" />
              </div>
            )}
            
            {/* Icon */}
            <div className={`text-3xl mb-2 ${!achievement.unlocked ? 'grayscale' : ''}`}>
              {achievement.unlocked ? achievement.icon : '🔒'}
            </div>
            
            {/* Name */}
            <h3 className="font-bold text-sm text-gray-800 truncate">
              {achievement.name}
            </h3>
            
            {/* Progress */}
            {!achievement.unlocked && (
              <div className="mt-2">
                <div className="bg-gray-200 rounded-full h-2 overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full"
                    style={{ width: `${achievement.progress}%` }}
                  />
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  {achievement.progress}%
                </p>
              </div>
            )}
            
            {/* Reward */}
            <div className="flex items-center gap-1 mt-2 text-xs text-gray-600">
              <span>🪙</span>
              <span>{achievement.reward.toLocaleString()}</span>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Achievement Detail Modal */}
      <AnimatePresence>
        {selectedAchievement && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4"
            onClick={() => setSelectedAchievement(null)}
          >
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.5, opacity: 0 }}
              className={`bg-white rounded-3xl p-6 text-center max-w-sm w-full ${
                selectedAchievement.unlocked ? 'ring-4 ring-yellow-400' : ''
              }`}
              onClick={e => e.stopPropagation()}
            >
              <div className={`text-6xl mb-4 ${!selectedAchievement.unlocked ? 'grayscale' : ''}`}>
                {selectedAchievement.icon}
              </div>
              
              <h2 className="text-xl font-bold text-gray-800 mb-2">
                {selectedAchievement.name}
              </h2>
              
              <p className="text-gray-600 mb-4">
                {selectedAchievement.description}
              </p>
              
              {selectedAchievement.unlocked ? (
                <div className="bg-green-100 text-green-700 rounded-lg py-2 px-4 mb-4">
                  ✅ Unlocked!
                </div>
              ) : (
                <div className="mb-4">
                  <div className="bg-gray-200 rounded-full h-3 overflow-hidden mb-2">
                    <div 
                      className="h-full bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full"
                      style={{ width: `${selectedAchievement.progress}%` }}
                    />
                  </div>
                  <p className="text-gray-500 text-sm">
                    {selectedAchievement.current?.toLocaleString()} / {selectedAchievement.requirement.toLocaleString()}
                  </p>
                </div>
              )}
              
              <div className="flex items-center justify-center gap-2 text-lg text-gray-700 mb-4">
                <span>Reward:</span>
                <span className="font-bold">🪙 {selectedAchievement.reward.toLocaleString()}</span>
              </div>
              
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => setSelectedAchievement(null)}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-white font-bold"
              >
                Close
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* New Unlock Notification */}
      <AnimatePresence>
        {newUnlocks.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 100 }}
            className="fixed bottom-28 left-4 right-4 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-2xl p-4 shadow-2xl z-50"
          >
            <div className="flex items-center gap-3">
              <div className="text-4xl">{newUnlocks[0].icon}</div>
              <div className="flex-1">
                <p className="font-bold text-white">Achievement Unlocked!</p>
                <p className="text-white/80 text-sm">{newUnlocks[0].name}</p>
              </div>
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => setNewUnlocks([])}
                className="bg-white/20 rounded-full px-4 py-2 text-white font-bold"
              >
                +{newUnlocks[0].reward} 🪙
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default AchievementsScreen;
