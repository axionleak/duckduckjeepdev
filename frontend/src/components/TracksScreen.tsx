// Duck Duck Jeep - Tracks Screen

import { motion } from 'framer-motion';
import { Lock, Check, Star, Trophy } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { getTerrainEmoji, getTrackUnlockCost } from '../data/tracks';

export function TracksScreen() {
  const { tracks, selectedTrack, player, selectTrack, unlockTrack } = useGameStore();

  const handleTrackClick = (trackId: string) => {
    const track = tracks.find(t => t.id === trackId);
    if (!track) return;

    if (track.unlocked) {
      selectTrack(trackId);
    } else {
      const success = unlockTrack(trackId);
      if (success) {
        selectTrack(trackId);
      }
    }
  };

  return (
    <div className="flex-1 overflow-y-auto pb-24 pt-20 px-4">
      <h2 className="text-2xl font-bold text-white mb-2">World Tracks</h2>
      <p className="text-gray-400 mb-6">Unlock tracks to earn bonus multipliers!</p>

      <div className="space-y-4">
        {tracks.map((track) => {
          const isSelected = selectedTrack?.id === track.id;
          const unlockCost = getTrackUnlockCost(track);
          const canAfford = player && player.quackBalance >= unlockCost;
          const terrainEmoji = getTerrainEmoji(track.terrain);

          return (
            <motion.div
              key={track.id}
              onClick={() => handleTrackClick(track.id)}
              className={`relative rounded-2xl p-4 cursor-pointer bg-gradient-to-r from-gray-800 to-gray-700 ${
                isSelected
                  ? 'ring-2 ring-yellow-400 ring-offset-2 ring-offset-gray-900'
                  : ''
              } ${!track.unlocked && !canAfford ? 'opacity-60' : ''}`}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
            >
              <div className="flex items-center gap-4">
                {/* Flag & Terrain */}
                <div className="flex flex-col items-center">
                  <span className="text-4xl">{track.flag}</span>
                  <span className="text-2xl">{terrainEmoji}</span>
                </div>

                {/* Track Info */}
                <div className="flex-1">
                  <h3 className="text-white font-bold text-lg">{track.name}</h3>
                  <p className="text-gray-400 text-sm">{track.country}</p>
                  
                  {/* Difficulty stars */}
                  <div className="flex items-center gap-1 mt-1">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${
                          i < track.difficulty
                            ? 'text-yellow-400 fill-yellow-400'
                            : 'text-gray-600'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Status/Multiplier */}
                <div className="text-right">
                  {track.unlocked ? (
                    <>
                      <div className="bg-green-500/20 px-3 py-1 rounded-full">
                        <span className="text-green-400 font-bold">
                          x{track.bonusMultiplier}
                        </span>
                      </div>
                      {track.bestTime && (
                        <div className="flex items-center gap-1 mt-2 text-yellow-400">
                          <Trophy className="w-4 h-4" />
                          <span className="text-sm">{track.bestTime}s</span>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="text-center">
                      <Lock className="w-6 h-6 text-gray-500 mx-auto mb-1" />
                      <p className="text-yellow-400 font-bold text-sm">
                        {unlockCost.toLocaleString()}
                      </p>
                      <p className="text-gray-500 text-xs">$QUACK</p>
                    </div>
                  )}
                </div>

                {/* Selected indicator */}
                {isSelected && (
                  <div className="absolute top-2 right-2 bg-yellow-400 rounded-full p-1">
                    <Check className="w-4 h-4 text-gray-900" />
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Track bonus explanation */}
      <div className="mt-6 bg-gray-800 rounded-xl p-4">
        <h4 className="text-white font-bold mb-2">🏁 Track Bonuses</h4>
        <ul className="text-gray-400 text-sm space-y-1">
          <li>• Higher difficulty = Higher bonus multiplier</li>
          <li>• Bonus applies to all tap earnings</li>
          <li>• Complete tracks in Racing mode to set times</li>
          <li>• Compete with friends in multiplayer races!</li>
        </ul>
      </div>
    </div>
  );
}

export default TracksScreen;
