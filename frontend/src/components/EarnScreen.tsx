// Duck Duck Jeep - Tasks/Earn Screen (Hamster Kombat Style)

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '../store/gameStore';

interface Task {
  id: string;
  type: 'daily' | 'social' | 'partner' | 'achievement' | 'referral';
  title: string;
  description: string;
  reward: number;
  rewardType: 'coins' | 'energy' | 'quack' | 'boost';
  icon: string;
  action: string;
  actionType: 'link' | 'telegram' | 'internal' | 'video';
  isCompleted?: boolean;
  progress?: number;
  maxProgress?: number;
}

// Mock tasks data (will be fetched from API)
const mockTasks: Task[] = [
  // Daily Tasks
  {
    id: 'daily_login',
    type: 'daily',
    title: 'Daily Check-in',
    description: 'Open the app today',
    reward: 1000,
    rewardType: 'coins',
    icon: '📅',
    action: 'login',
    actionType: 'internal',
    isCompleted: true,
  },
  {
    id: 'daily_tap_1000',
    type: 'daily',
    title: 'Tap Master',
    description: 'Tap 1,000 times today',
    reward: 5000,
    rewardType: 'coins',
    icon: '👆',
    action: 'tap',
    actionType: 'internal',
    progress: 450,
    maxProgress: 1000,
  },
  {
    id: 'daily_tap_5000',
    type: 'daily',
    title: 'Tap Legend',
    description: 'Tap 5,000 times today',
    reward: 25000,
    rewardType: 'coins',
    icon: '🔥',
    action: 'tap',
    actionType: 'internal',
    progress: 450,
    maxProgress: 5000,
  },
  // Social Tasks
  {
    id: 'join_channel',
    type: 'social',
    title: 'Join Our Channel',
    description: 'Subscribe to Duck Duck Jeep official channel',
    reward: 50000,
    rewardType: 'coins',
    icon: '📢',
    action: 'https://t.me/DuckDuckJeepOfficial',
    actionType: 'telegram',
  },
  {
    id: 'follow_twitter',
    type: 'social',
    title: 'Follow on X',
    description: 'Follow @DuckDuckJeep on X',
    reward: 25000,
    rewardType: 'coins',
    icon: '🐦',
    action: 'https://x.com/DuckDuckJeep',
    actionType: 'link',
  },
  {
    id: 'subscribe_youtube',
    type: 'social',
    title: 'Subscribe on YouTube',
    description: 'Subscribe to our channel',
    reward: 30000,
    rewardType: 'coins',
    icon: '📺',
    action: 'https://youtube.com/@DuckDuckJeep',
    actionType: 'link',
  },
  // Partner Tasks (Revenue Generators!)
  {
    id: 'partner_wallet',
    type: 'partner',
    title: 'Connect TON Wallet',
    description: 'Connect your TON wallet',
    reward: 100000,
    rewardType: 'coins',
    icon: '💎',
    action: 'connect_wallet',
    actionType: 'internal',
  },
  {
    id: 'partner_premium',
    type: 'partner',
    title: 'Telegram Premium',
    description: 'Have Telegram Premium',
    reward: 50000,
    rewardType: 'coins',
    icon: '⭐',
    action: 'check_premium',
    actionType: 'internal',
  },
  // Achievement Tasks
  {
    id: 'achieve_10k_taps',
    type: 'achievement',
    title: 'Beginner Tapper',
    description: 'Reach 10,000 total taps',
    reward: 10000,
    rewardType: 'coins',
    icon: '🥉',
    action: 'taps',
    actionType: 'internal',
    progress: 4500,
    maxProgress: 10000,
  },
  {
    id: 'achieve_5_referrals',
    type: 'achievement',
    title: 'Friendly Duck',
    description: 'Invite 5 friends to play',
    reward: 100000,
    rewardType: 'coins',
    icon: '🤝',
    action: 'referrals',
    actionType: 'internal',
    progress: 0,
    maxProgress: 5,
  },
];

