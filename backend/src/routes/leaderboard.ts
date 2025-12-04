import { Router } from 'express';

const router = Router();

// In-memory leaderboard (sorted by total QUACK)
interface LeaderboardEntry {
  playerId: string;
  username: string;
  totalQuack: number;
  totalTaps: number;
  rank: string;
  duck: string;
  lastActive: number;
}

const leaderboardData: Map<string, LeaderboardEntry> = new Map();

// Rank thresholds
const RANKS = [
  { name: 'Diamond Duck', minQuack: 10000000, icon: '💎' },
  { name: 'Platinum Duck', minQuack: 1000000, icon: '🌟' },
  { name: 'Gold Duck', minQuack: 100000, icon: '🥇' },
  { name: 'Silver Duck', minQuack: 10000, icon: '🥈' },
  { name: 'Bronze Duckling', minQuack: 0, icon: '🥉' }
];

function calculateRank(quack: number): { name: string; icon: string } {
  for (const rank of RANKS) {
    if (quack >= rank.minQuack) {
      return { name: rank.name, icon: rank.icon };
    }
  }
  return { name: 'Bronze Duckling', icon: '🥉' };
}

// POST /api/leaderboard/update - Update player's leaderboard entry
router.post('/update', (req, res) => {
  try {
    const { playerId, username, totalQuack, totalTaps, duck } = req.body;
    
    if (!playerId) {
      return res.status(400).json({ error: 'Player ID required' });
    }
    
    const rank = calculateRank(totalQuack || 0);
    
    leaderboardData.set(playerId, {
      playerId,
      username: username || `Duck${playerId.slice(0, 6)}`,
      totalQuack: totalQuack || 0,
      totalTaps: totalTaps || 0,
      rank: rank.name,
      duck: duck || 'snowbird',
      lastActive: Date.now()
    });
    
    res.json({
      success: true,
      rank: rank.name,
      rankIcon: rank.icon
    });
  } catch (error) {
    console.error('Leaderboard update error:', error);
    res.status(500).json({ error: 'Failed to update leaderboard' });
  }
});

// GET /api/leaderboard/global - Get global leaderboard
router.get('/global', (req, res) => {
  try {
    const { limit = 100, offset = 0 } = req.query;
    
    const sorted = Array.from(leaderboardData.values())
      .sort((a, b) => b.totalQuack - a.totalQuack)
      .slice(Number(offset), Number(offset) + Number(limit));
    
    // Add position to each entry
    const leaderboard = sorted.map((entry, index) => ({
      position: Number(offset) + index + 1,
      ...entry
    }));
    
    res.json({
      leaderboard,
      totalPlayers: leaderboardData.size,
      updatedAt: Date.now()
    });
  } catch (error) {
    console.error('Global leaderboard error:', error);
    res.status(500).json({ error: 'Failed to get leaderboard' });
  }
});

// GET /api/leaderboard/rank/:playerId - Get player's rank
router.get('/rank/:playerId', (req, res) => {
  try {
    const { playerId } = req.params;
    
    const sorted = Array.from(leaderboardData.values())
      .sort((a, b) => b.totalQuack - a.totalQuack);
    
    const position = sorted.findIndex(e => e.playerId === playerId) + 1;
    const player = leaderboardData.get(playerId);
    
    if (!player) {
      return res.json({
        position: 0,
        rank: 'Bronze Duckling',
        totalPlayers: leaderboardData.size,
        message: 'Player not found in leaderboard'
      });
    }
    
    // Get nearby players
    const startIdx = Math.max(0, position - 3);
    const nearby = sorted.slice(startIdx, startIdx + 5).map((entry, idx) => ({
      position: startIdx + idx + 1,
      ...entry
    }));
    
    res.json({
      position,
      rank: player.rank,
      totalQuack: player.totalQuack,
      totalTaps: player.totalTaps,
      totalPlayers: leaderboardData.size,
      nearbyPlayers: nearby
    });
  } catch (error) {
    console.error('Player rank error:', error);
    res.status(500).json({ error: 'Failed to get player rank' });
  }
});

// GET /api/leaderboard/top/:category - Get top players by category
router.get('/top/:category', (req, res) => {
  try {
    const { category } = req.params;
    const { limit = 10 } = req.query;
    
    let sorted: LeaderboardEntry[];
    
    switch (category) {
      case 'taps':
        sorted = Array.from(leaderboardData.values())
          .sort((a, b) => b.totalTaps - a.totalTaps);
        break;
      case 'quack':
      default:
        sorted = Array.from(leaderboardData.values())
          .sort((a, b) => b.totalQuack - a.totalQuack);
    }
    
    const top = sorted.slice(0, Number(limit)).map((entry, index) => ({
      position: index + 1,
      ...entry
    }));
    
    res.json({
      category,
      leaderboard: top,
      totalPlayers: leaderboardData.size
    });
  } catch (error) {
    console.error('Top players error:', error);
    res.status(500).json({ error: 'Failed to get top players' });
  }
});

// GET /api/leaderboard/stats - Get overall game stats
router.get('/stats', (req, res) => {
  try {
    const players = Array.from(leaderboardData.values());
    
    const totalQuack = players.reduce((sum, p) => sum + p.totalQuack, 0);
    const totalTaps = players.reduce((sum, p) => sum + p.totalTaps, 0);
    
    // Count ranks
    const rankCounts: Record<string, number> = {};
    for (const player of players) {
      rankCounts[player.rank] = (rankCounts[player.rank] || 0) + 1;
    }
    
    // Count ducks
    const duckCounts: Record<string, number> = {};
    for (const player of players) {
      duckCounts[player.duck] = (duckCounts[player.duck] || 0) + 1;
    }
    
    res.json({
      totalPlayers: players.length,
      totalQuackMined: totalQuack,
      totalTaps,
      averageQuack: players.length ? Math.floor(totalQuack / players.length) : 0,
      rankDistribution: rankCounts,
      popularDucks: Object.entries(duckCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([duck, count]) => ({ duck, count })),
      updatedAt: Date.now()
    });
  } catch (error) {
    console.error('Game stats error:', error);
    res.status(500).json({ error: 'Failed to get game stats' });
  }
});

export default router;
