// Duck Duck Jeep - Squad/Team Screen (Simplified & Fixed)

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Users, Crown, Search, Star, LogOut, Loader2, Globe, RefreshCw, Trash2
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
  myRole?: string;
  myContribution?: number;
}

interface SquadMember {
  telegramId: string;
  username: string;
  role: 'leader' | 'officer' | 'member';
  contribution: number;
  joinedAt: number;
}

export function SquadScreen() {
  const [activeTab, setActiveTab] = useState<'my-squad' | 'browse' | 'create'>('my-squad');
  const [mySquad, setMySquad] = useState<Squad | null>(null);
  const [mySquadMembers, setMySquadMembers] = useState<SquadMember[]>([]);
  const [publicSquads, setPublicSquads] = useState<Squad[]>([]);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showMembers, setShowMembers] = useState(false);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [hasOwnSquad, setHasOwnSquad] = useState(false);
  
  // Create squad form
  const [newSquadName, setNewSquadName] = useState('');
  const [newSquadTag, setNewSquadTag] = useState('');
  const [newSquadLogo, setNewSquadLogo] = useState('🦆');
  const [newSquadPublic, setNewSquadPublic] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  const { player } = useGameStore();

  const fetchData = useCallback(async () => {
    const currentPlayer = player || useGameStore.getState().player;
    if (!currentPlayer?.telegramId) {
      console.log('🦆 SquadScreen: No player available');
      setLoading(false);
      return;
    }
    
    console.log('🦆 SquadScreen: Fetching for player', currentPlayer.telegramId);
    setLoading(true);
    
    try {
      // Fetch user's squad info
      const userSquadRes = await squadsApi.getUserSquad(String(currentPlayer.telegramId));
      console.log('🦆 User squad response:', userSquadRes);
      
      if (userSquadRes.data?.success) {
        // Set the squad the user is currently in
        if (userSquadRes.data.joinedSquad) {
          setMySquad(userSquadRes.data.joinedSquad);
          
          // Fetch members
          const detailRes = await squadsApi.get(userSquadRes.data.joinedSquad.id);
          if (detailRes.data?.success) {
            setMySquadMembers(detailRes.data.members || []);
          }
        } else {
          setMySquad(null);
          setMySquadMembers([]);
        }
        
        // Track if user has created a squad
        setHasOwnSquad(!!userSquadRes.data.ownedSquad);
      }
      
      // Fetch public squads for browsing
      const publicRes = await squadsApi.list(50, 0);
      console.log('🦆 Public squads response:', publicRes);
      
      if (publicRes.data?.success) {
        setPublicSquads(publicRes.data.squads || []);
      }
      
    } catch (error) {
      console.error('🦆 SquadScreen fetch error:', error);
    } finally {
      setLoading(false);
    }
  }, [player]);

  // Initial fetch
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Also fetch when player changes
  useEffect(() => {
    if (player?.telegramId) {
      fetchData();
    }
  }, [player?.telegramId, fetchData]);

  const handleJoinSquad = async (squadId: string) => {
    const currentPlayer = player || useGameStore.getState().player;
    if (!currentPlayer || joining) return;
    
    setJoining(squadId);
    setErrorMessage(null);
    
    try {
      const response = await squadsApi.join(squadId, String(currentPlayer.telegramId));
      console.log('🦆 Join response:', response);
      
      if (response.data?.success) {
        await fetchData();
        setActiveTab('my-squad');
      } else if (response.error) {
        setErrorMessage(response.error);
      }
    } catch (error) {
      console.error('Failed to join squad:', error);
      setErrorMessage('Failed to join squad');
    } finally {
      setJoining(null);
    }
  };

  const handleLeaveSquad = async () => {
    const currentPlayer = player || useGameStore.getState().player;
    if (!currentPlayer || !mySquad) return;
    
    try {
      const response = await squadsApi.leave(mySquad.id, String(currentPlayer.telegramId));
      if (response.data?.success) {
        setMySquad(null);
        setMySquadMembers([]);
        await fetchData();
      } else if (response.error) {
        setErrorMessage(response.error);
      }
    } catch (error) {
      console.error('Failed to leave squad:', error);
    }
  };

  const handleDeleteSquad = async () => {
    const currentPlayer = player || useGameStore.getState().player;
    if (!currentPlayer || !mySquad || deleting) return;
    
    setDeleting(true);
    setErrorMessage(null);
    
    try {
      const response = await squadsApi.delete(mySquad.id, String(currentPlayer.telegramId));
      console.log('🦆 Delete response:', response);
      
      if (response.data?.success) {
        setMySquad(null);
        setMySquadMembers([]);
        setHasOwnSquad(false);
        setShowDeleteConfirm(false);
        await fetchData();
      } else if (response.error) {
        setErrorMessage(response.error);
      }
    } catch (error) {
      console.error('Failed to delete squad:', error);
      setErrorMessage('Failed to delete squad');
    } finally {
      setDeleting(false);
    }
  };

  const handleCreateSquad = async () => {
    const currentPlayer = player || useGameStore.getState().player;
    if (!currentPlayer || !newSquadName || !newSquadTag) return;
    
    setCreating(true);
    setErrorMessage(null);
    
    try {
      const response = await squadsApi.create({
        telegramId: String(currentPlayer.telegramId),
        name: newSquadName,
        tag: newSquadTag,
        logo: newSquadLogo,
        isPublic: newSquadPublic,
      });
      
      console.log('🦆 Create squad response:', response);
      
      if (response.data?.success) {
        await fetchData();
        setActiveTab('my-squad');
        setNewSquadName('');
        setNewSquadTag('');
        setNewSquadLogo('🦆');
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
        
        {/* ==================== MY SQUAD TAB ==================== */}
        {activeTab === 'my-squad' && (
          <div className="space-y-4 py-4">
            {mySquad ? (
              <>
                {/* Squad Card */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-gradient-to-br from-yellow-600/20 via-blue-600/20 to-purple-600/20 rounded-2xl p-5 border border-yellow-500/30"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <Crown className="w-5 h-5 text-yellow-400" />
                    <span className="text-yellow-400 font-bold text-sm">
                      {mySquad.myRole === 'leader' ? 'YOUR SQUAD (Leader)' : 'JOINED SQUAD'}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-4 mb-4">
                    <div className="text-5xl">{mySquad.logo}</div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h2 className="text-xl font-bold text-white">{mySquad.name}</h2>
                        <span className="bg-yellow-500/30 text-yellow-400 text-xs px-2 py-0.5 rounded-full">
                          [{mySquad.tag}]
                        </span>
                      </div>
                      <p className="text-gray-400 text-sm">{mySquad.memberCount} members</p>
                      <p className="text-purple-400 text-sm capitalize">Role: {mySquad.myRole}</p>
                    </div>
                  </div>
                  
                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-3 mb-4">
                    <div className="bg-gray-800/50 rounded-xl p-3 text-center">
                      <p className="text-xl font-bold text-yellow-400">{formatNumber(mySquad.totalQuack)}</p>
                      <p className="text-xs text-gray-400">Total $QUACK</p>
                    </div>
                    <div className="bg-gray-800/50 rounded-xl p-3 text-center">
                      <p className="text-xl font-bold text-green-400">{formatNumber(mySquad.weeklyQuack)}</p>
                      <p className="text-xs text-gray-400">This Week</p>
                    </div>
                    <div className="bg-gray-800/50 rounded-xl p-3 text-center">
                      <p className="text-xl font-bold text-purple-400">{formatNumber(mySquad.myContribution || 0)}</p>
                      <p className="text-xs text-gray-400">Your Contrib</p>
                    </div>
                  </div>
                  
                  {/* Actions */}
                  <div className="flex gap-2">
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setShowMembers(!showMembers)}
                      className="flex-1 bg-blue-500/20 text-blue-400 py-2 rounded-xl flex items-center justify-center gap-2"
                    >
                      <Users className="w-4 h-4" />
                      {showMembers ? 'Hide' : 'View'} Members
                    </motion.button>
                    {mySquad.myRole === 'leader' ? (
                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setShowDeleteConfirm(true)}
                        className="bg-red-500/20 text-red-400 px-4 py-2 rounded-xl flex items-center gap-2"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span className="text-sm">Delete</span>
                      </motion.button>
                    ) : (
                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        onClick={handleLeaveSquad}
                        className="bg-red-500/20 text-red-400 px-4 py-2 rounded-xl flex items-center gap-2"
                      >
                        <LogOut className="w-4 h-4" />
                        <span className="text-sm">Leave</span>
                      </motion.button>
                    )}
                  </div>
                  
                  {/* Delete Confirmation Modal */}
                  <AnimatePresence>
                    {showDeleteConfirm && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
                        onClick={() => setShowDeleteConfirm(false)}
                      >
                        <motion.div
                          initial={{ scale: 0.9, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.9, opacity: 0 }}
                          className="bg-gray-900 rounded-2xl p-6 max-w-sm w-full border border-red-500/30"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="text-center">
                            <Trash2 className="w-12 h-12 text-red-500 mx-auto mb-4" />
                            <h3 className="text-xl font-bold text-white mb-2">Delete Squad?</h3>
                            <p className="text-gray-400 mb-6">
                              This will permanently delete <span className="text-white font-bold">{mySquad.name}</span> and remove all {mySquad.memberCount} members. This cannot be undone.
                            </p>
                            {errorMessage && (
                              <div className="bg-red-500/20 border border-red-500 rounded-xl p-3 text-red-400 text-sm mb-4">
                                {errorMessage}
                              </div>
                            )}
                            <div className="flex gap-3">
                              <motion.button
                                whileTap={{ scale: 0.95 }}
                                onClick={() => setShowDeleteConfirm(false)}
                                className="flex-1 bg-gray-700 text-white py-3 rounded-xl font-bold"
                              >
                                Cancel
                              </motion.button>
                              <motion.button
                                whileTap={{ scale: 0.95 }}
                                onClick={handleDeleteSquad}
                                disabled={deleting}
                                className="flex-1 bg-red-500 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2"
                              >
                                {deleting ? (
                                  <Loader2 className="w-5 h-5 animate-spin" />
                                ) : (
                                  'Delete'
                                )}
                              </motion.button>
                            </div>
                          </div>
                        </motion.div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
                
                {/* Members List */}
                <AnimatePresence>
                  {showMembers && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="bg-gray-800/30 rounded-xl p-4 space-y-2"
                    >
                      <h3 className="text-white font-bold mb-3">Squad Members ({mySquadMembers.length})</h3>
                      {mySquadMembers.length > 0 ? mySquadMembers.map((member, idx) => (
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
                      )) : (
                        <p className="text-gray-500 text-center">No members found</p>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </>
            ) : (
              /* No Squad State */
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
          </div>
        )}
        
        {/* ==================== BROWSE TAB ==================== */}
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
                onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
                className="w-full bg-gray-800 text-white pl-10 pr-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            {/* Count */}
            <p className="text-gray-400 text-sm text-center">
              {filteredSquads.length} public squad{filteredSquads.length !== 1 ? 's' : ''} available
            </p>
            
            {/* Error Message */}
            {errorMessage && (
              <div className="bg-red-500/20 border border-red-500 rounded-xl p-3 text-red-400 text-sm">
                {errorMessage}
              </div>
            )}
            
            {/* Squad List */}
            <div className="space-y-3">
              {filteredSquads.length > 0 ? filteredSquads
                .filter(squad => !mySquad || squad.id !== mySquad.id) // Hide user's own squad
                .map((squad) => (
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
                      disabled={!!mySquad || joining === squad.id}
                      className={`px-4 py-2 rounded-xl font-bold text-sm ${
                        mySquad ? 'bg-gray-600 text-gray-400 cursor-not-allowed' :
                        joining === squad.id ? 'bg-gray-600 text-gray-400' :
                        'bg-blue-500 text-white'
                      }`}
                    >
                      {joining === squad.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : mySquad ? 'In Squad' : 'Join'}
                    </motion.button>
                  </div>
                </motion.div>
              )) : (
                <div className="text-center py-8">
                  <Users className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                  <p className="text-gray-500">
                    {searchQuery ? 'No squads match your search' : 'No public squads yet'}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
        
        {/* ==================== CREATE TAB ==================== */}
        {activeTab === 'create' && (
          <div className="py-4 space-y-4">
            {hasOwnSquad ? (
              <div className="text-center py-12">
                <Crown className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-white mb-2">You Already Own a Squad</h3>
                <p className="text-gray-400">Each user can only create one squad.</p>
              </div>
            ) : mySquad ? (
              <div className="text-center py-12">
                <Users className="w-16 h-16 text-blue-500 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-white mb-2">Leave Current Squad First</h3>
                <p className="text-gray-400 mb-4">You must leave your current squad before creating a new one.</p>
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={handleLeaveSquad}
                  className="bg-red-500/20 text-red-400 px-6 py-3 rounded-xl font-bold"
                >
                  Leave Squad
                </motion.button>
              </div>
            ) : (
              <>
                <div className="text-center mb-6">
                  <span className="text-6xl">{newSquadLogo}</span>
                </div>
                
                {/* Logo Picker */}
                <div className="flex flex-wrap gap-2 justify-center mb-4">
                  {['🦆', '🚙', '👑', '⚡', '💎', '🔥', '🎯', '🏆', '⭐', '🌟', '🦅', '🐺'].map((emoji) => (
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
                  onChange={(e) => setNewSquadTag(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                  maxLength={5}
                  className="w-full bg-gray-800 text-white px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                
                <label className="flex items-center gap-3 text-white p-2">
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
