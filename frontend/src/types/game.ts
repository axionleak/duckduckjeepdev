// Duck Duck Jeep - Game Types

export interface Duck {
  id: string;
  name: string;
  region: string;
  emoji: string;
  personality: string;
  signatureQuip: string;
  quips: string[];
  color: string;
  bgColor: string;
  unlocked: boolean;
  attitudeLevel: number;
  outfitLevel: number;
  drivingSkill: number;
  luck: number;
}

export interface Jeep {
  id: string;
  name: string;
  color: string;
  engineLevel: number;
  suspensionLevel: number;
  tiresLevel: number;
  armorLevel: number;
  liftKit: boolean;
  winch: boolean;
  lightBar: boolean;
  wrap: string | null;
  // Visual effect upgrades
  tireSqueal: boolean;      // Tire squeal at 5+ combo
  afterburner: boolean;     // F-16 style flame at 10+ combo
}

export interface Track {
  id: string;
  name: string;
  country: string;
  flag: string;
  terrain: 'desert' | 'mountain' | 'jungle' | 'snow' | 'beach' | 'safari';
  difficulty: number;
  bonusMultiplier: number;
  unlocked: boolean;
  bestTime: number | null;
}

export interface Player {
  id: string;
  telegramId: number;
  username: string;
  quackBalance: number;
  totalEarned: number;
  energy: number;
  maxEnergy: number;
  energyRegenRate: number;
  lastEnergyUpdate: number;
  passiveIncomeRate: number;
  lastPassiveCollection: number;
  selectedDuckId: string;
  selectedJeepId: string;
  selectedTrackId: string;
  referralCode: string;
  referredBy: string | null;
  referralCount: number;
  referralEarnings: number;
  createdAt: number;
  lastActive: number;
}

export interface Upgrade {
  id: string;
  category: 'duck' | 'jeep' | 'garage';
  name: string;
  description: string;
  cost: number;
  effect: string;
  effectValue: number;
  maxLevel: number;
  currentLevel: number;
}

export interface DailyMission {
  id: string;
  title: string;
  description: string;
  target: number;
  progress: number;
  reward: number;
  completed: boolean;
  claimed: boolean;
}

export interface LeaderboardEntry {
  rank: number;
  playerId: string;
  username: string;
  duckId: string;
  score: number;
}

export interface GameState {
  player: Player | null;
  ducks: Duck[];
  jeeps: Jeep[];
  tracks: Track[];
  upgrades: Upgrade[];
  dailyMissions: DailyMission[];
  leaderboard: LeaderboardEntry[];
  isLoading: boolean;
  error: string | null;
}

export interface TapResult {
  earned: number;
  critical: boolean;
  quip: string | null;
  newBalance: number;
  newEnergy: number;
}
