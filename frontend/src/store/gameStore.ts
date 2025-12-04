// Duck Duck Jeep - Game Store (Zustand)

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Player, Duck, Jeep, Track, TapResult } from '../types/game';
import { DUCKS } from '../data/ducks';
import { TRACKS } from '../data/tracks';
import { DEFAULT_JEEP, calculateTapMultiplier } from '../data/jeeps';

const MAX_ENERGY = 1000;
const ENERGY_REGEN_RATE = 1; // per second
const BASE_TAP_EARN = 1;
const ENERGY_PER_TAP = 1;
const PASSIVE_INCOME_INTERVAL = 3600000; // 1 hour in ms
const CRITICAL_TAP_CHANCE = 0.05; // 5% chance
const CRITICAL_TAP_MULTIPLIER = 5;

interface GameStore {
  // State
  player: Player | null;
  ducks: Duck[];
  jeep: Jeep;
  tracks: Track[];
  selectedDuck: Duck | null;
  selectedTrack: Track | null;
  isInitialized: boolean;
  isTapping: boolean;
  lastTapResult: TapResult | null;
  showQuip: boolean;
  currentQuip: string;
  comboCount: number;
  lastTapTime: number;
  
  // Actions
  initializeGame: (telegramId: number, username: string) => void;
  tap: () => TapResult | null;
  collectPassiveIncome: () => number;
  selectDuck: (duckId: string) => void;
  selectTrack: (trackId: string) => void;
  unlockDuck: (duckId: string) => boolean;
  unlockTrack: (trackId: string) => boolean;
  upgradeDuck: (duckId: string, stat: 'attitudeLevel' | 'outfitLevel' | 'drivingSkill' | 'luck') => boolean;
  upgradeJeep: (stat: 'engineLevel' | 'suspensionLevel' | 'tiresLevel' | 'armorLevel') => boolean;
  buyJeepAccessory: (accessory: 'liftKit' | 'winch' | 'lightBar') => boolean;
  regenerateEnergy: () => void;
  addQuack: (amount: number) => void;
  spendQuack: (amount: number) => boolean;
  setReferralCode: (code: string) => void;
  dismissQuip: () => void;
}

