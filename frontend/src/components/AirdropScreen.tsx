// Duck Duck Jeep - Airdrop Eligibility Screen

import { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Gift, 
  CheckCircle, 
  Circle, 
  Zap, 
  Users, 
  Calendar,
  TrendingUp,
  Star,
  Lock,
  Wallet,
  Trophy
} from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { TelegramDuck } from './TelegramDuck';

interface EligibilityTask {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  requirement: number;
  current: number;
  unit: string;
  completed: boolean;
  quackReward: number;
}

interface AirdropTier {
  name: string;
  minPoints: number;
  maxPoints: number;
  allocation: string;
  color: string;
}

const airdropTiers: AirdropTier[] = [
  { name: 'Bronze Duckling', minPoints: 0, maxPoints: 99999, allocation: '100 $QUACK', color: 'from-amber-700 to-amber-900' },
  { name: 'Silver Duck', minPoints: 100000, maxPoints: 499999, allocation: '500 $QUACK', color: 'from-gray-300 to-gray-500' },
  { name: 'Gold Duck', minPoints: 500000, maxPoints: 1999999, allocation: '2,500 $QUACK', color: 'from-yellow-400 to-yellow-600' },
  { name: 'Platinum Duck', minPoints: 2000000, maxPoints: 9999999, allocation: '10,000 $QUACK', color: 'from-purple-400 to-purple-600' },
  { name: 'Diamond Duck', minPoints: 10000000, maxPoints: Infinity, allocation: '50,000 $QUACK', color: 'from-cyan-300 to-blue-500' },
];

