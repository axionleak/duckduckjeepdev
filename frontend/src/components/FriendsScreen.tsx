// Duck Duck Jeep - Friends/Referral Screen

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Users, Copy, Share2, Gift, Trophy, CheckCircle, Loader2 } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { TelegramDuck } from './TelegramDuck';

const API_URL = import.meta.env.VITE_API_URL || 'https://duckduckjeep-api-8e2278289f0b.herokuapp.com/api';

interface Friend {
  username: string;
  quackEarned: number;
  joinedAt: number;
}

interface ReferralData {
  referralCode: string;
  referralLink: string;
  referralCount: number;
  referralEarnings: number;
  referrals: Friend[];
}

export function FriendsScreen() {
  const { player } = useGameStore();
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [referralData, setReferralData] = useState<ReferralData | null>(null);

  useEffect(() => {
    if (player?.telegramId) {
      fetchReferralData();
    }
  }, [player?.telegramId]);

  const fetchReferralData = async () => {
    try {
      const response = await fetch(`${API_URL}/referrals/${player?.telegramId}`);
      const data = await response.json();
      if (data.success) {
        setReferralData({
          referralCode: data.referralCode,
          referralLink: data.referralLink,
          referralCount: data.referralCount,
          referralEarnings: data.referralEarnings,
          referrals: data.referrals,
        });
      }
    } catch (error) {
      console.error('Failed to fetch referral data:', error);
    } finally {
      setLoading(false);
    }
  };

  const referralCode = referralData?.referralCode || player?.referralCode || 'LOADING...';
  const referralLink = `https://t.me/duck_duck_jeep_bot?start=${referralCode}`;
  const friends = referralData?.referrals || [];
  const referralEarnings = referralData?.referralEarnings || 0;

  const handleCopy = () => {
    navigator.clipboard.writeText(referralLink);
    setCopied(true);
    
    // Haptic feedback
    window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('success');
    
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = () => {
    const tg = window.Telegram?.WebApp;
    
    if (tg) {
      // Use Telegram's native share
      tg.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(referralLink)}&text=${encodeURIComponent('🦆 Join me on Duck Duck Jeep and earn $QUACK! Use my referral code!')}`);
    } else if (navigator.share) {
      navigator.share({
        title: 'Duck Duck Jeep',
        text: '🦆 Join me on Duck Duck Jeep and earn $QUACK! Use my referral code!',
        url: referralLink,
      });
    } else {
      handleCopy();
    }
  };

  // Referral rewards tiers
  const rewardTiers = [
    { friends: 1, reward: 1000, icon: '🥉', bonus: 500 },
    { friends: 3, reward: 3000, icon: '🥈', bonus: 1500 },
    { friends: 5, reward: 5000, icon: '🥇', bonus: 2500 },
    { friends: 10, reward: 10000, icon: '💎', bonus: 5000 },
    { friends: 25, reward: 25000, icon: '👑', bonus: 12500 },
  ];

  const currentFriends = friends.length;

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-yellow-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto pb-20">
      <div className="p-4 space-y-4">
        {/* Header Stats */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-br from-orange-500/20 to-yellow-500/20 rounded-2xl p-4 border border-orange-500/30"
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 bg-orange-500/30 rounded-xl flex items-center justify-center">
              <Users className="w-6 h-6 text-orange-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Invite Friends</h2>
              <p className="text-gray-400 text-sm">Earn $QUACK together!</p>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4 mt-4">
            <div className="bg-black/30 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-orange-400">{currentFriends}</p>
              <p className="text-xs text-gray-400">Friends Joined</p>
            </div>
            <div className="bg-black/30 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-yellow-400">
                {referralEarnings.toLocaleString()}
              </p>
              <p className="text-xs text-gray-400">$QUACK Earned</p>
            </div>
          </div>
        </motion.div>

        {/* Referral Link */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-gray-800/50 rounded-2xl p-4 border border-gray-700"
        >
          <h3 className="text-white font-semibold mb-3">Your Referral Link</h3>
          
          <div className="bg-black/50 rounded-xl p-3 flex items-center gap-2 mb-3">
            <code className="text-sm text-orange-400 flex-1 truncate">{referralLink}</code>
            <button
              onClick={handleCopy}
              className="p-2 bg-orange-500/20 rounded-lg hover:bg-orange-500/30 transition-colors"
            >
              {copied ? (
                <CheckCircle className="w-5 h-5 text-green-400" />
              ) : (
                <Copy className="w-5 h-5 text-orange-400" />
              )}
            </button>
          </div>

          <button
            onClick={handleShare}
            className="w-full bg-gradient-to-r from-orange-500 to-yellow-500 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
          >
            <Share2 className="w-5 h-5" />
            Share with Friends
          </button>
        </motion.div>

        {/* Reward Tiers */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-gray-800/50 rounded-2xl p-4 border border-gray-700"
        >
          <div className="flex items-center gap-2 mb-4">
            <Trophy className="w-5 h-5 text-yellow-400" />
            <h3 className="text-white font-semibold">Referral Rewards</h3>
          </div>

          <div className="space-y-3">
            {rewardTiers.map((tier, index) => {
              const isUnlocked = currentFriends >= tier.friends;
              const isNext = !isUnlocked && (index === 0 || currentFriends >= rewardTiers[index - 1].friends);

              return (
                <div
                  key={tier.friends}
                  className={`flex items-center gap-3 p-3 rounded-xl transition-all ${
                    isUnlocked
                      ? 'bg-green-500/20 border border-green-500/30'
                      : isNext
                      ? 'bg-orange-500/10 border border-orange-500/30'
                      : 'bg-black/30 border border-gray-700/50'
                  }`}
                >
                  <span className="text-2xl">{tier.icon}</span>
                  <div className="flex-1">
                    <p className={`font-semibold ${isUnlocked ? 'text-green-400' : 'text-white'}`}>
                      {tier.friends} Friend{tier.friends > 1 ? 's' : ''}
                    </p>
                    <p className="text-sm text-gray-400">
                      +{tier.reward.toLocaleString()} $QUACK
                    </p>
                  </div>
                  {isUnlocked ? (
                    <CheckCircle className="w-6 h-6 text-green-400" />
                  ) : (
                    <div className="text-sm text-gray-500">
                      {tier.friends - currentFriends} more
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Friends List */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-gray-800/50 rounded-2xl p-4 border border-gray-700"
        >
          <div className="flex items-center gap-2 mb-4">
            <Gift className="w-5 h-5 text-purple-400" />
            <h3 className="text-white font-semibold">Your Friends</h3>
          </div>

          {friends.length > 0 ? (
            <div className="space-y-2">
              {friends.map((friend, index) => (
                <motion.div
                  key={`friend-${index}`}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 * index }}
                  className="flex items-center gap-3 p-3 bg-black/30 rounded-xl"
                >
                  <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-yellow-500 rounded-full flex items-center justify-center overflow-hidden">
                    <TelegramDuck size={36} />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-white">{friend.username}</p>
                    <p className="text-xs text-gray-400">
                      Earned {friend.quackEarned.toLocaleString()} $QUACK
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-green-400">
                      +{Math.floor(friend.quackEarned * 0.1).toLocaleString()}
                    </p>
                    <p className="text-xs text-gray-500">your bonus</p>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <div className="mb-2 flex justify-center"><TelegramDuck size={60} /></div>
              <p className="text-gray-400">No friends yet</p>
              <p className="text-sm text-gray-500">Share your link to get started!</p>
            </div>
          )}
        </motion.div>

        {/* Bonus Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 rounded-2xl p-4 border border-purple-500/30"
        >
          <h3 className="text-white font-semibold mb-2">How It Works</h3>
          <ul className="space-y-2 text-sm text-gray-300">
            <li className="flex items-start gap-2">
              <span className="text-orange-400">1.</span>
              Share your unique referral link with friends
            </li>
            <li className="flex items-start gap-2">
              <span className="text-orange-400">2.</span>
              They join and start tapping for $QUACK
            </li>
            <li className="flex items-start gap-2">
              <span className="text-orange-400">3.</span>
              You earn 10% of everything they mine!
            </li>
            <li className="flex items-start gap-2">
              <span className="text-orange-400">4.</span>
              Both of you get 500 $QUACK bonus on signup
            </li>
          </ul>
        </motion.div>
      </div>
    </div>
  );
}

export default FriendsScreen;
