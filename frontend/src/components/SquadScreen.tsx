// Duck Duck Jeep - Squad/Team Screen

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Users, 
  Trophy, 
  Crown, 
  Plus,
  Search,
  Star,
  Zap,
  Gift,
  LogOut,
  Settings,
  UserPlus
} from 'lucide-react';

interface Squad {
  id: string;
  name: string;
  tag: string;
  logoEmoji: string;
  memberCount: number;
  totalCoins: number;
  weeklyCoins: number;
  rank: number;
  level: number;
}

interface SquadMember {
visibleId: string;
  username: string;
  role: 'owner' | 'admin' | 'member';
  contribution: number;
  weeklyContribution: number;
}

// Mock user squad data
const mockUserSquad: Squad & { members: SquadMember[] } = {
  id: 'squad_123',
  name: 'Duck Dynasty',
  tag: 'DDY',
  logoEmoji: '👑',
  memberCount: 87,
  totalCoins: 50000000,
  weeklyCoins: 12500000,
  rank: 1,
  level: 5,
  members: [
    { visibleId: '1', username: 'DuckKing', role: 'owner', contribution: 5000000, weeklyContribution: 1250000 },
    { visibleId: '2', username: 'QuackMaster', role: 'admin', contribution: 3500000, weeklyContribution: 875000 },
    { visibleId: '3', username: 'You', role: 'member', contribution: 2000000, weeklyContribution: 500000 },
    { visibleId: '4', username: 'DuckHunter', role: 'member', contribution: 1800000, weeklyContribution: 450000 },
    { visibleId: '5', username: 'JeepRider', role: 'member', contribution: 1500000, weeklyContribution: 375000 },
  ],
};

// Mock top squads
const mockTopSquads: Squad[] = [
  { id: '1', name: 'Duck Dynasty', tag: 'DDY', logoEmoji: '👑', memberCount: 87, totalCoins: 50000000, weeklyCoins: 12500000, rank: 1, level: 5 },
  { id: '2', name: 'Quack Attack', tag: 'QAK', logoEmoji: '⚡', memberCount: 65, totalCoins: 35000000, weeklyCoins: 8750000, rank: 2, level: 4 },
  { id: '3', name: 'Jeep Legends', tag: 'JLP', logoEmoji: '🚙', memberCount: 54, totalCoins: 28000000, weeklyCoins: 7000000, rank: 3, level: 4 },
  { id: '4', name: 'TON Ducks', tag: 'TON', logoEmoji: '💎', memberCount: 48, totalCoins: 22000000, weeklyCoins: 5500000, rank: 4, level: 3 },
  { id: '5', name: 'Duck Squad', tag: 'DSQ', logoEmoji: '🦆', memberCount: 42, totalCoins: 18000000, weeklyCoins: 4500000, rank: 5, level: 3 },
];

// Weekly prizes for squads
const SQUAD_PRIZES = [
  { rank: 1, coins: 10000000, quack: 50000 },
  { rank: 2, coins: 5000000, quack: 25000 },
  { rank: 3, coins: 2500000, quack: 10000 },
  { rank: 5, coins: 1000000, quack: 5000 },
  { rank: 10, coins: 500000, quack: 2500 },
];

