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
      ownedSquad: any | null;
      joinedSquad: any | null;
      hasCreatedSquad: boolean;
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

  delete: async (squadId: string, telegramId: string) => {
    return apiCall<{
      success: boolean;
      message: string;
    }>(`/squads/${squadId}`, {
      method: 'DELETE',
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

// Daily Streak API
export const dailyStreakApi = {
  get: async (telegramId: string) => {
    return apiCall<{
      success: boolean;
      streak: number;
      lastClaim: string | null;
      canClaim: boolean;
      highestStreak: number;
      todayReward: number;
      nextMilestone: number;
    }>(`/daily-streak/${telegramId}`);
  },

  claim: async (telegramId: string) => {
    return apiCall<{
      success: boolean;
      reward: number;
      newStreak: number;
      bonus?: any;
      nextReward: number;
    }>(`/daily-streak/${telegramId}/claim`, {
      method: 'POST',
    });
  },
};

// Racing API
export const racingApi = {
  create: async (telegramId: string, trackId: string, entryFee: number = 0) => {
    return apiCall<{
      success: boolean;
      raceId: string;
      track: any;
      startsAt: number;
    }>('/racing/create', {
      method: 'POST',
      body: JSON.stringify({ telegramId, trackId, entryFee }),
    });
  },

  join: async (telegramId: string, raceId: string) => {
    return apiCall<{
      success: boolean;
      raceId: string;
      players: number;
      startsAt: number;
    }>('/racing/join', {
      method: 'POST',
      body: JSON.stringify({ telegramId, raceId }),
    });
  },

  tap: async (telegramId: string, raceId: string, taps: number = 1) => {
    return apiCall<{
      success: boolean;
      taps: number;
      position: number;
      timeRemaining: number;
    }>('/racing/tap', {
      method: 'POST',
      body: JSON.stringify({ telegramId, raceId, taps }),
    });
  },

  status: async (raceId: string) => {
    return apiCall<{
      success: boolean;
      race: any;
      players: any[];
      isActive: boolean;
      timeRemaining: number;
    }>(`/racing/${raceId}/status`);
  },
};

// Boosts API
export const boostsApi = {
  getAll: async () => {
    return apiCall<{
      success: boolean;
      boosts: any[];
    }>('/boosts');
  },

  getActive: async (telegramId: string) => {
    return apiCall<{
      success: boolean;
      activeBoosts: any[];
      hasMultiplier: boolean;
      hasAutoTap: boolean;
    }>(`/boosts/${telegramId}/active`);
  },

  activate: async (telegramId: string, boostId: string) => {
    return apiCall<{
      success: boolean;
      boost: string;
      cost: number;
      newBalance: number;
      expiresAt: number | null;
      multiplier: number;
    }>(`/boosts/${telegramId}/activate`, {
      method: 'POST',
      body: JSON.stringify({ boostId }),
    });
  },

  activateWithStars: async (telegramId: string, boostId: string, paymentId: string) => {
    return apiCall<{
      success: boolean;
      boost: string;
      starsSpent: number;
      expiresAt: number | null;
    }>(`/boosts/${telegramId}/activate-stars`, {
      method: 'POST',
      body: JSON.stringify({ boostId, paymentId }),
    });
  },
};

// Notifications API
export const notificationsApi = {
  getSettings: async (telegramId: string) => {
    return apiCall<{
      success: boolean;
      settings: Record<string, boolean>;
    }>(`/notifications/${telegramId}/settings`);
  },

  updateSettings: async (telegramId: string, settings: Record<string, boolean>) => {
    return apiCall<{
      success: boolean;
      settings: Record<string, boolean>;
    }>(`/notifications/${telegramId}/settings`, {
      method: 'POST',
      body: JSON.stringify({ settings }),
    });
  },
};

// Transactions API
export const transactionsApi = {
  getHistory: async (telegramId: string, limit = 50, offset = 0) => {
    return apiCall<{
      success: boolean;
      transactions: any[];
      total: number;
    }>(`/transactions/${telegramId}?limit=${limit}&offset=${offset}`);
  },
};

export const payoutsApi = {
  getPool: async () => {
    return apiCall<{
      success: boolean;
      pool: {
        balance_stars: number;
        total_contributed: number;
        total_distributed: number;
        last_payout_at: number | null;
        next_payout_at: string;
        payout_schedule: string;
      };
    }>('/payouts/pool');
  },

  getEligibility: async (telegramId: string) => {
    return apiCall<{
      success: boolean;
      eligibility: {
        isEligible: boolean;
        canReceivePayout: boolean;
        walletAddress: string | null;
        totalPayoutsReceived: number;
        criteria: {
          accountAge: { required: number; current: number; met: boolean; label: string };
          totalTaps: { required: number; current: number; met: boolean; label: string };
          tasksCompleted: { required: number; current: number; met: boolean; label: string };
          recentActivity: { required: string; current: string; met: boolean; label: string };
          walletConnected: { required: boolean; current: boolean; met: boolean; label: string };
        };
      };
    }>(`/payouts/eligibility/${telegramId}`);
  },

  getHistory: async (telegramId: string) => {
    return apiCall<{
      success: boolean;
      payouts: any[];
      totalReceived: number;
    }>(`/payouts/history/${telegramId}`);
  },

  setWallet: async (telegramId: string, walletAddress: string) => {
    return apiCall<{ success: boolean; message: string }>('/payouts/wallet', {
      method: 'POST',
      body: JSON.stringify({ telegramId, walletAddress }),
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
  dailyStreak: dailyStreakApi,
  racing: racingApi,
  boosts: boostsApi,
  notifications: notificationsApi,
  transactions: transactionsApi,
  payouts: payoutsApi,
};
