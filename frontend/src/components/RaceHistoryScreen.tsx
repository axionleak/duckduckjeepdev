// Duck Duck Jeep - Race History Screen
// Shows user's past races, wins, and earnings

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  ArrowLeft, 
  Trophy, 
  Target, 
  Zap, 
  Gift, 
  TrendingUp,
  Calendar,
  Crown,
  Medal
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'https://duckduckjeep-api-8e2278289f0b.herokuapp.com';

interface RaceStats {
  totalRaces: number;
  wins: number;
  winRate: string;
  totalEarnings: string;
  totalTaps: number;
  mysteryBoxes: number;
  bestPosition: number | null;
}

interface RaceHistoryItem {
  position: number;
  taps: number;
  prizeTon: number;
  entryFeeTon: number;
  playerCount: number;
  potAmountTon: number;
  mysteryBoxAwarded: boolean;
  date: string;
}

interface RaceHistoryScreenProps {
  telegramId: string;
  onBack: () => void;
}

export default function RaceHistoryScreen({ telegramId, onBack }: RaceHistoryScreenProps) {
  const [stats, setStats] = useState<RaceStats | null>(null);
  const [history, setHistory] = useState<RaceHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchHistory();
  }, [telegramId]);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/api/ton-racing/my-history/${telegramId}?limit=50`);
      const data = await res.json();
      
      if (data.success) {
        setStats(data.stats);
        setHistory(data.history);
      } else {
        setError(data.error || 'Failed to load history');
      }
    } catch (err) {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  };

  const getPositionIcon = (position: number) => {
    if (position === 1) return <Crown className="w-5 h-5 text-yellow-400" />;
    if (position === 2) return <Medal className="w-5 h-5 text-gray-300" />;
    if (position === 3) return <Medal className="w-5 h-5 text-amber-600" />;
    return <span className="text-gray-400 font-bold">#{position}</span>;
  };

  const getPositionColor = (position: number) => {
    if (position === 1) return 'bg-gradient-to-r from-yellow-500/20 to-yellow-600/20 border-yellow-500/50';
    if (position === 2) return 'bg-gradient-to-r from-gray-400/20 to-gray-500/20 border-gray-400/50';
    if (position === 3) return 'bg-gradient-to-r from-amber-500/20 to-amber-600/20 border-amber-500/50';
    return 'bg-slate-800/60 border-slate-700';
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center">
        <div className="animate-spin w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-blue-900 to-slate-900 p-4 pb-24">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={onBack}
          className="p-2 bg-slate-800/60 rounded-xl hover:bg-slate-700/60 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-white" />
        </button>
        <h1 className="text-2xl font-bold text-white">Race History</h1>
      </div>

      {error && (
        <div className="bg-red-500/20 border border-red-500/50 rounded-xl p-4 mb-4 text-red-400 text-center">
          {error}
        </div>
      )}

      {/* Stats Cards */}
      {stats && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-2 gap-3 mb-6"
        >
          <div className="bg-gradient-to-br from-yellow-500/20 to-yellow-600/20 rounded-xl p-4 border border-yellow-500/30">
            <Trophy className="w-6 h-6 text-yellow-400 mb-2" />
            <p className="text-2xl font-bold text-white">{stats.wins}</p>
            <p className="text-yellow-300/70 text-sm">Wins</p>
          </div>
          
          <div className="bg-gradient-to-br from-green-500/20 to-green-600/20 rounded-xl p-4 border border-green-500/30">
            <TrendingUp className="w-6 h-6 text-green-400 mb-2" />
            <p className="text-2xl font-bold text-white">{stats.totalEarnings}</p>
            <p className="text-green-300/70 text-sm">TON Earned</p>
          </div>
          
          <div className="bg-gradient-to-br from-blue-500/20 to-blue-600/20 rounded-xl p-4 border border-blue-500/30">
            <Target className="w-6 h-6 text-blue-400 mb-2" />
            <p className="text-2xl font-bold text-white">{stats.totalRaces}</p>
            <p className="text-blue-300/70 text-sm">Races</p>
          </div>
          
          <div className="bg-gradient-to-br from-purple-500/20 to-purple-600/20 rounded-xl p-4 border border-purple-500/30">
            <Zap className="w-6 h-6 text-purple-400 mb-2" />
            <p className="text-2xl font-bold text-white">{stats.winRate}</p>
            <p className="text-purple-300/70 text-sm">Win Rate</p>
          </div>
        </motion.div>
      )}

      {/* Additional Stats Row */}
      {stats && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex gap-3 mb-6"
        >
          <div className="flex-1 bg-slate-800/60 rounded-xl p-3 text-center border border-slate-700">
            <p className="text-lg font-bold text-cyan-400">{stats.totalTaps.toLocaleString()}</p>
            <p className="text-gray-400 text-xs">Total Taps</p>
          </div>
          <div className="flex-1 bg-slate-800/60 rounded-xl p-3 text-center border border-slate-700">
            <p className="text-lg font-bold text-pink-400">{stats.mysteryBoxes}</p>
            <p className="text-gray-400 text-xs">Mystery Boxes</p>
          </div>
          <div className="flex-1 bg-slate-800/60 rounded-xl p-3 text-center border border-slate-700">
            <p className="text-lg font-bold text-amber-400">#{stats.bestPosition || '-'}</p>
            <p className="text-gray-400 text-xs">Best Finish</p>
          </div>
        </motion.div>
      )}

      {/* Race History List */}
      <h2 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
        <Calendar className="w-5 h-5 text-blue-400" />
        Recent Races
      </h2>

      {history.length === 0 ? (
        <div className="bg-slate-800/60 rounded-xl p-8 text-center border border-slate-700">
          <Trophy className="w-12 h-12 text-gray-500 mx-auto mb-3" />
          <p className="text-gray-400">No races yet</p>
          <p className="text-gray-500 text-sm mt-1">Join a race to see your history!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {history.map((race, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className={`rounded-xl p-4 border ${getPositionColor(race.position)}`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-slate-700/50 flex items-center justify-center">
                    {getPositionIcon(race.position)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-white font-semibold">
                        {race.entryFeeTon} TON Race
                      </span>
                      {race.mysteryBoxAwarded && (
                        <Gift className="w-4 h-4 text-pink-400" />
                      )}
                    </div>
                    <p className="text-gray-400 text-sm">
                      {race.taps} taps • {race.playerCount} players
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  {race.prizeTon > 0 ? (
                    <p className="text-green-400 font-bold">+{race.prizeTon.toFixed(2)} TON</p>
                  ) : (
                    <p className="text-gray-500">-{race.entryFeeTon} TON</p>
                  )}
                  <p className="text-gray-500 text-xs">{formatDate(race.date)}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
