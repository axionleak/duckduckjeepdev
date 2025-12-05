// Duck Duck Jeep - Rewards Screen

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Gift, Users, Copy, Check, Clock, Coins, Calendar } from 'lucide-react';
import { useGameStore } from '../store/gameStore';

export function RewardsScreen() {
  const { player, collectPassiveIncome } = useGameStore();
  const [copied, setCopied] = useState(false);
  const [passiveCollected, setPassiveCollected] = useState(0);

  const copyReferralLink = () => {
    if (!player) return;
    
    const link = `https://t.me/DuckDuckJeepBot?start=${player.referralCode}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCollectPassive = async () => {
    const earned = await collectPassiveIncome();
    setPassiveCollected(earned);
    setTimeout(() => setPassiveCollected(0), 3000);
  };

  if (!player) return null;

  // Calculate time since last collection
  const hoursSinceCollection = Math.floor(
    (Date.now() - player.lastPassiveCollection) / 3600000
  );
  const pendingPassive = Math.min(hoursSinceCollection, 24) * player.passiveIncomeRate;

  return (
    <div className="flex-1 overflow-y-auto pb-24 pt-20 px-4">
      <h2 className="text-2xl font-bold text-white mb-2">Rewards</h2>
      <p className="text-gray-400 mb-6">Earn bonus $QUACK every day!</p>

      {/* Passive Income Card */}
      <motion.div
        className="bg-gradient-to-r from-purple-600 to-blue-600 rounded-2xl p-6 mb-6"
        whileHover={{ scale: 1.01 }}
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="bg-white/20 p-3 rounded-xl">
            <Clock className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-white font-bold text-lg">Passive Income</h3>
            <p className="text-white/70 text-sm">Earn while you're away!</p>
          </div>
        </div>

        <div className="bg-black/20 rounded-xl p-4 mb-4">
          <div className="flex justify-between items-center">
            <span className="text-white/70">Hourly Rate:</span>
            <span className="text-white font-bold">
              {player.passiveIncomeRate} $QUACK/hr
            </span>
          </div>
          <div className="flex justify-between items-center mt-2">
            <span className="text-white/70">Pending:</span>
            <span className="text-yellow-300 font-bold">
              {pendingPassive.toLocaleString()} $QUACK
            </span>
          </div>
          <div className="flex justify-between items-center mt-2">
            <span className="text-white/70">Hours Accumulated:</span>
            <span className="text-white">{Math.min(hoursSinceCollection, 24)}/24</span>
          </div>
        </div>

        <motion.button
          onClick={handleCollectPassive}
          disabled={pendingPassive === 0}
          className={`w-full py-3 rounded-xl font-bold ${
            pendingPassive > 0
              ? 'bg-yellow-400 text-gray-900 hover:bg-yellow-300'
              : 'bg-gray-600 text-gray-400'
          }`}
          whileTap={{ scale: 0.95 }}
        >
          {passiveCollected > 0 
            ? `Collected ${passiveCollected} $QUACK! 🎉` 
            : pendingPassive > 0 
              ? `Collect ${pendingPassive} $QUACK` 
              : 'Nothing to collect yet'}
        </motion.button>

        <p className="text-white/50 text-xs text-center mt-2">
          💡 Upgrade duck attitudes to increase passive income
        </p>
      </motion.div>

      {/* Referral Card */}
      <motion.div
        className="bg-gradient-to-r from-orange-500 to-pink-500 rounded-2xl p-6 mb-6"
        whileHover={{ scale: 1.01 }}
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="bg-white/20 p-3 rounded-xl">
            <Users className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-white font-bold text-lg">Invite Friends</h3>
            <p className="text-white/70 text-sm">Earn 10% of their earnings!</p>
          </div>
        </div>

        <div className="bg-black/20 rounded-xl p-4 mb-4">
          <div className="flex justify-between items-center">
            <span className="text-white/70">Your Referrals:</span>
            <span className="text-white font-bold">{player.referralCount}</span>
          </div>
          <div className="flex justify-between items-center mt-2">
            <span className="text-white/70">Total Earned:</span>
            <span className="text-yellow-300 font-bold">
              {player.referralEarnings.toLocaleString()} $QUACK
            </span>
          </div>
        </div>

        {/* Referral Code */}
        <div className="bg-black/30 rounded-xl p-4 mb-4">
          <p className="text-white/70 text-sm mb-2">Your Referral Code:</p>
          <div className="flex items-center gap-2">
            <code className="flex-1 bg-black/30 px-4 py-2 rounded-lg text-yellow-300 font-mono text-lg">
              {player.referralCode}
            </code>
            <motion.button
              onClick={copyReferralLink}
              className="bg-white/20 p-3 rounded-lg hover:bg-white/30"
              whileTap={{ scale: 0.9 }}
            >
              {copied ? (
                <Check className="w-5 h-5 text-green-400" />
              ) : (
                <Copy className="w-5 h-5 text-white" />
              )}
            </motion.button>
          </div>
        </div>

        <motion.button
          onClick={copyReferralLink}
          className="w-full py-3 rounded-xl font-bold bg-white text-orange-500 hover:bg-gray-100"
          whileTap={{ scale: 0.95 }}
        >
          {copied ? 'Link Copied!' : 'Copy Invite Link'}
        </motion.button>
      </motion.div>

      {/* Daily Bonus */}
      <motion.div
        className="bg-gradient-to-r from-green-500 to-teal-500 rounded-2xl p-6 mb-6"
        whileHover={{ scale: 1.01 }}
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="bg-white/20 p-3 rounded-xl">
            <Calendar className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-white font-bold text-lg">Daily Streak</h3>
            <p className="text-white/70 text-sm">Come back every day!</p>
          </div>
        </div>

        <div className="flex justify-between gap-2">
          {[1, 2, 3, 4, 5, 6, 7].map((day) => (
            <div
              key={day}
              className={`flex-1 text-center py-3 rounded-lg ${
                day <= 1 ? 'bg-yellow-400' : 'bg-white/20'
              }`}
            >
              <p className={`text-xs ${day <= 1 ? 'text-gray-900' : 'text-white/70'}`}>
                Day {day}
              </p>
              <p className={`font-bold ${day <= 1 ? 'text-gray-900' : 'text-white'}`}>
                {day * 100}
              </p>
            </div>
          ))}
        </div>

        <p className="text-white/50 text-xs text-center mt-4">
          🔥 Current Streak: 1 day
        </p>
      </motion.div>

      {/* Stats Summary */}
      <div className="bg-gray-800 rounded-2xl p-4">
        <h4 className="text-white font-bold mb-4">📊 Your Stats</h4>
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gray-700 rounded-xl p-3 text-center">
            <Coins className="w-6 h-6 text-yellow-400 mx-auto mb-1" />
            <p className="text-white font-bold">{player.totalEarned.toLocaleString()}</p>
            <p className="text-gray-400 text-xs">Total Earned</p>
          </div>
          <div className="bg-gray-700 rounded-xl p-3 text-center">
            <Gift className="w-6 h-6 text-purple-400 mx-auto mb-1" />
            <p className="text-white font-bold">{player.quackBalance.toLocaleString()}</p>
            <p className="text-gray-400 text-xs">Current Balance</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RewardsScreen;
