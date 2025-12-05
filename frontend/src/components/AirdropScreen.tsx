// Duck Duck Jeep - Airdrop Eligibility Screen (Connected to Backend)

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Gift, 
  TrendingUp,
  Star,
  Loader2,
  ChevronRight,
  Sparkles,
  Trophy,
  Users,
  Zap,
  Wallet,
  CheckCircle
} from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { airdropApi } from '../api/client';
import { TelegramDuck } from './TelegramDuck';
import { useTonConnectUI } from '@tonconnect/ui-react';
import { claimAirdrop, getWalletInfo } from '../utils/ton';

interface AirdropData {
  points: number;
  tier: string;
  tierName: string;
  tierIcon: string;
  multiplier: number;
  estimatedTokens: number;
  breakdown: {
    fromEarnings: number;
    fromTasks: number;
    fromReferrals: number;
    fromActivity: number;
    fromPremium: number;
  };
  nextTier: string;
  pointsToNextTier: number;
}

const TIER_COLORS: Record<string, string> = {
  bronze: 'from-amber-700 to-amber-900',
  silver: 'from-gray-300 to-gray-500',
  gold: 'from-yellow-400 to-yellow-600',
  platinum: 'from-purple-400 to-purple-600',
  diamond: 'from-cyan-300 to-blue-500',
};

const TIER_ALLOCATIONS: Record<string, string> = {
  bronze: '100 $QUACK',
  silver: '500 $QUACK',
  gold: '2,500 $QUACK',
  platinum: '10,000 $QUACK',
  diamond: '50,000 $QUACK',
};

