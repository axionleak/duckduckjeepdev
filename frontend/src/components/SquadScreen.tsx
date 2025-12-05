// Duck Duck Jeep - Squad/Team Screen (Connected to Backend)

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Users, Trophy, Crown, Search, Star, LogOut, Loader2, Globe, Lock, RefreshCw
} from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { squadsApi } from '../api/client';

interface Squad {
  id: string;
  name: string;
  tag: string;
  logo: string;
  memberCount: number;
  totalQuack: number;
  weeklyQuack: number;
  leaderId?: string;
  leaderName?: string;
  isPublic?: boolean;
  isOwner?: boolean;
  description?: string;
  createdAt?: number;
}

interface SquadMember {
  telegramId: string;
  username: string;
  role: 'leader' | 'officer' | 'member';
  contribution: number;
  joinedAt: number;
}

interface JoinedSquad extends Squad {
  myRole: string;
  myContribution: number;
}

export function SquadScreen() {
  const [activeTab, setActiveTab] = useState<'my-squad' | 'browse' | 'create'>('my-squad');
  const [ownedSquad, setOwnedSquad] = useState<Squad | null>(null);
  const [joinedSquad, setJoinedSquad] = useState<JoinedSquad | null>(null);
  const [ownedSquadMembers, setOwnedSquadMembers] = useState<SquadMember[]>([]);
  const [joinedSquadMembers, setJoinedSquadMembers] = useState<SquadMember[]>([]);
  const [publicSquads, setPublicSquads] = useState<Squad[]>([]);
  const [leaderboard, setLeaderboard] = useState<Squad[]>([]);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showOwnedMembers, setShowOwnedMembers] = useState(false);
  const [showJoinedMembers, setShowJoinedMembers] = useState(false);
  const [creating, setCreating] = useState(false);
  const [hasCreatedSquad, setHasCreatedSquad] = useState(false);
  
  // Create squad form
  const [newSquadName, setNewSquadName] = useState('');
  const [newSquadTag, setNewSquadTag] = useState('');
  const [newSquadLogo, setNewSquadLogo] = useState('🦆');
  const [newSquadPublic, setNewSquadPublic] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  const { player } = useGameStore();

  // Fetch data whenever player becomes available or changes
  useEffect(() => {
    if (player?.telegramId) {
      console.log('🦆 SquadScreen: fetching data for', player.telegramId);
      fetchData();
    }
  }, [player?.telegramId]);

  // Also ensure we fetch on mount after a delay to catch refresh cases
  useEffect(() => {
    const timer = setTimeout(() => {
      const currentPlayer = useGameStore.getState().player;
      if (currentPlayer?.telegramId) {
        console.log('🦆 SquadScreen: delayed fetch for', currentPlayer.telegramId);
        fetchData();
      }
    }, 500);
    return () => clearTimeout(timer);
  }, []);

  const fetchData = async () => {
    if (!player) {
      console.log('🦆 SquadScreen: No player, skipping fetch');
      return;
    }
    setLoading(true);
    console.log('🦆 SquadScreen: Fetching data for player', player.telegramId);
    
    try {
      // Fetch user's squads (owned + joined)
      const mySquadRes = await squadsApi.getUserSquad(String(player.telegramId));
      console.log('🦆 SquadScreen: getUserSquad response:', mySquadRes);
      
      if (mySquadRes.data?.success) {
        // Set owned squad
        if (mySquadRes.data.ownedSquad) {
          console.log('🦆 SquadScreen: Setting owned squad:', mySquadRes.data.ownedSquad);
          setOwnedSquad(mySquadRes.data.ownedSquad);
          setHasCreatedSquad(true);
          
          // Fetch owned squad members
          const detailRes = await squadsApi.get(mySquadRes.data.ownedSquad.id);
          console.log('🦆 SquadScreen: Owned squad details:', detailRes);
          if (detailRes.data?.success) {
            setOwnedSquadMembers(detailRes.data.members || []);
          }
        } else {
          setOwnedSquad(null);
          setHasCreatedSquad(false);
        }
        
        // Set joined squad
        if (mySquadRes.data.joinedSquad) {
          console.log('🦆 SquadScreen: Setting joined squad:', mySquadRes.data.joinedSquad);
          setJoinedSquad(mySquadRes.data.joinedSquad);
          
          // Fetch joined squad members
          const detailRes = await squadsApi.get(mySquadRes.data.joinedSquad.id);
          console.log('🦆 SquadScreen: Joined squad details:', detailRes);
          if (detailRes.data?.success) {
            setJoinedSquadMembers(detailRes.data.members || []);
          }
        } else {
          setJoinedSquad(null);
          setJoinedSquadMembers([]);
        }
      } else {
        console.log('🦆 SquadScreen: getUserSquad failed or no data');
      }
      
      // Fetch public squads
      const publicRes = await squadsApi.list(20, 0);
      console.log('🦆 SquadScreen: Public squads response:', publicRes);
      if (publicRes.data?.success) {
        setPublicSquads(publicRes.data.squads || []);
      }
      
      // Fetch leaderboard
      const lbRes = await squadsApi.leaderboard();
      if (lbRes.data?.success) {
        setLeaderboard(lbRes.data.leaderboard || []);
      }
    } catch (error) {
      console.error('🦆 SquadScreen: Failed to fetch squad data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleJoinSquad = async (squadId: string) => {
    if (!player || joining) return;
    setJoining(squadId);
    try {
      const response = await squadsApi.join(squadId, String(player.telegramId));
      if (response.data?.success) {
        await fetchData();
        setActiveTab('my-squad');
      }
    } catch (error) {
      console.error('Failed to join squad:', error);
    } finally {
      setJoining(null);
    }
  };

  const handleLeaveSquad = async () => {
    if (!player || !joinedSquad) return;
    try {
      const response = await squadsApi.leave(joinedSquad.id, String(player.telegramId));
      if (response.data?.success) {
        setJoinedSquad(null);
        setJoinedSquadMembers([]);
        await fetchData();
      }
    } catch (error) {
      console.error('Failed to leave squad:', error);
    }
  };

  const handleCreateSquad = async () => {
    if (!player || !newSquadName || !newSquadTag) return;
    setCreating(true);
    setErrorMessage(null);
    try {
      const response = await squadsApi.create({
        telegramId: String(player.telegramId),
        name: newSquadName,
        tag: newSquadTag,
        logo: newSquadLogo,
        isPublic: newSquadPublic,
      });
      if (response.data?.success) {
        await fetchData();
        setActiveTab('my-squad');
        setNewSquadName('');
        setNewSquadTag('');
      } else if (response.error) {
        setErrorMessage(response.error);
      }
    } catch (error) {
      console.error('Failed to create squad:', error);
      setErrorMessage('Failed to create squad. Please try again.');
    } finally {
      setCreating(false);
    }
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000000000) return (num / 1000000000).toFixed(1) + 'B';
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'leader': return <Crown className="w-4 h-4 text-yellow-400" />;
      case 'officer': return <Star className="w-4 h-4 text-purple-400" />;
      default: return null;
    }
  };

  const filteredSquads = publicSquads.filter(s => 
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.tag.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Check if user is viewing their own squad (created and joined same squad)
  const isInOwnSquad = ownedSquad && joinedSquad && ownedSquad.id === joinedSquad.id;

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-400" />
      </div>
    );
  }

  return (
    <div className="flex-1 pb-24 overflow-hidden flex flex-col">
      {/* Header */}
      <div className="bg-gradient-to-b from-blue-900/50 to-transparent p-4 pt-6">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Users className="w-7 h-7 text-blue-400" />
            Squads
          </h1>
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => fetchData()}
            className="p-2 bg-gray-800/50 rounded-lg"
          >
            <RefreshCw className="w-5 h-5 text-gray-400" />
          </motion.button>
        </div>
        
        {/* Tabs */}
        <div className="flex gap-2 bg-gray-800/50 p-1 rounded-xl">
          {[
            { id: 'my-squad', label: 'My Squad' },
            { id: 'browse', label: 'Browse' },
            { id: 'create', label: 'Create' },
          ].map((tab) => (
            <motion.button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
                activeTab === tab.id ? 'bg-blue-500 text-white' : 'text-gray-400 hover:text-white'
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
            
            {/* Show owned squad if exists and NOT in own squad (left it but still owns it) */}
            {ownedSquad && !isInOwnSquad && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-gradient-to-br from-yellow-600/20 to-orange-600/20 rounded-2xl p-5 border border-yellow-500/30"
              >
                <div className="flex items-center gap-2 mb-3">
                  <Crown className="w-5 h-5 text-yellow-400" />
                  <span className="text-yellow-400 font-bold text-sm">YOUR SQUAD (Owner)</span>
                </div>
                
                <div className="flex items-center gap-4 mb-4">
                  <div className="text-5xl">{ownedSquad.logo}</div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h2 className="text-xl font-bold text-white">{ownedSquad.name}</h2>
                      <span className="bg-yellow-500/30 text-yellow-400 text-xs px-2 py-0.5 rounded-full">
                        [{ownedSquad.tag}]
                      </span>
                    </div>
                    <p className="text-gray-400 text-sm">{ownedSquad.memberCount} members</p>
                    <div className="flex items-center gap-2 mt-1">
                      {ownedSquad.isPublic ? (
                        <span className="flex items-center gap-1 text-green-400 text-xs">
                          <Globe className="w-3 h-3" /> Public
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-orange-400 text-xs">
                          <Lock className="w-3 h-3" /> Private
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                
                {/* Stats */}
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="bg-gray-800/50 rounded-xl p-3 text-center">
                    <p className="text-xl font-bold text-yellow-400">{formatNumber(ownedSquad.totalQuack)}</p>
                    <p className="text-xs text-gray-400">Total $QUACK</p>
                  </div>
                  <div className="bg-gray-800/50 rounded-xl p-3 text-center">
                    <p className="text-xl font-bold text-green-400">{formatNumber(ownedSquad.weeklyQuack)}</p>
                    <p className="text-xs text-gray-400">This Week</p>
                  </div>
                </div>
                
                {/* Actions */}
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setShowOwnedMembers(!showOwnedMembers)}
                  className="w-full bg-yellow-500/20 text-yellow-400 py-2 rounded-xl flex items-center justify-center gap-2"
                >
                  <Users className="w-4 h-4" />
                  {showOwnedMembers ? 'Hide Members' : 'View Members'}
                </motion.button>
                
                {/* Members List */}
                <AnimatePresence>
                  {showOwnedMembers && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="space-y-2 mt-4"
                    >
                      {ownedSquadMembers.map((member, idx) => (
                        <div key={member.telegramId} className="bg-gray-800/50 rounded-xl p-3 flex items-center gap-3">
                          <span className="text-gray-500 w-6">#{idx + 1}</span>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-white font-medium">{member.username}</span>
                              {getRoleBadge(member.role)}
                            </div>
                          </div>
                          <span className="text-yellow-400 font-bold">{formatNumber(member.contribution)}</span>
                        </div>
                      ))}
                      {ownedSquadMembers.length === 0 && (
                        <p className="text-gray-500 text-center py-2">No members yet</p>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}
            
            {/* Show joined squad if different from owned */}
            {joinedSquad && !isInOwnSquad && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-gradient-to-br from-blue-600/20 to-purple-600/20 rounded-2xl p-5 border border-blue-500/30"
              >
                <div className="flex items-center gap-2 mb-3">
                  <Users className="w-5 h-5 text-blue-400" />
                  <span className="text-blue-400 font-bold text-sm">JOINED SQUAD</span>
                </div>
                
                <div className="flex items-center gap-4 mb-4">
                  <div className="text-5xl">{joinedSquad.logo}</div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h2 className="text-xl font-bold text-white">{joinedSquad.name}</h2>
                      <span className="bg-blue-500/30 text-blue-400 text-xs px-2 py-0.5 rounded-full">
                        [{joinedSquad.tag}]
                      </span>
                    </div>
                    <p className="text-gray-400 text-sm">{joinedSquad.memberCount} members</p>
                    <p className="text-purple-400 text-sm">Your role: {joinedSquad.myRole}</p>
                  </div>
                </div>
                
                {/* Stats */}
                <div className="grid grid-cols-3 gap-3 mb-4">
                  <div className="bg-gray-800/50 rounded-xl p-3 text-center">
                    <p className="text-xl font-bold text-yellow-400">{formatNumber(joinedSquad.totalQuack)}</p>
                    <p className="text-xs text-gray-400">Total $QUACK</p>
                  </div>
                  <div className="bg-gray-800/50 rounded-xl p-3 text-center">
                    <p className="text-xl font-bold text-green-400">{formatNumber(joinedSquad.weeklyQuack)}</p>
                    <p className="text-xs text-gray-400">This Week</p>
                  </div>
                  <div className="bg-gray-800/50 rounded-xl p-3 text-center">
                    <p className="text-xl font-bold text-purple-400">{formatNumber(joinedSquad.myContribution)}</p>
                    <p className="text-xs text-gray-400">Your Contrib</p>
                  </div>
                </div>
                
                {/* Actions */}
                <div className="flex gap-2">
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setShowJoinedMembers(!showJoinedMembers)}
                    className="flex-1 bg-blue-500/20 text-blue-400 py-2 rounded-xl flex items-center justify-center gap-2"
                  >
                    <Users className="w-4 h-4" />
                    Members
                  </motion.button>
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={handleLeaveSquad}
                    className="bg-red-500/20 text-red-400 px-4 py-2 rounded-xl flex items-center gap-2"
                  >
                    <LogOut className="w-4 h-4" />
                  </motion.button>
                </div>
                
                {/* Members List */}
                <AnimatePresence>
                  {showJoinedMembers && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="space-y-2 mt-4"
                    >
                      {joinedSquadMembers.map((member, idx) => (
                        <div key={member.telegramId} className="bg-gray-800/50 rounded-xl p-3 flex items-center gap-3">
                          <span className="text-gray-500 w-6">#{idx + 1}</span>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-white font-medium">{member.username}</span>
                              {getRoleBadge(member.role)}
                            </div>
                          </div>
                          <span className="text-yellow-400 font-bold">{formatNumber(member.contribution)}</span>
                        </div>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}
            
            {/* If user is in their own squad, show combined view */}
            {isInOwnSquad && joinedSquad && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-gradient-to-br from-yellow-600/20 via-blue-600/20 to-purple-600/20 rounded-2xl p-5 border border-yellow-500/30"
              >
                <div className="flex items-center gap-2 mb-3">
                  <Crown className="w-5 h-5 text-yellow-400" />
                  <span className="text-yellow-400 font-bold text-sm">YOUR SQUAD (Leader)</span>
                </div>
                
                <div className="flex items-center gap-4 mb-4">
                  <div className="text-5xl">{joinedSquad.logo}</div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h2 className="text-xl font-bold text-white">{joinedSquad.name}</h2>
                      <span className="bg-yellow-500/30 text-yellow-400 text-xs px-2 py-0.5 rounded-full">
                        [{joinedSquad.tag}]
                      </span>
                    </div>
                    <p className="text-gray-400 text-sm">{joinedSquad.memberCount} members</p>
                    <div className="flex items-center gap-2 mt-1">
                      {ownedSquad?.isPublic ? (
                        <span className="flex items-center gap-1 text-green-400 text-xs">
                          <Globe className="w-3 h-3" /> Public
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-orange-400 text-xs">
                          <Lock className="w-3 h-3" /> Private
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                
                {/* Stats */}
                <div className="grid grid-cols-3 gap-3 mb-4">
                  <div className="bg-gray-800/50 rounded-xl p-3 text-center">
                    <p className="text-xl font-bold text-yellow-400">{formatNumber(joinedSquad.totalQuack)}</p>
                    <p className="text-xs text-gray-400">Total $QUACK</p>
                  </div>
                  <div className="bg-gray-800/50 rounded-xl p-3 text-center">
                    <p className="text-xl font-bold text-green-400">{formatNumber(joinedSquad.weeklyQuack)}</p>
                    <p className="text-xs text-gray-400">This Week</p>
                  </div>
                  <div className="bg-gray-800/50 rounded-xl p-3 text-center">
                    <p className="text-xl font-bold text-purple-400">{formatNumber(joinedSquad.myContribution)}</p>
                    <p className="text-xs text-gray-400">Your Contrib</p>
                  </div>
                </div>
                
                {/* Actions */}
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setShowOwnedMembers(!showOwnedMembers)}
                  className="w-full bg-yellow-500/20 text-yellow-400 py-2 rounded-xl flex items-center justify-center gap-2"
                >
                  <Users className="w-4 h-4" />
                  {showOwnedMembers ? 'Hide Members' : 'View Members'}
                </motion.button>
                
                {/* Members List */}
                <AnimatePresence>
                  {showOwnedMembers && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="space-y-2 mt-4"
                    >
                      {ownedSquadMembers.map((member, idx) => (
                        <div key={member.telegramId} className="bg-gray-800/50 rounded-xl p-3 flex items-center gap-3">
                          <span className="text-gray-500 w-6">#{idx + 1}</span>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-white font-medium">{member.username}</span>
                              {getRoleBadge(member.role)}
                            </div>
                          </div>
                          <span className="text-yellow-400 font-bold">{formatNumber(member.contribution)}</span>
                        </div>
                      ))}
                      {ownedSquadMembers.length === 0 && (
                        <p className="text-gray-500 text-center py-2">No members yet</p>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}
            
            {/* No squad state */}
            {!ownedSquad && !joinedSquad && (
              <div className="text-center py-12">
                <Users className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-white mb-2">No Squad Yet</h3>
                <p className="text-gray-400 mb-6">Join a squad or create your own!</p>
                <div className="flex gap-3 justify-center">
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setActiveTab('browse')}
                    className="bg-blue-500 text-white px-6 py-3 rounded-xl font-bold"
                  >
                    Browse Squads
                  </motion.button>
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setActiveTab('create')}
                    className="bg-purple-500 text-white px-6 py-3 rounded-xl font-bold"
                  >
                    Create Squad
                  </motion.button>
                </div>
              </div>
            )}
            
            {/* Leaderboard */}
            {leaderboard.length > 0 && (
              <div className="mt-6">
                <h3 className="text-white font-bold mb-3 flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-yellow-400" />
                  Top Squads
                </h3>
                <div className="space-y-2">
                  {leaderboard.slice(0, 5).map((squad, idx) => (
                    <div key={squad.id} className="bg-gray-800/50 rounded-xl p-3 flex items-center gap-3">
                      <span className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                        idx === 0 ? 'bg-yellow-500 text-black' :
                        idx === 1 ? 'bg-gray-400 text-black' :
                        idx === 2 ? 'bg-orange-600 text-white' :
                        'bg-gray-700 text-gray-400'
                      }`}>
                        {idx + 1}
                      </span>
                      <span className="text-2xl">{squad.logo}</span>
                      <div className="flex-1">
                        <p className="text-white font-medium">{squad.name}</p>
                        <p className="text-gray-400 text-xs">{squad.memberCount} members</p>
                      </div>
                      <span className="text-yellow-400 font-bold">{formatNumber(squad.totalQuack)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        
        {/* Browse Tab */}
        {activeTab === 'browse' && (
          <div className="py-4 space-y-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search squads..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    // Clear search to show all squads, or keep current filter
                  }
                }}
                className="w-full bg-gray-800 text-white pl-10 pr-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            {/* Info text */}
            <p className="text-gray-400 text-sm text-center">
              {publicSquads.length} public squad{publicSquads.length !== 1 ? 's' : ''} available to join
            </p>
            
            {/* Squad List */}
            <div className="space-y-3">
              {filteredSquads.length > 0 ? filteredSquads.map((squad) => (
                <motion.div
                  key={squad.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-gray-800/50 rounded-xl p-4"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{squad.logo}</span>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-white font-medium">{squad.name}</h3>
                        <span className="text-gray-500 text-xs">[{squad.tag}]</span>
                      </div>
                      <p className="text-gray-400 text-sm">
                        {squad.memberCount} member{squad.memberCount !== 1 ? 's' : ''} • {formatNumber(squad.totalQuack)} $QUACK
                      </p>
                      {squad.leaderName && (
                        <p className="text-gray-500 text-xs flex items-center gap-1">
                          <Crown className="w-3 h-3 text-yellow-400" />
                          Led by {squad.leaderName}
                        </p>
                      )}
                    </div>
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handleJoinSquad(squad.id)}
                      disabled={!!joinedSquad || joining === squad.id}
                      className={`px-4 py-2 rounded-xl font-bold text-sm ${
                        joinedSquad ? 'bg-gray-600 text-gray-400' :
                        joining === squad.id ? 'bg-gray-600 text-gray-400' :
                        'bg-blue-500 text-white'
                      }`}
                    >
                      {joining === squad.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : joinedSquad ? 'In Squad' : 'Join'}
                    </motion.button>
                  </div>
                </motion.div>
              )) : (
                <div className="text-center py-8">
                  <Users className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                  <p className="text-gray-500">
                    {searchQuery ? 'No squads match your search' : 'No public squads available yet'}
                  </p>
                  <p className="text-gray-600 text-sm mt-1">
                    Be the first to create one!
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
        
        {/* Create Tab */}
        {activeTab === 'create' && (
          <div className="py-4 space-y-4">
            {hasCreatedSquad ? (
              <div className="text-center py-12">
                <Crown className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-white mb-2">You Already Own a Squad</h3>
                <p className="text-gray-400 mb-4">Each user can only create one squad.</p>
                {ownedSquad && (
                  <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 text-left">
                    <div className="flex items-center gap-3">
                      <span className="text-4xl">{ownedSquad.logo}</span>
                      <div>
                        <h4 className="text-white font-bold">{ownedSquad.name}</h4>
                        <p className="text-yellow-400 text-sm">[{ownedSquad.tag}]</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : joinedSquad ? (
              <div className="text-center py-12">
                <p className="text-gray-400">You must leave your current squad before creating a new one.</p>
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={handleLeaveSquad}
                  className="mt-4 bg-red-500/20 text-red-400 px-6 py-3 rounded-xl font-bold"
                >
                  Leave Current Squad
                </motion.button>
              </div>
            ) : (
              <>
                <div className="text-center mb-6">
                  <span className="text-6xl">{newSquadLogo}</span>
                </div>
                
                {/* Logo Picker */}
                <div className="flex flex-wrap gap-2 justify-center mb-4">
                  {['🦆', '🚙', '👑', '⚡', '💎', '🔥', '🎯', '🏆', '⭐', '🌟'].map((emoji) => (
                    <motion.button
                      key={emoji}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => setNewSquadLogo(emoji)}
                      className={`w-12 h-12 rounded-xl text-2xl ${
                        newSquadLogo === emoji ? 'bg-blue-500' : 'bg-gray-800'
                      }`}
                    >
                      {emoji}
                    </motion.button>
                  ))}
                </div>
                
                <input
                  type="text"
                  placeholder="Squad Name"
                  value={newSquadName}
                  onChange={(e) => setNewSquadName(e.target.value)}
                  maxLength={30}
                  className="w-full bg-gray-800 text-white px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                
                <input
                  type="text"
                  placeholder="Tag (3-5 letters)"
                  value={newSquadTag}
                  onChange={(e) => setNewSquadTag(e.target.value.toUpperCase())}
                  maxLength={5}
                  className="w-full bg-gray-800 text-white px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                
                <label className="flex items-center gap-3 text-white">
                  <input
                    type="checkbox"
                    checked={newSquadPublic}
                    onChange={(e) => setNewSquadPublic(e.target.checked)}
                    className="w-5 h-5 rounded"
                  />
                  <span className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-green-400" />
                    Public squad (anyone can join)
                  </span>
                </label>
                
                {errorMessage && (
                  <div className="bg-red-500/20 border border-red-500 rounded-xl p-3 text-red-400 text-sm">
                    {errorMessage}
                  </div>
                )}
                
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={handleCreateSquad}
                  disabled={!newSquadName || newSquadTag.length < 3 || creating}
                  className={`w-full py-4 rounded-xl font-bold text-lg ${
                    !newSquadName || newSquadTag.length < 3 ? 'bg-gray-600 text-gray-400' :
                    creating ? 'bg-gray-600 text-gray-400' :
                    'bg-gradient-to-r from-blue-500 to-purple-500 text-white'
                  }`}
                >
                  {creating ? (
                    <span className="flex items-center justify-center gap-2">
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Creating...
                    </span>
                  ) : (
                    'Create Squad'
                  )}
                </motion.button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default SquadScreen;
