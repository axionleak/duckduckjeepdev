// Duck Duck Jeep - Leaderboard Screen with Prizes

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Trophy, 
  Medal, 
  Crown, 
  Flame,
  TrendingUp,
  Clock,
  Gift,
  Users,
  Star
} from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { TelegramDuck } from './TelegramDuck';

interface LeaderboardEntry {
  position: number;
  username: string;
  totalQuack: number;
  duck: string;
  rank: string;
  isCurrentUser?: boolean;
}

interface Prize {
  rank: number;
  badge: string;
  title: string;
}

// Recognition tiers (no false promises of coins)
const RECOGNITION_TIERS: Prize[] = [
  { rank: 1, badge: '🏆', title: 'Champion Duck' },
  { rank: 2, badge: '🥈', title: 'Elite Duck' },
  { rank: 3, badge: '🥉', title: 'Master Duck' },
  { rank: 10, badge: '⭐', title: 'Top 10' },
  { rank: 50, badge: '🌟', title: 'Top 50' },
  { rank: 100, badge: '✨', title: 'Top 100' },
];

// Mock leaderboard data - will be replaced with API call
const API_URL = import.meta.env.VITE_API_URL || 'https://duckduckjeep-api-8e2278289f0b.herokuapp.com/api';

export function LeaderboardScreen() {
  const { player } = useGameStore();
  const [activeTab, setActiveTab] = useState<'global' | 'weekly' | 'friends'>('global');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [_loading, setLoading] = useState(true);
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, mins: 0, secs: 0 });
  const [showPrizes, setShowPrizes] = useState(false);
  const [userPosition, setUserPosition] = useState(0);
  
  // Fetch leaderboard data
  useEffect(() => {
    fetchLeaderboard();
  }, [activeTab, player?.telegramId]);
  
  const fetchLeaderboard = async () => {
    setLoading(true);
    try {
      let endpoint: string;
      if (activeTab === 'friends') {
        endpoint = `/leaderboard/friends/${player?.telegramId}`;
      } else if (activeTab === 'weekly') {
        endpoint = '/leaderboard/weekly';
      } else {
        endpoint = '/leaderboard/global';
      }
      
      const response = await fetch(`${API_URL}${endpoint}`);
      const data = await response.json();
      
      if (data.success && data.leaderboard) {
        const entries: LeaderboardEntry[] = data.leaderboard.map((entry: any) => ({
          position: entry.position,
          username: entry.username || 'Anonymous',
          totalQuack: entry.totalTaps || entry.totalQuack || entry.weeklyEarned || 0,
          duck: entry.duck || 'snowbird',
          rank: entry.rank || 'Bronze Duckling',
          isCurrentUser: entry.telegramId === String(player?.telegramId) || entry.isCurrentUser,
        }));
        setLeaderboard(entries);
        
        // Find user position
        const userEntry = entries.find(e => e.isCurrentUser);
        if (userEntry) {
          setUserPosition(userEntry.position);
        }
      }
    } catch (error) {
      console.error('Failed to fetch leaderboard:', error);
      // Keep existing data on error
    } finally {
      setLoading(false);
    }
  };
  
  // Calculate user's recognition tier
  const userTier = RECOGNITION_TIERS.find(p => userPosition <= p.rank);
  
  // Countdown timer
  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date();
      const dayOfWeek = now.getUTCDay();
      const daysUntilSunday = 7 - dayOfWeek;
      const sunday = new Date(now);
      sunday.setUTCDate(now.getUTCDate() + daysUntilSunday);
      sunday.setUTCHours(23, 59, 59, 999);
      
      const diff = sunday.getTime() - now.getTime();
      
      return {
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        mins: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
        secs: Math.floor((diff % (1000 * 60)) / 1000),
      };
    };
    
    setTimeLeft(calculateTimeLeft());
    const timer = setInterval(() => setTimeLeft(calculateTimeLeft()), 1000);
    return () => clearInterval(timer);
  }, []);
  
  const formatNumber = (num: number): string => {
    if (num >= 1000000000) return (num / 1000000000).toFixed(1) + 'B';
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };
  
  const getPositionIcon = (position: number) => {
    switch (position) {
      case 1: return <Crown className="w-6 h-6 text-yellow-400" />;
      case 2: return <Medal className="w-6 h-6 text-gray-300" />;
      case 3: return <Medal className="w-6 h-6 text-amber-600" />;
      default: return <span className="text-gray-400 font-bold">#{position}</span>;
    }
  };
  
  const getPositionBg = (position: number) => {
    switch (position) {
      case 1: return 'bg-gradient-to-r from-yellow-500/30 to-amber-500/30 border-yellow-500/50';
      case 2: return 'bg-gradient-to-r from-gray-400/20 to-gray-500/20 border-gray-400/50';
      case 3: return 'bg-gradient-to-r from-amber-600/20 to-orange-600/20 border-amber-600/50';
      default: return 'bg-gray-800/50 border-gray-700';
    }
  };

  return (
    <div className="flex-1 pb-24 overflow-hidden flex flex-col">
      {/* Header with Prize Pool */}
      <div className="bg-gradient-to-b from-purple-900/50 to-transparent p-4 pt-6">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Trophy className="w-7 h-7 text-yellow-400" />
            Leaderboard
          </h1>
          <motion.button
            onClick={() => setShowPrizes(!showPrizes)}
            className="bg-yellow-500/20 px-3 py-1.5 rounded-xl flex items-center gap-2 text-yellow-400"
            whileTap={{ scale: 0.95 }}
          >
            <Gift className="w-4 h-4" />
            <span className="text-sm font-medium">Prizes</span>
          </motion.button>
        </div>
        
        {/* Countdown */}
        <div className="bg-gray-800/60 rounded-xl p-3 mb-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 text-gray-400">
              <Clock className="w-4 h-4" />
              <span className="text-sm">Weekly reset in</span>
            </div>
            <Flame className="w-5 h-5 text-orange-400 animate-pulse" />
          </div>
          <div className="grid grid-cols-4 gap-2">
            {Object.entries(timeLeft).map(([unit, value]) => (
              <div key={unit} className="bg-gray-900/60 rounded-lg p-2 text-center">
                <p className="text-xl font-bold text-white">{value}</p>
                <p className="text-[10px] text-gray-500 uppercase">{unit}</p>
              </div>
            ))}
          </div>
        </div>
        
        {/* Tabs */}
        <div className="flex gap-2 bg-gray-800/50 p-1 rounded-xl">
          {[
            { id: 'global', label: 'Global', icon: <TrendingUp className="w-4 h-4" /> },
            { id: 'weekly', label: 'Weekly', icon: <Trophy className="w-4 h-4" /> },
            { id: 'friends', label: 'Friends', icon: <Users className="w-4 h-4" /> },
          ].map((tab) => (
            <motion.button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as 'global' | 'weekly' | 'friends')}
              className={`flex-1 py-2 px-3 rounded-lg flex items-center justify-center gap-2 text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-yellow-500 text-black'
                  : 'text-gray-400 hover:text-white'
              }`}
              whileTap={{ scale: 0.95 }}
            >
              {tab.icon}
              {tab.label}
            </motion.button>
          ))}
        </div>
      </div>
      
      {/* Prizes Modal */}
      <AnimatePresence>
        {showPrizes && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="px-4 overflow-hidden"
          >
            <div className="bg-gradient-to-br from-purple-600/20 to-pink-600/20 rounded-xl p-4 mb-4 border border-purple-500/30">
              <h3 className="font-bold text-white mb-3 flex items-center gap-2">
                <Star className="w-5 h-5 text-yellow-400" />
                Weekly Recognition
              </h3>
              <div className="space-y-2">
                {RECOGNITION_TIERS.map((tier) => (
                  <div key={tier.rank} className="flex items-center justify-between bg-gray-800/50 rounded-lg p-2">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{tier.badge}</span>
                      <span className="text-gray-300 text-sm">{tier.title}</span>
                    </div>
                    <div className="text-right">
                      <p className="text-gray-400 text-sm">Top {tier.rank}</p>
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-gray-400 text-xs mt-3 text-center">Compete for recognition! Payouts distributed from the payout pool.</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Your Rank Card */}
      <div className="px-4 mb-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-yellow-500/20 to-orange-500/20 rounded-xl p-4 border border-yellow-500/30"
        >
          <div className="flex items-center gap-3">
            <div className="relative">
              <TelegramDuck size={50} />
              <div className="absolute -bottom-1 -right-1 bg-yellow-500 text-black text-xs font-bold px-1.5 py-0.5 rounded-full">
                #{userPosition}
              </div>
            </div>
            <div className="flex-1">
              <p className="text-white font-bold">{player?.username || 'You'}</p>
              <p className="text-yellow-400 text-sm">{formatNumber(player?.totalEarned || 0)} coins</p>
            </div>
            {userTier && (
              <div className="text-right">
                <p className="text-xs text-gray-400">Your tier</p>
                <p className="text-green-400 font-bold text-lg">{userTier.badge}</p>
                <p className="text-gray-400 text-xs">{userTier.title}</p>
              </div>
            )}
          </div>
        </motion.div>
      </div>
      
      {/* Leaderboard List */}
      <div className="flex-1 overflow-y-auto px-4 space-y-2">
        {leaderboard.slice(0, 50).map((entry, index) => (
          <motion.div
            key={entry.position}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.02 }}
            className={`rounded-xl p-3 border ${getPositionBg(entry.position)} ${
              entry.isCurrentUser ? 'ring-2 ring-yellow-400' : ''
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 flex justify-center">
                {getPositionIcon(entry.position)}
              </div>
              
              <div className="w-10 h-10 bg-gray-700 rounded-full flex items-center justify-center text-xl">
                🦆
              </div>
              
              <div className="flex-1">
                <p className={`font-medium ${entry.isCurrentUser ? 'text-yellow-400' : 'text-white'}`}>
                  {entry.username}
                  {entry.isCurrentUser && ' (You)'}
                </p>
                <p className="text-xs text-gray-400">{entry.rank}</p>
              </div>
              
              <div className="text-right">
                <p className="text-yellow-400 font-bold">{formatNumber(entry.totalQuack)}</p>
                {RECOGNITION_TIERS.find(p => entry.position <= p.rank) && (
                  <p className="text-gray-400 text-xs">
                    {RECOGNITION_TIERS.find(p => entry.position <= p.rank)?.badge} {RECOGNITION_TIERS.find(p => entry.position <= p.rank)?.title}
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        ))}
        
        {/* Load more indicator */}
        <div className="text-center py-4">
          <p className="text-gray-500 text-sm">Showing top 50 players</p>
        </div>
      </div>
    </div>
  );
}

export default LeaderboardScreen;