export function AirdropScreen() {
  const { player } = useGameStore();
  const [tonConnectUI] = useTonConnectUI();
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [airdropData, setAirdropData] = useState<AirdropData | null>(null);
  const [showBreakdown, setShowBreakdown] = useState(false);

  const walletInfo = getWalletInfo(tonConnectUI);
  const isWalletConnected = !!walletInfo;

  useEffect(() => {
    if (player?.telegramId) {
      fetchAirdropData();
    }
  }, [player?.telegramId]);

  const fetchAirdropData = async () => {
    if (!player?.telegramId) return;
    
    setLoading(true);
    try {
      const response = await airdropApi.getEligibility(String(player.telegramId));
      if (response.data?.eligibility) {
        setAirdropData(response.data.eligibility);
      }
      // Check if already claimed
      if (response.data?.claims && response.data.claims.length > 0) {
        setClaimed(true);
      }
    } catch (error) {
      console.error('Failed to fetch airdrop data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleClaim = async () => {
    if (!player?.telegramId || !isWalletConnected || claiming || claimed) return;
    
    setClaiming(true);
    setClaimError(null);
    
    try {
      const result = await claimAirdrop(tonConnectUI, String(player.telegramId), 1);
      
      if (result.success) {
        setClaimed(true);
        window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('success');
        window.Telegram?.WebApp?.showAlert?.(`🎉 Claimed ${result.claimed?.toLocaleString()} $QUACK tokens!`, () => {});
      } else {
        setClaimError(result.error || 'Claim failed');
        window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('error');
      }
    } catch (error: any) {
      setClaimError(error.message || 'Network error');
    } finally {
      setClaiming(false);
    }
  };

  const handleConnectWallet = () => {
    tonConnectUI.openModal();
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-yellow-400 animate-spin" />
      </div>
    );
  }

  const tierColor = TIER_COLORS[airdropData?.tier || 'bronze'] || TIER_COLORS.bronze;
  const allocation = TIER_ALLOCATIONS[airdropData?.tier || 'bronze'] || '100 $QUACK';
  
  const progressToNext = airdropData?.pointsToNextTier 
    ? Math.max(0, 100 - (airdropData.pointsToNextTier / (airdropData.points + airdropData.pointsToNextTier) * 100))
    : 100;

  return (
    <div className="flex-1 p-4 pb-24 overflow-y-auto">
      {/* Header Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-br from-yellow-500/20 to-orange-600/20 rounded-2xl p-6 mb-6 border border-yellow-500/30"
      >
        <div className="flex items-center gap-4 mb-4">
          <div className="relative">
            <motion.div
              animate={{ 
                boxShadow: ['0 0 20px rgba(234, 179, 8, 0.3)', '0 0 40px rgba(234, 179, 8, 0.5)', '0 0 20px rgba(234, 179, 8, 0.3)']
              }}
              transition={{ duration: 2, repeat: Infinity }}
              className="rounded-full"
            >
              <TelegramDuck size={80} />
            </motion.div>
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="absolute -bottom-1 -right-1 bg-yellow-500 rounded-full p-1"
            >
              <Gift className="w-4 h-4 text-gray-900" />
            </motion.div>
          </div>
          
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-white mb-1">$QUACK Airdrop</h1>
            <p className="text-gray-400 text-sm">Earn points to increase your allocation</p>
          </div>
        </div>
        
        {/* Current Tier Display */}
        <div className={`bg-gradient-to-r ${tierColor} rounded-xl p-4 mb-4`}>
          <div className="flex justify-between items-center mb-2">
            <div>
              <p className="text-sm text-white/80">Your Tier</p>
              <p className="text-xl font-bold text-white flex items-center gap-2">
                <span>{airdropData?.tierIcon}</span>
                {airdropData?.tierName || 'Bronze Duckling'}
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-white/80">Est. Allocation</p>
              <p className="text-xl font-bold text-white">{allocation}</p>
            </div>
          </div>
          
          {airdropData?.nextTier && (
            <div className="mt-3">
              <div className="flex justify-between text-xs text-white/70 mb-1">
                <span>Progress to {airdropData.nextTier.charAt(0).toUpperCase() + airdropData.nextTier.slice(1)}</span>
                <span>{progressToNext.toFixed(0)}%</span>
              </div>
              <div className="h-2 bg-black/30 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progressToNext}%` }}
                  transition={{ duration: 1, ease: 'easeOut' }}
                  className="h-full bg-white rounded-full"
                />
              </div>
              <p className="text-xs text-white/60 mt-1 text-center">
                {airdropData.pointsToNextTier.toLocaleString()} more points needed
              </p>
            </div>
          )}
        </div>

        {/* Points Display */}
        <div className="bg-gray-800/50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-yellow-500/20 rounded-full flex items-center justify-center">
                <Star className="w-5 h-5 text-yellow-400" />
              </div>
              <div>
                <p className="text-sm text-gray-400">Total Points</p>
                <p className="text-2xl font-bold text-white">{airdropData?.points?.toLocaleString() || 0}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-400">Multiplier</p>
              <p className="text-xl font-bold text-yellow-400">{airdropData?.multiplier || 1}x</p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Claim Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="bg-gradient-to-r from-green-600/20 to-emerald-600/20 rounded-2xl p-4 mb-6 border border-green-500/30"
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-green-500/20 rounded-full flex items-center justify-center">
            <Gift className="w-5 h-5 text-green-400" />
          </div>
          <div>
            <h3 className="text-white font-bold">Phase 1 Airdrop</h3>
            <p className="text-sm text-gray-400">
              {claimed ? 'Already claimed!' : 'Claim your $QUACK tokens'}
            </p>
          </div>
        </div>

        {claimError && (
          <div className="bg-red-500/20 border border-red-500/30 rounded-lg p-3 mb-4">
            <p className="text-red-400 text-sm">{claimError}</p>
          </div>
        )}

        {isWalletConnected ? (
          <div>
            <div className="bg-gray-800/50 rounded-lg p-3 mb-3">
              <p className="text-xs text-gray-400">Connected Wallet</p>
              <p className="text-white font-mono text-sm truncate">
                {walletInfo?.address?.slice(0, 8)}...{walletInfo?.address?.slice(-6)}
              </p>
            </div>
            
            <button
              onClick={handleClaim}
              disabled={claiming || claimed}
              className={`w-full py-4 rounded-xl font-bold text-lg transition-all ${
                claimed
                  ? 'bg-green-600 text-white cursor-default'
                  : claiming
                  ? 'bg-gray-600 text-gray-300 cursor-wait'
                  : 'bg-gradient-to-r from-green-500 to-emerald-500 text-white hover:scale-[1.02] active:scale-[0.98]'
              }`}
            >
              {claimed ? (
                <span className="flex items-center justify-center gap-2">
                  <CheckCircle className="w-5 h-5" />
                  Claimed!
                </span>
              ) : claiming ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Claiming...
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <Gift className="w-5 h-5" />
                  Claim {airdropData?.estimatedTokens?.toLocaleString() || 0} $QUACK
                </span>
              )}
            </button>
          </div>
        ) : (
          <button
            onClick={handleConnectWallet}
            className="w-full py-4 rounded-xl font-bold text-lg bg-gradient-to-r from-blue-500 to-purple-500 text-white hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            <span className="flex items-center justify-center gap-2">
              <Wallet className="w-5 h-5" />
              Connect TON Wallet to Claim
            </span>
          </button>
        )}

        <p className="text-xs text-gray-400 text-center mt-3">
          💡 Tokens will be distributed after TGE (Token Generation Event)
        </p>
      </motion.div>

      {/* Points Breakdown */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-gray-800/50 rounded-2xl p-4 mb-6"
      >
        <button
          onClick={() => setShowBreakdown(!showBreakdown)}
          className="w-full flex items-center justify-between"
        >
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-green-400" />
            <span className="text-white font-semibold">Points Breakdown</span>
          </div>
          <ChevronRight className={`w-5 h-5 text-gray-400 transition-transform ${showBreakdown ? 'rotate-90' : ''}`} />
        </button>

        {showBreakdown && airdropData?.breakdown && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="mt-4 space-y-3"
          >
            <BreakdownRow 
              icon={<Zap className="w-4 h-4" />}
              label="From Earnings"
              value={airdropData.breakdown.fromEarnings}
              color="text-yellow-400"
            />
            <BreakdownRow 
              icon={<Trophy className="w-4 h-4" />}
              label="From Tasks"
              value={airdropData.breakdown.fromTasks}
              color="text-blue-400"
            />
            <BreakdownRow 
              icon={<Users className="w-4 h-4" />}
              label="From Referrals"
              value={airdropData.breakdown.fromReferrals}
              color="text-purple-400"
            />
            <BreakdownRow 
              icon={<Star className="w-4 h-4" />}
              label="From Activity"
              value={airdropData.breakdown.fromActivity}
              color="text-green-400"
            />
            {airdropData.breakdown.fromPremium > 0 && (
              <BreakdownRow 
                icon={<Sparkles className="w-4 h-4" />}
                label="Premium Bonus"
                value={airdropData.breakdown.fromPremium}
                color="text-pink-400"
              />
            )}
          </motion.div>
        )}
      </motion.div>

      {/* How to Earn More */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-gray-800/50 rounded-2xl p-4 mb-6"
      >
        <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-yellow-400" />
          How to Earn More Points
        </h3>
        
        <div className="space-y-3">
          <EarnTip 
            title="Earn QUACK"
            description="1 point per 1,000 QUACK earned"
            icon="💰"
          />
          <EarnTip 
            title="Complete Tasks"
            description="100 points per task completed"
            icon="✅"
          />
          <EarnTip 
            title="Invite Friends"
            description="500 points per referral"
            icon="👥"
          />
          <EarnTip 
            title="Stay Active"
            description="50 points per day played"
            icon="📅"
          />
          <EarnTip 
            title="Go Premium"
            description="2,000 bonus points"
            icon="⭐"
          />
        </div>
      </motion.div>

      {/* Tier Overview */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-gray-800/50 rounded-2xl p-4"
      >
        <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
          <Trophy className="w-5 h-5 text-yellow-400" />
          Airdrop Tiers
        </h3>
        
        <div className="space-y-2">
          {Object.entries(TIER_ALLOCATIONS).map(([tier, alloc]) => {
            const isCurrentTier = tier === airdropData?.tier;
            const tierMin = { bronze: 0, silver: 10000, gold: 25000, platinum: 50000, diamond: 100000 }[tier] || 0;
            
            return (
              <div 
                key={tier}
                className={`flex items-center justify-between p-3 rounded-lg ${
                  isCurrentTier ? `bg-gradient-to-r ${TIER_COLORS[tier]} bg-opacity-30` : 'bg-gray-700/30'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-lg">{
                    tier === 'bronze' ? '🥉' :
                    tier === 'silver' ? '🥈' :
                    tier === 'gold' ? '🥇' :
                    tier === 'platinum' ? '🌟' : '💎'
                  }</span>
                  <div>
                    <p className={`font-medium ${isCurrentTier ? 'text-white' : 'text-gray-300'}`}>
                      {tier.charAt(0).toUpperCase() + tier.slice(1)}
                    </p>
                    <p className="text-xs text-gray-400">{tierMin.toLocaleString()}+ points</p>
                  </div>
                </div>
                <span className={`font-bold ${isCurrentTier ? 'text-white' : 'text-gray-400'}`}>
                  {alloc}
                </span>
              </div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}

function BreakdownRow({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: number; color: string }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <div className={`${color}`}>{icon}</div>
        <span className="text-gray-400 text-sm">{label}</span>
      </div>
      <span className="text-white font-medium">{value.toLocaleString()}</span>
    </div>
  );
}

function EarnTip({ title, description, icon }: { title: string; description: string; icon: string }) {
  return (
    <div className="flex items-center gap-3 p-2 bg-gray-700/30 rounded-lg">
      <span className="text-2xl">{icon}</span>
      <div>
        <p className="text-white font-medium text-sm">{title}</p>
        <p className="text-gray-400 text-xs">{description}</p>
      </div>
    </div>
  );
}

export default AirdropScreen;
