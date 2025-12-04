// Duck Duck Jeep - Track Data

import type { Track } from '../types/game';

export const TRACKS: Track[] = [
  {
    id: 'moab',
    name: 'Moab Desert',
    country: 'USA',
    flag: '🇺🇸',
    terrain: 'desert',
    difficulty: 1,
    bonusMultiplier: 1.0,
    unlocked: true,
    bestTime: null,
  },
  {
    id: 'fuji',
    name: 'Mt. Fuji Trail',
    country: 'Japan',
    flag: '🇯🇵',
    terrain: 'mountain',
    difficulty: 2,
    bonusMultiplier: 1.2,
    unlocked: false,
    bestTime: null,
  },
  {
    id: 'highlands',
    name: 'Scottish Highlands',
    country: 'Great Britain',
    flag: '🇬🇧',
    terrain: 'mountain',
    difficulty: 2,
    bonusMultiplier: 1.2,
    unlocked: false,
    bestTime: null,
  },
  {
    id: 'baja',
    name: 'Baja Peninsula',
    country: 'Mexico',
    flag: '🇲🇽',
    terrain: 'desert',
    difficulty: 3,
    bonusMultiplier: 1.4,
    unlocked: false,
    bestTime: null,
  },
  {
    id: 'outback',
    name: 'Australian Outback',
    country: 'Australia',
    flag: '🇦🇺',
    terrain: 'desert',
    difficulty: 3,
    bonusMultiplier: 1.4,
    unlocked: false,
    bestTime: null,
  },
  {
    id: 'amazon',
    name: 'Amazon Jungle',
    country: 'Brazil',
    flag: '🇧🇷',
    terrain: 'jungle',
    difficulty: 4,
    bonusMultiplier: 1.6,
    unlocked: false,
    bestTime: null,
  },
  {
    id: 'kruger',
    name: 'Kruger Safari',
    country: 'South Africa',
    flag: '🇿🇦',
    terrain: 'safari',
    difficulty: 4,
    bonusMultiplier: 1.6,
    unlocked: false,
    bestTime: null,
  },
  {
    id: 'iceland',
    name: 'Iceland Glaciers',
    country: 'Iceland',
    flag: '🇮🇸',
    terrain: 'snow',
    difficulty: 5,
    bonusMultiplier: 1.8,
    unlocked: false,
    bestTime: null,
  },
  {
    id: 'dubai',
    name: 'Dubai Dunes',
    country: 'UAE',
    flag: '🇦🇪',
    terrain: 'desert',
    difficulty: 5,
    bonusMultiplier: 1.8,
    unlocked: false,
    bestTime: null,
  },
  {
    id: 'jeju',
    name: 'Jeju Island',
    country: 'South Korea',
    flag: '🇰🇷',
    terrain: 'beach',
    difficulty: 3,
    bonusMultiplier: 1.5,
    unlocked: false,
    bestTime: null,
  },
];

export const getTrackById = (id: string): Track | undefined => {
  return TRACKS.find(track => track.id === id);
};

export const getUnlockedTracks = (): Track[] => {
  return TRACKS.filter(track => track.unlocked);
};

export const getTrackUnlockCost = (track: Track): number => {
  return track.difficulty * 5000;
};

export const getTerrainEmoji = (terrain: Track['terrain']): string => {
  const emojis: Record<Track['terrain'], string> = {
    desert: '🏜️',
    mountain: '⛰️',
    jungle: '🌴',
    snow: '❄️',
    beach: '🏖️',
    safari: '🦁',
  };
  return emojis[terrain];
};