export function AirdropScreen() {
  const { player } = useGameStore();
  const [showTiers, setShowTiers] = useState(false);
  
  const totalCoins = player?.totalEarned || 0;
  const referralCount = player?.referralCount || 0;
  const daysPlayed = 7; // Would calculate from first play date
  
  // Calculate eligibility tasks
  const eligibilityTasks: EligibilityTask[] = [
    {
      id: 'taps',
      title: 'Total Taps',
      description: 'Tap your duck to earn coins',
      icon: <Zap className="w-5 h-5" />,
      requirement: 10000,
      current: Math.min(totalCoins, 10000),
      unit: 'taps',
      completed: totalCoins >= 10000,
      quackReward: 100,
    },
    {
      id: 'coins',
      title: 'Earn 1M Coins',
      description: 'Accumulate coins through gameplay',
      icon: <TrendingUp className="w-5 h-5" />,
      requirement: 1000000,
      current: Math.min(totalCoins, 1000000),
      unit: 'coins',
      completed: totalCoins >= 1000000,
      quackReward: 500,
    },
    {
      id: 'referrals',
      title: 'Invite 3 Friends',
      description: 'Invite friends to join Duck Duck Jeep',
      icon: <Users className="w-5 h-5" />,
      requirement: 3,
      current: Math.min(referralCount, 3),
      unit: 'friends',
      completed: referralCount >= 3,
      quackReward: 250,
    },
    {
      id: 'daily',
      title: 'Play 7 Days',
      description: 'Log in and play for 7 consecutive days',
      icon: <Calendar className="w-5 h-5" />,
      requirement: 7,
      current: Math.min(daysPlayed, 7),
      unit: 'days',
      completed: daysPlayed >= 7,
      quackReward: 200,
    },
    {
      id: 'wallet',
      title: 'Connect TON Wallet',
      description: 'Link your TON wallet for airdrop',
      icon: <Wallet className="w-5 h-5" />,
      requirement: 1,
      current: 0, // Would check wallet connection
      unit: '',
      completed: false,
      quackReward: 150,
    },
    {
      id: 'tasks',
      title: 'Complete 10 Tasks',
      description: 'Complete tasks in the Earn section',
      icon: <CheckCircle className="w-5 h-5" />,
      requirement: 10,
      current: 3, // Would track from backend
      unit: 'tasks',
      completed: false,
      quackReward: 300,
    },
  ];
  
  const completedTasks = eligibilityTasks.filter(t => t.completed).length;
  const totalQuackEarned = eligibilityTasks
    .filter(t => t.completed)
    .reduce((sum, t) => sum + t.quackReward, 0);
  
  // Calculate current tier
  const currentTier = airdropTiers.find(
    tier => totalCoins >= tier.minPoints && totalCoins <= tier.maxPoints
  ) || airdropTiers[0];
  
  const nextTier = airdropTiers[airdropTiers.indexOf(currentTier) + 1];
  const progressToNext = nextTier 
    ? ((totalCoins - currentTier.minPoints) / (nextTier.minPoints - currentTier.minPoints)) * 100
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
            <p className="text-gray-400 text-sm">Complete tasks to increase your allocation</p>
          </div>
        </div>
        
        {/* Current Tier Display */}
        <div className={`bg-gradient-to-r ${currentTier.color} rounded-xl p-4 mb-4`}>
          <div className="flex justify-between items-center mb-2">
            <div>
              <p className="text-sm text-white/80">Your Tier</p>
              <p className="text-xl font-bold text-white">{currentTier.name}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-white/80">Est. Allocation</p>
              <p className="text-xl font-bold text-white">{currentTier.allocation}</p>
            </div>
          </div>
          
          {nextTier && (
            <div className="mt-3">
              <div className="flex justify-between text-xs text-white/70 mb-1">
                <span>Progress to {nextTier.name}</span>
                <span>{progressToNext.toFixed(1)}%</span>
              </div>
              <div className="h-2 bg-black/30 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progressToNext}%` }}
                  transition={{ duration: 1, ease: 'easeOut' }}
                  className="h-full bg-white rounded-full"
                />
              </div>
              <p className="text-xs text-white/60 mt-1">
                {(nextTier.minPoints - totalCoins).toLocaleString()} more coins needed
              </p>
            </div>
          )}
        </div>
        
        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-gray-800/50 rounded-xl p-3 text-center">
            <p className="text-2xl font-bold text-yellow-400">{completedTasks}/{eligibilityTasks.length}</p>
            <p className="text-xs text-gray-400">Tasks Done</p>
          </div>
          <div className="bg-gray-800/50 rounded-xl p-3 text-center">
            <p className="text-2xl font-bold text-green-400">{totalQuackEarned}</p>
            <p className="text-xs text-gray-400">Bonus $QUACK</p>
          </div>
          <div className="bg-gray-800/50 rounded-xl p-3 text-center">
            <p className="text-2xl font-bold text-purple-400">#{Math.floor(Math.random() * 50000) + 1}</p>
            <p className="text-xs text-gray-400">Your Rank</p>
          </div>
        </div>
      </motion.div>
      
      {/* View Tiers Button */}
      <motion.button
        onClick={() => setShowTiers(!showTiers)}
        className="w-full mb-4 bg-gray-800 rounded-xl p-4 flex items-center justify-between"
        whileTap={{ scale: 0.98 }}
      >
        <div className="flex items-center gap-3">
          <Trophy className="w-5 h-5 text-yellow-400" />
          <span className="text-white font-medium">View All Tiers</span>
        </div>
        <motion.div
          animate={{ rotate: showTiers ? 180 : 0 }}
          transition={{ duration: 0.2 }}
        >
          <Star className="w-5 h-5 text-gray-400" />
        </motion.div>
      </motion.button>
      
      {/* Tiers Dropdown */}
      {showTiers && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="mb-4 space-y-2"
        >
          {airdropTiers.map((tier, index) => (
            <div
              key={tier.name}
              className={`bg-gradient-to-r ${tier.color} rounded-xl p-3 flex justify-between items-center ${
                tier.name === currentTier.name ? 'ring-2 ring-white' : 'opacity-70'
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="text-xl">{['🥉', '🥈', '🥇', '💎', '👑'][index]}</span>
                <div>
                  <p className="font-medium text-white">{tier.name}</p>
                  <p className="text-xs text-white/70">
                    {tier.minPoints.toLocaleString()}+ coins
                  </p>
                </div>
              </div>
              <p className="font-bold text-white">{tier.allocation}</p>
            </div>
          ))}
        </motion.div>
      )}
      
      {/* Eligibility Tasks */}
      <div className="space-y-3">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <CheckCircle className="w-5 h-5 text-green-400" />
          Eligibility Requirements
        </h2>
        
        {eligibilityTasks.map((task, index) => (
          <motion.div
            key={task.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.05 }}
            className={`bg-gray-800/80 rounded-xl p-4 border ${
              task.completed ? 'border-green-500/50' : 'border-gray-700'
            }`}
          >
            <div className="flex items-start gap-3">
              <div className={`p-2 rounded-xl ${
                task.completed ? 'bg-green-500/20 text-green-400' : 'bg-gray-700 text-gray-400'
              }`}>
                {task.icon}
              </div>
              
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="font-medium text-white">{task.title}</h3>
                  <div className="flex items-center gap-1 text-yellow-400 text-sm">
                    <span>+{task.quackReward}</span>
                    <span className="text-xs">$QUACK</span>
                  </div>
                </div>
                <p className="text-xs text-gray-400 mb-2">{task.description}</p>
                
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-2 bg-gray-700 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(task.current / task.requirement) * 100}%` }}
                      transition={{ duration: 0.5, delay: index * 0.1 }}
                      className={`h-full rounded-full ${
                        task.completed ? 'bg-green-500' : 'bg-yellow-500'
                      }`}
                    />
                  </div>
                  <span className="text-xs text-gray-400 min-w-[60px] text-right">
                    {task.current.toLocaleString()}/{task.requirement.toLocaleString()} {task.unit}
                  </span>
                </div>
              </div>
              
              {task.completed ? (
                <CheckCircle className="w-6 h-6 text-green-400" />
              ) : (
                <Circle className="w-6 h-6 text-gray-600" />
              )}
            </div>
          </motion.div>
        ))}
      </div>
      
      {/* Countdown Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="mt-6 bg-gradient-to-br from-purple-600/20 to-pink-600/20 rounded-2xl p-6 border border-purple-500/30"
      >
        <div className="flex items-center justify-center gap-3 mb-4">
          <Lock className="w-6 h-6 text-purple-400" />
          <h2 className="text-lg font-bold text-white">Airdrop Snapshot</h2>
        </div>
        
        <p className="text-center text-gray-400 mb-4">
          Complete as many tasks as possible before the snapshot date!
        </p>
        
        <div className="grid grid-cols-4 gap-2 mb-4">
          {[
            { value: 45, label: 'Days' },
            { value: 12, label: 'Hours' },
            { value: 34, label: 'Mins' },
            { value: 56, label: 'Secs' },
          ].map((item) => (
            <div key={item.label} className="bg-gray-800 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-white">{item.value}</p>
              <p className="text-xs text-gray-400">{item.label}</p>
            </div>
          ))}
        </div>
        
        <p className="text-center text-xs text-gray-500">
          * Final allocation based on your tier and completed tasks at snapshot
        </p>
      </motion.div>
      
      {/* Token Info */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="mt-4 bg-gray-800/50 rounded-xl p-4"
      >
        <h3 className="font-medium text-white mb-3">$QUACK Tokenomics</h3>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-400">Community Airdrop</span>
            <span className="text-yellow-400 font-medium">70%</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Ecosystem & Treasury</span>
            <span className="text-blue-400 font-medium">20%</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Development Team</span>
            <span className="text-purple-400 font-medium">10%</span>
          </div>
          <div className="border-t border-gray-700 pt-2 mt-2 flex justify-between">
            <span className="text-gray-400">Total Supply</span>
            <span className="text-white font-bold">1,000,000,000 $QUACK</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
