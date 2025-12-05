// Duck Duck Jeep - Jeep Data

import type { Jeep } from '../types/game';

export const DEFAULT_JEEP: Jeep = {
  id: 'starter',
  name: 'Trail Runner',
  color: '#4CAF50',
  engineLevel: 1,
  suspensionLevel: 1,
  tiresLevel: 1,
  armorLevel: 1,
  liftKit: false,
  winch: false,
  lightBar: false,
  wrap: null,
  tireSqueal: false,
  afterburner: false,
};

export const JEEP_COLORS = [
  { id: 'green', name: 'Trail Green', hex: '#4CAF50' },
  { id: 'red', name: 'Firecracker Red', hex: '#F44336' },
  { id: 'blue', name: 'Ocean Blue', hex: '#2196F3' },
  { id: 'yellow', name: 'Sahara Yellow', hex: '#FFEB3B' },
  { id: 'orange', name: 'Sunset Orange', hex: '#FF9800' },
  { id: 'black', name: 'Midnight Black', hex: '#212121' },
  { id: 'white', name: 'Arctic White', hex: '#FAFAFA' },
  { id: 'purple', name: 'Galaxy Purple', hex: '#9C27B0' },
];

export const JEEP_WRAPS = [
  { id: 'camo', name: 'Military Camo', cost: 5000 },
  { id: 'flames', name: 'Hot Flames', cost: 7500 },
  { id: 'stars', name: 'Star Spangled', cost: 10000 },
  { id: 'tribal', name: 'Tribal Art', cost: 10000 },
  { id: 'carbon', name: 'Carbon Fiber', cost: 15000 },
  { id: 'gold', name: 'Gold Rush', cost: 25000 },
  { id: 'rainbow', name: 'Rainbow Pride', cost: 20000 },
  { id: 'duck', name: 'Duck Pattern', cost: 50000 },
];

export const getJeepUpgradeCost = (currentLevel: number): number => {
  return Math.floor(500 * Math.pow(1.8, currentLevel - 1));
};

export const getAccessoryCost = (accessory: 'liftKit' | 'winch' | 'lightBar' | 'tireSqueal' | 'afterburner'): number => {
  const costs = {
    liftKit: 3000,
    winch: 2500,
    lightBar: 2000,
    tireSqueal: 0,   // Purchased with Stars
    afterburner: 0,  // Purchased with Stars
  };
  return costs[accessory];
};

export const calculateTapMultiplier = (jeep: Jeep): number => {
  let multiplier = 1;
  
  // Engine adds base tap earning
  multiplier += (jeep.engineLevel - 1) * 0.1;
  
  // Suspension adds to multiplier
  multiplier += (jeep.suspensionLevel - 1) * 0.05;
  
  // Accessories add bonuses
  if (jeep.liftKit) multiplier += 0.15;
  if (jeep.winch) multiplier += 0.1;
  if (jeep.lightBar) multiplier += 0.1;
  
  return multiplier;
};

export const calculateEnergyEfficiency = (jeep: Jeep): number => {
  // Tires improve energy efficiency (less energy used per tap)
  return 1 - (jeep.tiresLevel - 1) * 0.05;
};
