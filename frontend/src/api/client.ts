// Duck Duck Jeep - API Client

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

interface ApiResponse<T> {
  data?: T;
  error?: string;
}

async function apiCall<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  try {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      return { error: data.error || 'Request failed' };
    }

    return { data };
  } catch (error) {
    console.error('API call error:', error);
    return { error: 'Network error' };
  }
}

// Player API
export const playerApi = {
  auth: async (telegramId: string, username?: string, referralCode?: string) => {
    return apiCall<{ player: any }>('/players/auth', {
      method: 'POST',
      body: JSON.stringify({ telegramId, username, referralCode }),
    });
  },

  get: async (playerId: string) => {
    return apiCall<{ player: any }>(`/players/${playerId}`);
  },

  update: async (playerId: string, updates: any) => {
    return apiCall<{ player: any }>(`/players/${playerId}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  },
};

// Game API
export const gameApi = {
  tap: async (playerId: string, tapCount: number = 1) => {
    return apiCall<{
      success: boolean;
      earned: number;
      totalQuack: number;
      energy: number;
    }>('/game/tap', {
      method: 'POST',
      body: JSON.stringify({ playerId, tapCount }),
    });
  },

  getEnergy: async (playerId: string) => {
    return apiCall<{
      energy: number;
      maxEnergy: number;
      lastRegenTime: number;
    }>(`/game/energy/${playerId}`);
  },

  upgrade: async (playerId: string, upgradeType: string, upgradeId: string) => {
    return apiCall<{
      success: boolean;
      cost: number;
      remainingQuack: number;
    }>('/game/upgrade', {
      method: 'POST',
      body: JSON.stringify({ playerId, upgradeType, upgradeId }),
    });
  },

  getStats: async (playerId: string) => {
    return apiCall<{
      totalTaps: number;
      quackEarned: number;
      energy: number;
      maxEnergy: number;
      tapMultiplier: number;
      rank: string;
    }>(`/game/stats/${playerId}`);
  },

  claimPassive: async (playerId: string) => {
    return apiCall<{
      success: boolean;
      claimed: number;
      totalQuack: number;
    }>('/game/claim-passive', {
      method: 'POST',
      body: JSON.stringify({ playerId }),
    });
  },
};

// Referral API
export const referralApi = {
  create: async (playerId: string) => {
    return apiCall<{
      referralCode: string;
      referralLink: string;
      referrals: number;
    }>('/referrals/create', {
      method: 'POST',
      body: JSON.stringify({ playerId }),
    });
  },

  apply: async (playerId: string, referralCode: string) => {
    return apiCall<{
      success: boolean;
      referrerBonus: number;
      refereeBonus: number;
    }>('/referrals/apply', {
      method: 'POST',
      body: JSON.stringify({ playerId, referralCode }),
    });
  },

  get: async (playerId: string) => {
    return apiCall<{
      referralCode: string;
      referralLink: string;
      referralCount: number;
      earnings: number;
    }>(`/referrals/${playerId}`);
  },

  claimBonus: async (playerId: string) => {
    return apiCall<{
      success: boolean;
      claimed: number;
    }>('/referrals/claim-bonus', {
      method: 'POST',
      body: JSON.stringify({ playerId }),
    });
  },
};

// Leaderboard API
export const leaderboardApi = {
  global: async (limit = 100, offset = 0) => {
    return apiCall<{
      leaderboard: any[];
      totalPlayers: number;
    }>(`/leaderboard/global?limit=${limit}&offset=${offset}`);
  },

  playerRank: async (playerId: string) => {
    return apiCall<{
      position: number;
      rank: string;
      totalPlayers: number;
      nearbyPlayers: any[];
    }>(`/leaderboard/rank/${playerId}`);
  },

  update: async (playerId: string, data: { username?: string; totalQuack?: number; totalTaps?: number; duck?: string }) => {
    return apiCall<{ success: boolean }>('/leaderboard/update', {
      method: 'POST',
      body: JSON.stringify({ playerId, ...data }),
    });
  },

  stats: async () => {
    return apiCall<{
      totalPlayers: number;
      totalQuackMined: number;
      totalTaps: number;
    }>('/leaderboard/stats');
  },
};

// Tasks API
export const tasksApi = {
  getAll: async (telegramId: string) => {
    return apiCall<{
      success: boolean;
      tasks: {
        daily: any[];
        social: any[];
        referral: any[];
        achievement: any[];
      };
      nextDailyReset: number;
    }>(`/tasks/${telegramId}`);
  },

  claim: async (taskId: string, telegramId: string) => {
    return apiCall<{
      success: boolean;
      reward: number;
      rewardType: string;
      message: string;
    }>(`/tasks/${taskId}/claim`, {
      method: 'POST',
      body: JSON.stringify({ telegramId }),
    });
  },

  updateProgress: async (taskId: string, telegramId: string, amount: number = 1) => {
    return apiCall<{
      success: boolean;
      progress: number;
      target: number;
      completed: boolean;
      canClaim: boolean;
    }>(`/tasks/${taskId}/progress`, {
      method: 'POST',
      body: JSON.stringify({ telegramId, amount }),
    });
  },
};

// Squads API
export const squadsApi = {
  list: async (limit = 20, offset = 0) => {
    return apiCall<{
      success: boolean;
      squads: any[];
      total: number;
    }>(`/squads?limit=${limit}&offset=${offset}`);
  },

  get: async (squadId: string) => {
    return apiCall<{
      success: boolean;
      squad: any;
      members: any[];
    }>(`/squads/${squadId}`);
  },

  getUserSquad: async (telegramId: string) => {
    return apiCall<{
      success: boolean;
      squad: any | null;
    }>(`/squads/user/${telegramId}`);
  },

  create: async (data: { telegramId: string; name: string; tag: string; description?: string; logo?: string; isPublic?: boolean }) => {
    return apiCall<{
      success: boolean;
      squad: any;
    }>('/squads', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  join: async (squadId: string, telegramId: string, inviteCode?: string) => {
    return apiCall<{
      success: boolean;
      message: string;
    }>(`/squads/${squadId}/join`, {
      method: 'POST',
      body: JSON.stringify({ telegramId, inviteCode }),
    });
  },

  leave: async (squadId: string, telegramId: string) => {
    return apiCall<{
      success: boolean;
      message: string;
    }>(`/squads/${squadId}/leave`, {
      method: 'POST',
      body: JSON.stringify({ telegramId }),
    });
  },

  leaderboard: async () => {
    return apiCall<{
      success: boolean;
      leaderboard: any[];
    }>('/squads/leaderboard/global');
  },
};

// Unlocks/Purchases API
export const unlocksApi = {
  unlockDuck: async (telegramId: string, duckId: string) => {
    return apiCall<{
      success: boolean;
      cost: number;
      newBalance: number;
    }>('/game/unlock', {
      method: 'POST',
      body: JSON.stringify({ telegramId, type: 'duck', itemId: duckId }),
    });
  },

  unlockTrack: async (telegramId: string, trackId: string) => {
    return apiCall<{
      success: boolean;
      cost: number;
      newBalance: number;
    }>('/game/unlock', {
      method: 'POST',
      body: JSON.stringify({ telegramId, type: 'track', itemId: trackId }),
    });
  },

  upgradeJeep: async (telegramId: string, stat: string) => {
    return apiCall<{
      success: boolean;
      cost: number;
      newBalance: number;
      newLevel: number;
    }>('/game/upgrade', {
      method: 'POST',
      body: JSON.stringify({ telegramId, upgradeType: 'jeep', stat }),
    });
  },

  buyAccessory: async (telegramId: string, accessory: string) => {
    return apiCall<{
      success: boolean;
      cost: number;
      newBalance: number;
    }>('/game/upgrade', {
      method: 'POST',
      body: JSON.stringify({ telegramId, upgradeType: 'accessory', accessory }),
    });
  },

  upgradeDuck: async (telegramId: string, duckId: string, stat: string) => {
    return apiCall<{
      success: boolean;
      cost: number;
      newBalance: number;
      newLevel: number;
    }>('/game/upgrade', {
      method: 'POST',
      body: JSON.stringify({ telegramId, upgradeType: 'duck', duckId, stat }),
    });
  },
};

// Airdrop API
export const airdropApi = {
  getEligibility: async (telegramId: string) => {
    return apiCall<{
      success: boolean;
      eligibility: {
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
      };
      claims: any[];
    }>(`/airdrop/${telegramId}`);
  },

  claim: async (telegramId: string, phase: string) => {
    return apiCall<{
      success: boolean;
      amount: number;
      txHash?: string;
    }>(`/airdrop/${telegramId}/claim`, {
      method: 'POST',
      body: JSON.stringify({ phase }),
    });
  },
};

export default {
  player: playerApi,
  game: gameApi,
  referral: referralApi,
  leaderboard: leaderboardApi,
  tasks: tasksApi,
  squads: squadsApi,
  unlocks: unlocksApi,
  airdrop: airdropApi,
};
