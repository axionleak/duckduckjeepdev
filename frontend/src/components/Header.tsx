// Duck Duck Jeep - Header Component

import { Zap, Coins } from 'lucide-react';
import { BUILD_NUMBER } from '../version';
import { useGameStore } from '../store/gameStore';
import { motion } from 'framer-motion';

export function Header() {
  const { player } = useGameStore();

  if (!player) return null;

  const energyPercent = (player.energy / player.maxEnergy) * 100;

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-gradient-to-b from-gray-900 to-transparent p-4">
      {/* Build indicator */}
      <div className="absolute top-1 right-2 text-[10px] text-gray-600">b{BUILD_NUMBER}</div>
      {/* Conservation badge */}
      <div className="absolute top-1 left-2 text-[10px] text-green-400">🦆 Saving Ducks</div>
      <div className="flex justify-between items-center max-w-md mx-auto">
        {/* Energy Bar */}
        <div className="flex items-center gap-2 bg-gray-800/80 rounded-full px-3 py-2 backdrop-blur-sm">
          <Zap className="w-5 h-5 text-yellow-400" />
          <div className="w-24 h-3 bg-gray-700 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${energyPercent}%` }}
              transition={{ type: 'spring', stiffness: 100 }}
            />
          </div>
          <span className="text-xs text-white font-medium">
            {player.energy}/{player.maxEnergy}
          </span>
        </div>

        {/* Quack Balance */}
        <motion.div
          className="flex items-center gap-2 bg-gray-800/80 rounded-full px-4 py-2 backdrop-blur-sm"
          whileHover={{ scale: 1.05 }}
        >
          <Coins className="w-5 h-5 text-yellow-400" />
          <span className="text-white font-bold">
            {player.quackBalance.toLocaleString()}
          </span>
          <span className="text-xs text-yellow-400">$QUACK</span>
        </motion.div>
      </div>
    </header>
  );
}