// Daily Combo Component
function DailyCombo() {
  const [selectedDucks, setSelectedDucks] = useState<string[]>([]);
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  
  const allDucks = [
    { id: 'freedom', name: 'Freedom', emoji: '🦅' },
    { id: 'rising_sun', name: 'Rising Sun', emoji: '🌸' },
    { id: 'highland', name: 'Highland', emoji: '🏴󠁧󠁢󠁳󠁣󠁴󠁿' },
    { id: 'outback', name: 'Outback', emoji: '🦘' },
    { id: 'carnival', name: 'Carnival', emoji: '🎭' },
    { id: 'safari', name: 'Safari', emoji: '🦁' },
    { id: 'viking', name: 'Viking', emoji: '⚔️' },
    { id: 'pharaoh', name: 'Pharaoh', emoji: '🏺' },
    { id: 'maple', name: 'Maple', emoji: '🍁' },
    { id: 'bollywood', name: 'Bollywood', emoji: '💃' },
  ];
  
  const toggleDuck = (id: string) => {
    if (selectedDucks.includes(id)) {
      setSelectedDucks(selectedDucks.filter(d => d !== id));
    } else if (selectedDucks.length < 3) {
      setSelectedDucks([...selectedDucks, id]);
    }
  };
  
  const checkCombo = () => {
    // TODO: Call API to check combo
    // For now, mock result
    const todayCombo = ['freedom', 'viking', 'carnival']; // Mock daily combo
    const correct = selectedDucks.length === 3 && 
      selectedDucks.every(d => todayCombo.includes(d));
    setIsCorrect(correct);
    setShowResult(true);
  };
  
  return (
    <div className="bg-gradient-to-br from-yellow-500/20 to-orange-500/20 rounded-2xl p-4 mb-6">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🎰</span>
          <div>
            <h3 className="font-bold text-white">Daily Combo</h3>
            <p className="text-xs text-gray-400">Pick 3 correct ducks!</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-yellow-400 font-bold">+5,000,000</p>
          <p className="text-xs text-gray-400">coins</p>
        </div>
      </div>
      
      {/* Selected Ducks */}
      <div className="flex justify-center gap-3 mb-4">
        {[0, 1, 2].map((i) => (
          <div 
            key={i}
            className={`w-16 h-16 rounded-xl border-2 border-dashed flex items-center justify-center text-2xl
              ${selectedDucks[i] ? 'border-yellow-400 bg-yellow-400/20' : 'border-gray-600'}`}
          >
            {selectedDucks[i] ? 
              allDucks.find(d => d.id === selectedDucks[i])?.emoji : 
              '?'
            }
          </div>
        ))}
      </div>
      
      {/* Duck Grid */}
      <div className="grid grid-cols-5 gap-2 mb-4">
        {allDucks.map((duck) => (
          <motion.button
            key={duck.id}
            whileTap={{ scale: 0.9 }}
            onClick={() => toggleDuck(duck.id)}
            className={`p-2 rounded-lg text-xl transition-all
              ${selectedDucks.includes(duck.id) 
                ? 'bg-yellow-400 text-black' 
                : 'bg-gray-700 hover:bg-gray-600'
              }`}
          >
            {duck.emoji}
          </motion.button>
        ))}
      </div>
      
      {/* Check Button */}
      <motion.button
        whileTap={{ scale: 0.95 }}
        onClick={checkCombo}
        disabled={selectedDucks.length !== 3}
        className={`w-full py-3 rounded-xl font-bold transition-all
          ${selectedDucks.length === 3
            ? 'bg-gradient-to-r from-yellow-400 to-orange-500 text-black'
            : 'bg-gray-700 text-gray-400 cursor-not-allowed'
          }`}
      >
        {selectedDucks.length === 3 ? 'Check Combo!' : `Select ${3 - selectedDucks.length} more`}
      </motion.button>
      
      {/* Result Modal */}
      <AnimatePresence>
        {showResult && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 flex items-center justify-center z-50"
            onClick={() => setShowResult(false)}
          >
            <motion.div
              initial={{ scale: 0.5 }}
              animate={{ scale: 1 }}
              className="bg-gray-800 rounded-2xl p-6 text-center"
            >
              <span className="text-6xl mb-4 block">
                {isCorrect ? '🎉' : '❌'}
              </span>
              <h3 className="text-xl font-bold mb-2">
                {isCorrect ? 'Correct!' : 'Wrong Combo!'}
              </h3>
              <p className="text-gray-400 mb-4">
                {isCorrect 
                  ? '+5,000,000 coins added!'
                  : 'Try again tomorrow!'}
              </p>
              <button
                onClick={() => setShowResult(false)}
                className="px-6 py-2 bg-yellow-400 text-black rounded-lg font-bold"
              >
                OK
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Task Item Component
function TaskItem({ task, onClaim }: { task: Task; onClaim: (task: Task) => void }) {
  const [claiming, setClaiming] = useState(false);
  
  const handleClaim = async () => {
    if (task.isCompleted) return;
    
    // Handle different action types
    if (task.actionType === 'link' || task.actionType === 'telegram') {
      window.open(task.action, '_blank');
    }
    
    setClaiming(true);
    // Simulate API call
    setTimeout(() => {
      onClaim(task);
      setClaiming(false);
    }, 1000);
  };
  
  const progressPercent = task.maxProgress 
    ? Math.min((task.progress || 0) / task.maxProgress * 100, 100)
    : 0;
  
  return (
    <motion.div
      whileHover={{ scale: 1.01 }}
      className={`bg-gray-800/50 rounded-xl p-4 flex items-center gap-3
        ${task.isCompleted ? 'opacity-60' : ''}`}
    >
      {/* Icon */}
      <div className="w-12 h-12 rounded-xl bg-gray-700 flex items-center justify-center text-2xl">
        {task.icon}
      </div>
      
      {/* Info */}
      <div className="flex-1 min-w-0">
        <h4 className="font-semibold text-white truncate">{task.title}</h4>
        <p className="text-xs text-gray-400 truncate">{task.description}</p>
        
        {/* Progress Bar */}
        {task.maxProgress && !task.isCompleted && (
          <div className="mt-2">
            <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full transition-all"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {task.progress?.toLocaleString()} / {task.maxProgress?.toLocaleString()}
            </p>
          </div>
        )}
      </div>
      
      {/* Reward & Action */}
      <div className="text-right">
        <p className="text-yellow-400 font-bold text-sm">
          +{task.reward.toLocaleString()}
        </p>
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={handleClaim}
          disabled={task.isCompleted || claiming}
          className={`mt-1 px-4 py-1.5 rounded-lg text-xs font-bold transition-all
            ${task.isCompleted 
              ? 'bg-green-600 text-white'
              : claiming
                ? 'bg-gray-600 text-gray-400'
                : 'bg-gradient-to-r from-yellow-400 to-orange-500 text-black'
            }`}
        >
          {task.isCompleted ? '✓ Done' : claiming ? '...' : 'Claim'}
        </motion.button>
      </div>
    </motion.div>
  );
}

export function EarnScreen() {
  const [activeTab, setActiveTab] = useState<'daily' | 'tasks' | 'achievements'>('daily');
  const [tasks, setTasks] = useState<Task[]>(mockTasks);
  const { addQuack } = useGameStore();
  
  const handleClaim = (task: Task) => {
    // Mark as completed
    setTasks(tasks.map(t => 
      t.id === task.id ? { ...t, isCompleted: true } : t
    ));
    // Add reward
    if (task.rewardType === 'coins' || task.rewardType === 'quack') {
      addQuack(task.reward);
    }
  };
  
  const dailyTasks = tasks.filter(t => t.type === 'daily');
  const socialPartnerTasks = tasks.filter(t => t.type === 'social' || t.type === 'partner');
  const achievementTasks = tasks.filter(t => t.type === 'achievement');
  
  const completedCount = tasks.filter(t => t.isCompleted).length;
  const totalRewards = tasks
    .filter(t => t.isCompleted)
    .reduce((sum, t) => sum + t.reward, 0);
  
  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 via-gray-800 to-gray-900 pb-24">
      {/* Header */}
      <div className="p-4 pt-6">
        <h1 className="text-2xl font-bold text-white mb-1">Earn $QUACK</h1>
        <p className="text-gray-400 text-sm">
          Complete tasks to earn coins • {completedCount}/{tasks.length} done
        </p>
        
        {/* Stats */}
        <div className="flex gap-4 mt-4">
          <div className="flex-1 bg-gray-800/50 rounded-xl p-3 text-center">
            <p className="text-2xl font-bold text-yellow-400">
              {totalRewards.toLocaleString()}
            </p>
            <p className="text-xs text-gray-400">Total Earned</p>
          </div>
          <div className="flex-1 bg-gray-800/50 rounded-xl p-3 text-center">
            <p className="text-2xl font-bold text-green-400">
              {completedCount}
            </p>
            <p className="text-xs text-gray-400">Completed</p>
          </div>
        </div>
      </div>
      
      {/* Daily Combo */}
      <div className="px-4">
        <DailyCombo />
      </div>
      
      {/* Tabs */}
      <div className="flex gap-2 px-4 mb-4">
        {[
          { id: 'daily', label: 'Daily', icon: '📅' },
          { id: 'tasks', label: 'Tasks', icon: '✅' },
          { id: 'achievements', label: 'Achievements', icon: '🏆' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            className={`flex-1 py-2 px-3 rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-1
              ${activeTab === tab.id 
                ? 'bg-yellow-400 text-black' 
                : 'bg-gray-800 text-gray-400'
              }`}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>
      
      {/* Task Lists */}
      <div className="px-4 space-y-3">
        <AnimatePresence mode="wait">
          {activeTab === 'daily' && (
            <motion.div
              key="daily"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-3"
            >
              {dailyTasks.map((task) => (
                <TaskItem key={task.id} task={task} onClaim={handleClaim} />
              ))}
            </motion.div>
          )}
          
          {activeTab === 'tasks' && (
            <motion.div
              key="tasks"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-3"
            >
              {socialPartnerTasks.map((task) => (
                <TaskItem key={task.id} task={task} onClaim={handleClaim} />
              ))}
            </motion.div>
          )}
          
          {activeTab === 'achievements' && (
            <motion.div
              key="achievements"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-3"
            >
              {achievementTasks.map((task) => (
                <TaskItem key={task.id} task={task} onClaim={handleClaim} />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      
      {/* Airdrop Teaser */}
      <div className="px-4 mt-6">
        <div className="bg-gradient-to-r from-purple-600/30 to-pink-600/30 rounded-2xl p-4 border border-purple-500/30">
          <div className="flex items-center gap-3">
            <span className="text-3xl">🪂</span>
            <div>
              <h3 className="font-bold text-white">$QUACK Airdrop Coming!</h3>
              <p className="text-sm text-gray-300">
                Complete tasks & invite friends to maximize your airdrop!
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default EarnScreen;
