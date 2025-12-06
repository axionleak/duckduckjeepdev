// Duck Duck Jeep - Tasks/Earn Screen (Connected to Backend)

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '../store/gameStore';
import { tasksApi } from '../api/client';
import { Loader2, CheckCircle, Clock, ExternalLink, Heart, Users } from 'lucide-react';

interface Task {
  id: string;
  type: string;
  name: string;
  description: string;
  reward: number;
  rewardType: string;
  icon: string;
  url?: string;
  target: number;
  progress: number;
  completed: boolean;
  canClaim: boolean;
}

interface TaskGroups {
  daily: Task[];
  social: Task[];
  referral: Task[];
  achievement: Task[];
}

// Task Item Component
function TaskItem({ 
  task, 
  onClaim, 
  claiming,
  onNavigateToFriends
}: { 
  task: Task; 
  onClaim: (task: Task) => void;
  claiming: string | null;
  onNavigateToFriends?: () => void;
}) {
  const isClaiming = claiming === task.id;
  const progressPercent = task.target > 0 ? Math.min((task.progress / task.target) * 100, 100) : 0;
  
  // Check if this is a referral task
  const isReferralTask = task.type === 'referral' || task.id.includes('invite');

  const handleAction = () => {
    if (task.completed) return;
    
    // For referral tasks, navigate to Friends screen
    if (isReferralTask && !task.canClaim && onNavigateToFriends) {
      onNavigateToFriends();
      return;
    }
    
    if (task.url && !task.canClaim) {
      window.open(task.url, '_blank');
      return;
    }
    
    if (task.canClaim) {
      onClaim(task);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.01 }}
      className={`bg-gray-800/50 rounded-xl p-4 flex items-center gap-3 ${task.completed ? 'opacity-60' : ''}`}
    >
      <div className="w-12 h-12 rounded-xl bg-gray-700 flex items-center justify-center text-2xl">
        {task.icon}
      </div>
      
      <div className="flex-1 min-w-0">
        <h4 className="font-semibold text-white truncate">{task.name}</h4>
        <p className="text-xs text-gray-400 truncate">{task.description}</p>
        
        {task.target > 1 && !task.completed && (
          <div className="mt-2">
            <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden">
              <motion.div 
                className="h-full bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {task.progress.toLocaleString()} / {task.target.toLocaleString()}
            </p>
          </div>
        )}
      </div>
      
      <div className="text-right flex flex-col items-end gap-1">
        <p className="text-yellow-400 font-bold text-sm">+{task.reward.toLocaleString()}</p>
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={handleAction}
          disabled={task.completed || isClaiming}
          className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1
            ${task.completed 
              ? 'bg-green-600 text-white'
              : isClaiming
                ? 'bg-gray-600 text-gray-400'
                : task.canClaim
                  ? 'bg-yellow-400 text-black'
                  : (task.url || isReferralTask)
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-600 text-gray-300'
            }`}
        >
          {task.completed ? (
            <><CheckCircle className="w-3 h-3" />Done</>
          ) : isClaiming ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : task.canClaim ? (
            'Claim'
          ) : isReferralTask ? (
            <>Go <Users className="w-3 h-3" /></>
          ) : task.url ? (
            <>Go <ExternalLink className="w-3 h-3" /></>
          ) : (
            <Clock className="w-3 h-3" />
          )}
        </motion.button>
      </div>
    </motion.div>
  );
}

export function EarnScreen({ onNavigate }: { onNavigate?: (tab: string) => void }) {
  const [activeTab, setActiveTab] = useState<'daily' | 'tasks' | 'achievements'>('daily');
  const [tasks, setTasks] = useState<TaskGroups | null>(null);
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState<string | null>(null);
  const [nextReset, setNextReset] = useState<number>(0);
  const { player, addQuack, syncWithBackend } = useGameStore();

  useEffect(() => {
    if (player?.telegramId) {
      fetchTasks();
    }
  }, [player?.telegramId]);

  const fetchTasks = async () => {
    if (!player) return;
    setLoading(true);
    try {
      const response = await tasksApi.getAll(String(player.telegramId));
      if (response.data?.success) {
        setTasks(response.data.tasks);
        setNextReset(response.data.nextDailyReset);
      }
    } catch (error) {
      console.error('Failed to fetch tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleClaim = async (task: Task) => {
    if (!player || claiming) return;
    setClaiming(task.id);
    try {
      const response = await tasksApi.claim(task.id, String(player.telegramId));
      if (response.data?.success) {
        addQuack(response.data.reward);
        await fetchTasks();
        await syncWithBackend();
      }
    } catch (error) {
      console.error('Failed to claim task:', error);
    } finally {
      setClaiming(null);
    }
  };

  const allTasks = tasks ? [...tasks.daily, ...tasks.social, ...tasks.referral, ...tasks.achievement] : [];
  const completedCount = allTasks.filter(t => t.completed).length;
  const totalRewards = allTasks.filter(t => t.completed).reduce((sum, t) => sum + t.reward, 0);

  const getTimeUntilReset = () => {
    const diff = nextReset - Date.now();
    if (diff <= 0) return 'Soon';
    const hours = Math.floor(diff / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);
    return `${hours}h ${minutes}m`;
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-yellow-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 via-gray-800 to-gray-900 pb-24">
      <div className="p-4 pt-6">
        <h1 className="text-2xl font-bold text-white mb-1">Earn $QUACK</h1>
        <p className="text-gray-400 text-sm">Complete tasks to earn coins • {completedCount}/{allTasks.length} done</p>
        
        <div className="flex gap-4 mt-4">
          <div className="flex-1 bg-gray-800/50 rounded-xl p-3 text-center">
            <p className="text-2xl font-bold text-yellow-400">{totalRewards.toLocaleString()}</p>
            <p className="text-xs text-gray-400">Total Earned</p>
          </div>
          <div className="flex-1 bg-gray-800/50 rounded-xl p-3 text-center">
            <p className="text-2xl font-bold text-green-400">{completedCount}</p>
            <p className="text-xs text-gray-400">Completed</p>
          </div>
          <div className="flex-1 bg-gray-800/50 rounded-xl p-3 text-center">
            <p className="text-lg font-bold text-blue-400">{getTimeUntilReset()}</p>
            <p className="text-xs text-gray-400">Until Reset</p>
          </div>
        </div>
      </div>
      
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
              ${activeTab === tab.id ? 'bg-yellow-400 text-black' : 'bg-gray-800 text-gray-400'}`}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>
      
      <div className="px-4 space-y-3">
        <AnimatePresence mode="wait">
          {activeTab === 'daily' && tasks?.daily && (
            <motion.div key="daily" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-3">
              {tasks.daily.length > 0 ? tasks.daily.map((task) => (
                <TaskItem key={task.id} task={task} onClaim={handleClaim} claiming={claiming} onNavigateToFriends={() => onNavigate?.('friends')} />
              )) : <p className="text-center text-gray-500 py-8">No daily tasks available</p>}
            </motion.div>
          )}
          
          {activeTab === 'tasks' && tasks && (
            <motion.div key="tasks" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-3">
              {tasks.social.length > 0 && (
                <>
                  <h3 className="text-white font-bold text-sm px-1">Social Tasks</h3>
                  {tasks.social.map((task) => <TaskItem key={task.id} task={task} onClaim={handleClaim} claiming={claiming} onNavigateToFriends={() => onNavigate?.('friends')} />)}
                </>
              )}
              {tasks.referral.length > 0 && (
                <>
                  <h3 className="text-white font-bold text-sm px-1 mt-4">Referral Tasks</h3>
                  {tasks.referral.map((task) => <TaskItem key={task.id} task={task} onClaim={handleClaim} claiming={claiming} onNavigateToFriends={() => onNavigate?.('friends')} />)}
                </>
              )}
              {tasks.social.length === 0 && tasks.referral.length === 0 && (
                <p className="text-center text-gray-500 py-8">No tasks available</p>
              )}
            </motion.div>
          )}
          
          {activeTab === 'achievements' && tasks?.achievement && (
            <motion.div key="achievements" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-3">
              {tasks.achievement.length > 0 ? tasks.achievement.map((task) => (
                <TaskItem key={task.id} task={task} onClaim={handleClaim} claiming={claiming} onNavigateToFriends={() => onNavigate?.('friends')} />
              )) : <p className="text-center text-gray-500 py-8">No achievements available</p>}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      
      <div className="px-4 mt-6">
        <div className="bg-gradient-to-r from-purple-600/30 to-pink-600/30 rounded-2xl p-4 border border-purple-500/30">
          <div className="flex items-center gap-3">
            <span className="text-3xl">🪂</span>
            <div>
              <h3 className="font-bold text-white">$QUACK Airdrop Coming!</h3>
              <p className="text-sm text-gray-300">Complete tasks & invite friends to maximize your airdrop!</p>
            </div>
          </div>
        </div>
      </div>
      
      {/* Quick Actions - New Features */}
      {onNavigate && (
        <div className="px-4 mt-4">
          <h3 className="text-white font-bold mb-3">🎮 More Ways to Earn</h3>
          <div className="grid grid-cols-2 gap-3">
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => onNavigate('wheel')}
              className="bg-gradient-to-br from-purple-600 to-pink-600 rounded-xl p-4 text-left"
            >
              <span className="text-3xl">🎰</span>
              <h4 className="font-bold text-white mt-2">🦆 Ducky Lottery</h4>
              <p className="text-xs text-white/70">Win big with 10⭐!</p>
            </motion.button>
            
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => onNavigate('boxes')}
              className="bg-gradient-to-br from-indigo-600 to-purple-600 rounded-xl p-4 text-left"
            >
              <span className="text-3xl">🎁</span>
              <h4 className="font-bold text-white mt-2">Mystery Boxes</h4>
              <p className="text-xs text-white/70">Open for rewards!</p>
            </motion.button>
            
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => onNavigate('achievements')}
              className="bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl p-4 text-left"
            >
              <span className="text-3xl">🏆</span>
              <h4 className="font-bold text-white mt-2">Achievements</h4>
              <p className="text-xs text-white/70">Collect badges!</p>
            </motion.button>
            
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => onNavigate('racing')}
              className="bg-gradient-to-br from-green-500 to-teal-600 rounded-xl p-4 text-left"
            >
              <span className="text-3xl">🏎️</span>
              <h4 className="font-bold text-white mt-2">Racing</h4>
              <p className="text-xs text-white/70">Race & win!</p>
            </motion.button>
          </div>
          
          {/* Conservation Fund Banner */}
          <motion.button
            whileTap={{ scale: 0.98 }}
            onClick={() => onNavigate('conservation')}
            className="w-full mt-4 bg-gradient-to-r from-green-600 to-emerald-600 rounded-xl p-4 text-left flex items-center gap-3"
          >
            <div className="bg-white/20 rounded-full p-2">
              <Heart className="w-6 h-6 text-white" fill="white" />
            </div>
            <div className="flex-1">
              <h4 className="font-bold text-white">🦆 Duck Conservation Fund</h4>
              <p className="text-xs text-green-100">10% of ALL proceeds help real ducks!</p>
            </div>
            <span className="text-white/50 text-xl">›</span>
          </motion.button>
        </div>
      )}
    </div>
  );
}

export default EarnScreen;