const generateReferralCode = (): string => {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
};

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      // Initial State
      player: null,
      ducks: DUCKS,
      jeep: DEFAULT_JEEP,
      tracks: TRACKS,
      selectedDuck: DUCKS[0],
      selectedTrack: TRACKS[0],
      isInitialized: false,
      isTapping: false,
      lastTapResult: null,
      showQuip: false,
      currentQuip: '',
      comboCount: 0,
      lastTapTime: 0,

      // Initialize game for new or returning player
      initializeGame: (telegramId: number, username: string) => {
        const existingPlayer = get().player;
        
        if (existingPlayer && existingPlayer.telegramId === telegramId) {
          // Returning player - regenerate energy
          get().regenerateEnergy();
          set({ isInitialized: true });
          return;
        }

        // New player
        const newPlayer: Player = {
          id: `player_${telegramId}`,
          telegramId,
          username,
          quackBalance: 100, // Starting bonus
          totalEarned: 100,
          energy: MAX_ENERGY,
          maxEnergy: MAX_ENERGY,
          energyRegenRate: ENERGY_REGEN_RATE,
          lastEnergyUpdate: Date.now(),
          passiveIncomeRate: 0,
          lastPassiveCollection: Date.now(),
          selectedDuckId: 'snowbird',
          selectedJeepId: 'starter',
          selectedTrackId: 'moab',
          referralCode: generateReferralCode(),
          referredBy: null,
          referralCount: 0,
          referralEarnings: 0,
          createdAt: Date.now(),
          lastActive: Date.now(),
        };

        set({
          player: newPlayer,
          isInitialized: true,
          selectedDuck: DUCKS[0],
          selectedTrack: TRACKS[0],
        });
      },

      // Tap to earn
      tap: () => {
        const { player, selectedDuck, selectedTrack, jeep, comboCount, lastTapTime } = get();
        
        if (!player || player.energy < ENERGY_PER_TAP) {
          return null;
        }

        const now = Date.now();
        const timeSinceLastTap = now - lastTapTime;
        const newCombo = timeSinceLastTap < 500 ? comboCount + 1 : 1;
        
        // Calculate earnings
        const jeepMultiplier = calculateTapMultiplier(jeep);
        const trackMultiplier = selectedTrack?.bonusMultiplier || 1;
        const duckLuckBonus = selectedDuck ? 1 + (selectedDuck.luck - 1) * 0.02 : 1;
        const comboBonus = 1 + Math.min(newCombo, 10) * 0.05;
        
        // Check for critical tap
        const critChance = CRITICAL_TAP_CHANCE + (selectedDuck?.luck || 0) * 0.01;
        const isCritical = Math.random() < critChance;
        const critMultiplier = isCritical ? CRITICAL_TAP_MULTIPLIER : 1;
        
        let earned = Math.floor(
          BASE_TAP_EARN * 
          jeepMultiplier * 
          trackMultiplier * 
          duckLuckBonus * 
          comboBonus * 
          critMultiplier
        );

        // Duck attitude level increases base earning
        if (selectedDuck) {
          earned += selectedDuck.attitudeLevel - 1;
        }

        // Show quip occasionally (every 20 taps or on critical)
        let quip: string | null = null;
        let showQuip = false;
        if (selectedDuck && (isCritical || newCombo % 20 === 0)) {
          const quips = selectedDuck.quips;
          quip = quips[Math.floor(Math.random() * quips.length)];
          showQuip = true;
        }

        const newEnergy = player.energy - ENERGY_PER_TAP;
        const newBalance = player.quackBalance + earned;

        const result: TapResult = {
          earned,
          critical: isCritical,
          quip,
          newBalance,
          newEnergy,
        };

        set({
          player: {
            ...player,
            quackBalance: newBalance,
            totalEarned: player.totalEarned + earned,
            energy: newEnergy,
            lastActive: now,
          },
          lastTapResult: result,
          showQuip,
          currentQuip: quip || '',
          comboCount: newCombo,
          lastTapTime: now,
        });

        return result;
      },

      // Collect passive income from garage
      collectPassiveIncome: () => {
        const { player } = get();
        if (!player || player.passiveIncomeRate === 0) return 0;

        const now = Date.now();
        const timePassed = now - player.lastPassiveCollection;
        const hoursPassad = Math.min(timePassed / PASSIVE_INCOME_INTERVAL, 24); // Cap at 24 hours
        const earned = Math.floor(player.passiveIncomeRate * hoursPassad);

        if (earned > 0) {
          set({
            player: {
              ...player,
              quackBalance: player.quackBalance + earned,
              totalEarned: player.totalEarned + earned,
              lastPassiveCollection: now,
            },
          });
        }

        return earned;
      },

      // Select a duck
      selectDuck: (duckId: string) => {
        const { ducks, player } = get();
        const duck = ducks.find(d => d.id === duckId);
        
        if (duck && duck.unlocked && player) {
          set({
            selectedDuck: duck,
            player: { ...player, selectedDuckId: duckId },
          });
        }
      },

      // Select a track
      selectTrack: (trackId: string) => {
        const { tracks, player } = get();
        const track = tracks.find(t => t.id === trackId);
        
        if (track && track.unlocked && player) {
          set({
            selectedTrack: track,
            player: { ...player, selectedTrackId: trackId },
          });
        }
      },

      // Unlock a duck
      unlockDuck: (duckId: string) => {
        const { ducks, player } = get();
        const duckIndex = ducks.findIndex(d => d.id === duckId);
        
        if (duckIndex === -1 || !player) return false;
        
        const duck = ducks[duckIndex];
        if (duck.unlocked) return true;

        const costs: Record<string, number> = {
          melanin: 5000,
          curry: 5000,
          dragon: 10000,
          kpop: 10000,
          sakura: 15000,
          aloha: 15000,
          royal: 25000,
          fiesta: 25000,
        };

        const cost = costs[duckId] || 10000;
        
        if (player.quackBalance < cost) return false;

        const newDucks = [...ducks];
        newDucks[duckIndex] = { ...duck, unlocked: true };

        set({
          ducks: newDucks,
          player: { ...player, quackBalance: player.quackBalance - cost },
        });

        return true;
      },

      // Unlock a track
      unlockTrack: (trackId: string) => {
        const { tracks, player } = get();
        const trackIndex = tracks.findIndex(t => t.id === trackId);
        
        if (trackIndex === -1 || !player) return false;
        
        const track = tracks[trackIndex];
        if (track.unlocked) return true;

        const cost = track.difficulty * 5000;
        
        if (player.quackBalance < cost) return false;

        const newTracks = [...tracks];
        newTracks[trackIndex] = { ...track, unlocked: true };

        set({
          tracks: newTracks,
          player: { ...player, quackBalance: player.quackBalance - cost },
        });

        return true;
      },

      // Upgrade duck stat
      upgradeDuck: (duckId: string, stat: 'attitudeLevel' | 'outfitLevel' | 'drivingSkill' | 'luck') => {
        const { ducks, player } = get();
        const duckIndex = ducks.findIndex(d => d.id === duckId);
        
        if (duckIndex === -1 || !player) return false;
        
        const duck = ducks[duckIndex];
        const currentLevel = duck[stat];
        
        if (currentLevel >= 10) return false; // Max level
        
        const cost = Math.floor(1000 * Math.pow(1.5, currentLevel - 1));
        
        if (player.quackBalance < cost) return false;

        const newDucks = [...ducks];
        newDucks[duckIndex] = { ...duck, [stat]: currentLevel + 1 };

        // Update passive income if attitude was upgraded
        let newPassiveRate = player.passiveIncomeRate;
        if (stat === 'attitudeLevel') {
          newPassiveRate += 10;
        }

        set({
          ducks: newDucks,
          selectedDuck: newDucks[duckIndex],
          player: { 
            ...player, 
            quackBalance: player.quackBalance - cost,
            passiveIncomeRate: newPassiveRate,
          },
        });

        return true;
      },

      // Upgrade jeep stat
      upgradeJeep: (stat: 'engineLevel' | 'suspensionLevel' | 'tiresLevel' | 'armorLevel') => {
        const { jeep, player } = get();
        
        if (!player) return false;
        
        const currentLevel = jeep[stat];
        
        if (currentLevel >= 10) return false; // Max level
        
        const cost = Math.floor(500 * Math.pow(1.8, currentLevel - 1));
        
        if (player.quackBalance < cost) return false;

        set({
          jeep: { ...jeep, [stat]: currentLevel + 1 },
          player: { ...player, quackBalance: player.quackBalance - cost },
        });

        return true;
      },

      // Buy jeep accessory
      buyJeepAccessory: (accessory: 'liftKit' | 'winch' | 'lightBar') => {
        const { jeep, player } = get();
        
        if (!player || jeep[accessory]) return false;

        const costs = {
          liftKit: 3000,
          winch: 2500,
          lightBar: 2000,
        };

        const cost = costs[accessory];
        
        if (player.quackBalance < cost) return false;

        set({
          jeep: { ...jeep, [accessory]: true },
          player: { ...player, quackBalance: player.quackBalance - cost },
        });

        return true;
      },

      // Regenerate energy based on time passed
      regenerateEnergy: () => {
        const { player } = get();
        if (!player) return;

        const now = Date.now();
        const timePassed = (now - player.lastEnergyUpdate) / 1000; // seconds
        const energyGained = Math.floor(timePassed * player.energyRegenRate);
        const newEnergy = Math.min(player.energy + energyGained, player.maxEnergy);

        set({
          player: {
            ...player,
            energy: newEnergy,
            lastEnergyUpdate: now,
          },
        });
      },

      // Add quack (from referrals, bonuses, etc.)
      addQuack: (amount: number) => {
        const { player } = get();
        if (!player) return;

        set({
          player: {
            ...player,
            quackBalance: player.quackBalance + amount,
            totalEarned: player.totalEarned + amount,
          },
        });
      },

      // Spend quack
      spendQuack: (amount: number) => {
        const { player } = get();
        if (!player || player.quackBalance < amount) return false;

        set({
          player: {
            ...player,
            quackBalance: player.quackBalance - amount,
          },
        });

        return true;
      },

      // Set referral code (for new players)
      setReferralCode: (code: string) => {
        const { player } = get();
        if (!player || player.referredBy) return;

        set({
          player: {
            ...player,
            referredBy: code,
          },
        });

        // Bonus for using referral code
        get().addQuack(500);
      },

      // Dismiss quip popup
      dismissQuip: () => {
        set({ showQuip: false, currentQuip: '' });
      },
    }),
    {
      name: 'duck-duck-jeep-storage',
      partialize: (state) => ({
        player: state.player,
        ducks: state.ducks,
        jeep: state.jeep,
        tracks: state.tracks,
        selectedDuck: state.selectedDuck,
        selectedTrack: state.selectedTrack,
      }),
    }
  )
);
