// Duck Duck Jeep - Payout Info Component
// Shows the weekly payout pool and user eligibility

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Star, Clock, CheckCircle, XCircle, Wallet, TrendingUp, Calendar } from 'lucide-react';
import { payoutsApi } from '../api/client';
import { useGameStore } from '../store/gameStore';

interface PoolInfo {
  balance_stars: number;
  total_contributed: number;
  total_distributed: number;
  next_payout_at: string;
  payout_schedule: string;
}

interface EligibilityCriteria {
  accountAge: { required: number; current: number; met: boolean; label: string };
  totalTaps: { required: number; current: number; met: boolean; label: string };
  tasksCompleted: { required: number; current: number; met: boolean; label: string };
  recentActivity: { required: string; current: string; met: boolean; label: string };
  walletConnected: { required: boolean; current: boolean; met: boolean; label: string };
}

interface Eligibility {
  isEligible: boolean;
  canReceivePayout: boolean;
  walletAddress: string | null;
  totalPayoutsReceived: number;
  criteria: EligibilityCriteria;
}

export function PayoutInfo() {
  const { player } = useGameStore();
  const [pool, setPool] = useState<PoolInfo | null>(null);
  const [eligibility, setEligibility] = useState<Eligibility | null>(null);
  const [loading, setLoading] = useState(true);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    loadPayoutInfo();
  }, [player?.telegramId]);

  const loadPayoutInfo = async () => {
    setLoading(true);
    try {
      // Always load pool info
      const poolRes = await payoutsApi.getPool();
      console.log('Pool response:', poolRes);
      
      if (poolRes.data?.pool) {
        setPool(poolRes.data.pool);
      }
      
      // Only load eligibility if we have a player
      if (player?.telegramId) {
        const eligRes = await payoutsApi.getEligibility(String(player.telegramId));
        console.log('Eligibility response:', eligRes);
        if (eligRes.data?.eligibility) {
          setEligibility(eligRes.data.eligibility);
        }
      }
    } catch (error) {
      console.error('Failed to load payout info:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatTimeUntil = (dateStr: string) => {
    const target = new Date(dateStr);
    const now = new Date();
    const diff = target.getTime() - now.getTime();
    
    if (diff <= 0) return 'Now!';
    
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    
    if (days > 0) return `${days}d ${hours}h`;
    return `${hours}h`;
  };

  if (loading) {
    return (
      <div className="bg-gradient-to-r from-yellow-600/20 to-orange-600/20 rounded-2xl p-4 mb-4 border border-yellow-500/30 animate-pulse">
        <div className="h-20 bg-gray-700/50 rounded-xl" />
      </div>
    );
  }

  if (!pool) return null;

  const criteriaList = eligibility?.criteria ? [
    { key: 'accountAge', ...eligibility.criteria.accountAge, icon: Calendar },
    { key: 'totalTaps', ...eligibility.criteria.totalTaps, icon: TrendingUp },
    { key: 'tasksCompleted', ...eligibility.criteria.tasksCompleted, icon: CheckCircle },
    { key: 'recentActivity', ...eligibility.criteria.recentActivity, icon: Clock },
    { key: 'walletConnected', ...eligibility.criteria.walletConnected, icon: Wallet },
  ] : [];

  const metCount = criteriaList.filter(c => c.met).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gradient-to-r from-yellow-600/20 to-orange-600/20 rounded-2xl p-4 mb-4 border border-yellow-500/30"
    >
      {/* Header with Pool Balance */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-full bg-yellow-500/20 flex items-center justify-center">
            <Star className="w-5 h-5 text-yellow-400" />
          </div>
          <div>
            <h3 className="text-white font-bold">Weekly Payout Pool</h3>
            <p className="text-gray-400 text-xs">{pool.payout_schedule}</p>
          </div>
        </div>
        <div className="text-right">
          <div className="flex items-center gap-1 text-yellow-400 font-bold text-xl">
            <Star className="w-5 h-5 fill-yellow-400" />
            <span>{pool.balance_stars.toLocaleString()}</span>
          </div>
          <p className="text-gray-400 text-xs">Stars in pool</p>
        </div>
      </div>

      {/* Countdown to Next Payout */}
      <div className="bg-gray-800/50 rounded-xl p-3 mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-blue-400" />
          <span className="text-gray-300 text-sm">Next payout in</span>
        </div>
        <span className="text-blue-400 font-bold">{formatTimeUntil(pool.next_payout_at)}</span>
      </div>

      {/* Eligibility Status */}
      {eligibility && (
        <div 
          className="cursor-pointer"
          onClick={() => setShowDetails(!showDetails)}
        >
          <div className={`rounded-xl p-3 flex items-center justify-between ${
            eligibility.isEligible 
              ? 'bg-green-500/20 border border-green-500/30' 
              : 'bg-gray-700/50 border border-gray-600'
          }`}>
            <div className="flex items-center gap-2">
              {eligibility.isEligible ? (
                <CheckCircle className="w-5 h-5 text-green-400" />
              ) : (
                <XCircle className="w-5 h-5 text-gray-400" />
              )}
              <div>
                <span className={`font-semibold ${eligibility.isEligible ? 'text-green-400' : 'text-gray-300'}`}>
                  {eligibility.isEligible ? 'You\'re Eligible!' : 'Not Yet Eligible'}
                </span>
                <p className="text-xs text-gray-400">
                  {metCount}/{criteriaList.length} requirements met
                </p>
              </div>
            </div>
            <div className="text-gray-400 text-sm">
              {showDetails ? '▲' : '▼'}
            </div>
          </div>

          {/* Expandable Criteria List */}
          {showDetails && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-3 space-y-2"
            >
              {criteriaList.map((criteria) => (
                <div
                  key={criteria.key}
                  className={`flex items-center justify-between p-2 rounded-lg ${
                    criteria.met ? 'bg-green-500/10' : 'bg-gray-700/30'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <criteria.icon className={`w-4 h-4 ${criteria.met ? 'text-green-400' : 'text-gray-500'}`} />
                    <span className={`text-sm ${criteria.met ? 'text-green-300' : 'text-gray-400'}`}>
                      {criteria.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs ${criteria.met ? 'text-green-400' : 'text-gray-500'}`}>
                      {typeof criteria.current === 'number' 
                        ? `${criteria.current}/${criteria.required}`
                        : criteria.current}
                    </span>
                    {criteria.met ? (
                      <CheckCircle className="w-4 h-4 text-green-400" />
                    ) : (
                      <XCircle className="w-4 h-4 text-gray-500" />
                    )}
                  </div>
                </div>
              ))}
              
              {eligibility.totalPayoutsReceived > 0 && (
                <div className="mt-2 p-2 bg-yellow-500/10 rounded-lg flex items-center justify-between">
                  <span className="text-yellow-300 text-sm">Total Earned</span>
                  <div className="flex items-center gap-1 text-yellow-400 font-bold">
                    <Star className="w-4 h-4 fill-yellow-400" />
                    <span>{eligibility.totalPayoutsReceived.toLocaleString()}</span>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </div>
      )}

      {/* Revenue Split Info */}
      <div className="mt-3 pt-3 border-t border-gray-700/50">
        <p className="text-gray-500 text-xs text-center">
          30% of all purchases go to the payout pool • Distributed every Monday
        </p>
      </div>
    </motion.div>
  );
}