export function SquadScreen() {
  const [activeTab, setActiveTab] = useState<'my-squad' | 'browse' | 'create'>('my-squad');
  const [hasSquad] = useState(true); // Would check from API
  const [searchQuery, setSearchQuery] = useState('');
  const [showMembers, setShowMembers] = useState(false);
  
  const formatNumber = (num: number): string => {
    if (num >= 1000000000) return (num / 1000000000).toFixed(1) + 'B';
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'owner': return <Crown className="w-4 h-4 text-yellow-400" />;
      case 'admin': return <Star className="w-4 h-4 text-purple-400" />;
      default: return null;
    }
  };

  return (
    <div className="flex-1 pb-24 overflow-hidden flex flex-col">
      {/* Header */}
      <div className="bg-gradient-to-b from-blue-900/50 to-transparent p-4 pt-6">
        <h1 className="text-2xl font-bold text-white flex items-center gap-2 mb-4">
          <Users className="w-7 h-7 text-blue-400" />
          Squads
        </h1>
        
        {/* Tabs */}
        <div className="flex gap-2 bg-gray-800/50 p-1 rounded-xl">
          {[
            { id: 'my-squad', label: 'My Squad' },
            { id: 'browse', label: 'Browse' },
            { id: 'create', label: 'Create' },
          ].map((tab) => (
            <motion.button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-blue-500 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
              whileTap={{ scale: 0.95 }}
            >
              {tab.label}
            </motion.button>
          ))}
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto px-4">
        {/* My Squad Tab */}
        {activeTab === 'my-squad' && (
          <div className="space-y-4 py-4">
            {hasSquad ? (
              <>
                {/* Squad Card */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-gradient-to-br from-blue-600/20 to-purple-600/20 rounded-2xl p-5 border border-blue-500/30"
                >
                  <div className="flex items-center gap-4 mb-4">
                    <div className="text-5xl">{mockUserSquad.logoEmoji}</div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h2 className="text-xl font-bold text-white">{mockUserSquad.name}</h2>
                        <span className="bg-blue-500/30 text-blue-400 text-xs px-2 py-0.5 rounded-full">
                          [{mockUserSquad.tag}]
                        </span>
                      </div>
                      <div className="flex items-center gap-3 mt-1 text-sm text-gray-400">
                        <span className="flex items-center gap-1">
                          <Users className="w-4 h-4" />
                          {mockUserSquad.memberCount}/100
                        </span>
                        <span className="flex items-center gap-1">
                          <Star className="w-4 h-4 text-yellow-400" />
                          Level {mockUserSquad.level}
                        </span>
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-yellow-400">#{mockUserSquad.rank}</div>
                      <p className="text-xs text-gray-400">Global</p>
                    </div>
                  </div>
                  
                  {/* Stats */}
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <div className="bg-gray-800/50 rounded-xl p-3">
                      <p className="text-gray-400 text-xs mb-1">Total Coins</p>
                      <p className="text-xl font-bold text-white">{formatNumber(mockUserSquad.totalCoins)}</p>
                    </div>
                    <div className="bg-gray-800/50 rounded-xl p-3">
                      <p className="text-gray-400 text-xs mb-1">This Week</p>
                      <p className="text-xl font-bold text-green-400">+{formatNumber(mockUserSquad.weeklyCoins)}</p>
                    </div>
                  </div>
                  
                  {/* Weekly Prize */}
                  {mockUserSquad.rank <= 10 && (
                    <div className="bg-gradient-to-r from-yellow-500/20 to-orange-500/20 rounded-xl p-3 flex items-center justify-between border border-yellow-500/30">
                      <div className="flex items-center gap-2">
                        <Gift className="w-5 h-5 text-yellow-400" />
                        <span className="text-white font-medium">Weekly Prize</span>
                      </div>
                      <div className="text-right">
                        <p className="text-yellow-400 font-bold">
                          {formatNumber(SQUAD_PRIZES.find(p => mockUserSquad.rank <= p.rank)?.coins || 0)}
                        </p>
                        <p className="text-purple-400 text-xs">
                          +{formatNumber(SQUAD_PRIZES.find(p => mockUserSquad.rank <= p.rank)?.quack || 0)} $QUACK
                        </p>
                      </div>
                    </div>
                  )}
                  
                  {/* Actions */}
                  <div className="flex gap-2 mt-4">
                    <motion.button
                      onClick={() => setShowMembers(!showMembers)}
                      className="flex-1 bg-blue-500 text-white py-2 rounded-xl font-medium flex items-center justify-center gap-2"
                      whileTap={{ scale: 0.95 }}
                    >
                      <Users className="w-4 h-4" />
                      Members
                    </motion.button>
                    <motion.button
                      className="bg-gray-700 text-white p-2 rounded-xl"
                      whileTap={{ scale: 0.95 }}
                    >
                      <UserPlus className="w-5 h-5" />
                    </motion.button>
                    <motion.button
                      className="bg-gray-700 text-white p-2 rounded-xl"
                      whileTap={{ scale: 0.95 }}
                    >
                      <Settings className="w-5 h-5" />
                    </motion.button>
                  </div>
                </motion.div>
                
                {/* Members List */}
                <AnimatePresence>
                  {showMembers && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="space-y-2"
                    >
                      <h3 className="text-white font-bold flex items-center gap-2">
                        <Trophy className="w-5 h-5 text-yellow-400" />
                        Top Contributors This Week
                      </h3>
                      {mockUserSquad.members.map((member, index) => (
                        <motion.div
                          key={member.visibleId}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.05 }}
                          className={`bg-gray-800/80 rounded-xl p-3 flex items-center gap-3 ${
                            member.username === 'You' ? 'ring-2 ring-yellow-400' : ''
                          }`}
                        >
                          <div className="w-8 text-center font-bold text-gray-400">
                            #{index + 1}
                          </div>
                          <div className="w-10 h-10 bg-gray-700 rounded-full flex items-center justify-center text-lg">
                            🦆
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className={`font-medium ${member.username === 'You' ? 'text-yellow-400' : 'text-white'}`}>
                                {member.username}
                              </span>
                              {getRoleBadge(member.role)}
                            </div>
                            <p className="text-xs text-gray-400">
                              Total: {formatNumber(member.contribution)}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-green-400 font-bold">+{formatNumber(member.weeklyContribution)}</p>
                            <p className="text-xs text-gray-400">this week</p>
                          </div>
                        </motion.div>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
                
                {/* Your Contribution */}
                <div className="bg-gray-800/50 rounded-xl p-4">
                  <h3 className="text-white font-bold mb-3 flex items-center gap-2">
                    <Zap className="w-5 h-5 text-yellow-400" />
                    Your Contribution
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-gray-700/50 rounded-lg p-3 text-center">
                      <p className="text-2xl font-bold text-white">
                        {formatNumber(mockUserSquad.members.find(m => m.username === 'You')?.contribution || 0)}
                      </p>
                      <p className="text-xs text-gray-400">Total Contribution</p>
                    </div>
                    <div className="bg-gray-700/50 rounded-lg p-3 text-center">
                      <p className="text-2xl font-bold text-green-400">
                        +{formatNumber(mockUserSquad.members.find(m => m.username === 'You')?.weeklyContribution || 0)}
                      </p>
                      <p className="text-xs text-gray-400">This Week</p>
                    </div>
                  </div>
                  <p className="text-center text-gray-500 text-xs mt-3">
                    Every coin you earn contributes to your squad!
                  </p>
                </div>
                
                {/* Leave Squad */}
                <motion.button
                  className="w-full bg-red-500/20 text-red-400 py-3 rounded-xl font-medium flex items-center justify-center gap-2 border border-red-500/30"
                  whileTap={{ scale: 0.98 }}
                >
                  <LogOut className="w-5 h-5" />
                  Leave Squad
                </motion.button>
              </>
            ) : (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">🦆</div>
                <h2 className="text-xl font-bold text-white mb-2">No Squad Yet</h2>
                <p className="text-gray-400 mb-6">Join or create a squad to compete with friends!</p>
                <div className="flex gap-3 justify-center">
                  <motion.button
                    onClick={() => setActiveTab('browse')}
                    className="bg-blue-500 text-white px-6 py-3 rounded-xl font-medium"
                    whileTap={{ scale: 0.95 }}
                  >
                    Browse Squads
                  </motion.button>
                  <motion.button
                    onClick={() => setActiveTab('create')}
                    className="bg-gray-700 text-white px-6 py-3 rounded-xl font-medium"
                    whileTap={{ scale: 0.95 }}
                  >
                    Create Squad
                  </motion.button>
                </div>
              </div>
            )}
          </div>
        )}
        
        {/* Browse Tab */}
        {activeTab === 'browse' && (
          <div className="space-y-4 py-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search squads..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-gray-800 text-white pl-10 pr-4 py-3 rounded-xl border border-gray-700 focus:border-blue-500 focus:outline-none"
              />
            </div>
            
            {/* Top Squads */}
            <h3 className="text-white font-bold flex items-center gap-2">
              <Trophy className="w-5 h-5 text-yellow-400" />
              Top Squads
            </h3>
            
            <div className="space-y-2">
              {mockTopSquads.map((squad, index) => (
                <motion.div
                  key={squad.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className={`bg-gray-800/80 rounded-xl p-4 flex items-center gap-3 border ${
                    index === 0 ? 'border-yellow-500/50' : 
                    index === 1 ? 'border-gray-400/50' :
                    index === 2 ? 'border-amber-600/50' : 'border-gray-700'
                  }`}
                >
                  <div className="w-10 text-center">
                    {index < 3 ? (
                      <span className="text-2xl">{['🥇', '🥈', '🥉'][index]}</span>
                    ) : (
                      <span className="text-gray-400 font-bold">#{squad.rank}</span>
                    )}
                  </div>
                  
                  <div className="text-3xl">{squad.logoEmoji}</div>
                  
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white">{squad.name}</span>
                      <span className="text-xs text-gray-400">[{squad.tag}]</span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-gray-400">
                      <span>{squad.memberCount}/100 members</span>
                      <span>Lvl {squad.level}</span>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <p className="text-yellow-400 font-bold">{formatNumber(squad.weeklyCoins)}</p>
                    <p className="text-xs text-gray-400">this week</p>
                  </div>
                  
                  <motion.button
                    className="bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-medium"
                    whileTap={{ scale: 0.95 }}
                  >
                    Join
                  </motion.button>
                </motion.div>
              ))}
            </div>
          </div>
        )}
        
        {/* Create Tab */}
        {activeTab === 'create' && (
          <div className="space-y-4 py-4">
            <div className="bg-gradient-to-br from-blue-600/20 to-purple-600/20 rounded-2xl p-6 border border-blue-500/30">
              <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                <Plus className="w-6 h-6 text-blue-400" />
                Create New Squad
              </h2>
              
              <div className="space-y-4">
                <div>
                  <label className="text-gray-400 text-sm mb-1 block">Squad Name</label>
                  <input
                    type="text"
                    placeholder="Enter squad name..."
                    className="w-full bg-gray-800 text-white px-4 py-3 rounded-xl border border-gray-700 focus:border-blue-500 focus:outline-none"
                    maxLength={30}
                  />
                </div>
                
                <div>
                  <label className="text-gray-400 text-sm mb-1 block">Squad Tag (2-6 characters)</label>
                  <input
                    type="text"
                    placeholder="e.g. DDJ"
                    className="w-full bg-gray-800 text-white px-4 py-3 rounded-xl border border-gray-700 focus:border-blue-500 focus:outline-none uppercase"
                    maxLength={6}
                  />
                </div>
                
                <div>
                  <label className="text-gray-400 text-sm mb-1 block">Squad Emoji</label>
                  <div className="grid grid-cols-6 gap-2">
                    {['🦆', '👑', '⚡', '🔥', '💎', '🚀', '🌟', '🎯', '🏆', '💪', '🎮', '🦅'].map((emoji) => (
                      <motion.button
                        key={emoji}
                        className="bg-gray-800 text-2xl p-3 rounded-xl border border-gray-700 hover:border-blue-500"
                        whileTap={{ scale: 0.9 }}
                      >
                        {emoji}
                      </motion.button>
                    ))}
                  </div>
                </div>
                
                <div>
                  <label className="text-gray-400 text-sm mb-1 block">Description (optional)</label>
                  <textarea
                    placeholder="Tell us about your squad..."
                    className="w-full bg-gray-800 text-white px-4 py-3 rounded-xl border border-gray-700 focus:border-blue-500 focus:outline-none resize-none"
                    rows={3}
                  />
                </div>
                
                <div className="flex items-center justify-between bg-gray-800/50 rounded-xl p-4">
                  <div>
                    <p className="text-white font-medium">Public Squad</p>
                    <p className="text-gray-400 text-xs">Anyone can join</p>
                  </div>
                  <div className="w-12 h-6 bg-blue-500 rounded-full relative cursor-pointer">
                    <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full" />
                  </div>
                </div>
                
                <motion.button
                  className="w-full bg-gradient-to-r from-blue-500 to-purple-500 text-white py-4 rounded-xl font-bold text-lg"
                  whileTap={{ scale: 0.98 }}
                >
                  Create Squad 🦆
                </motion.button>
                
                <p className="text-center text-gray-500 text-xs">
                  Creating a squad is free! Invite friends to compete together.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
