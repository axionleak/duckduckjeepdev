// Duck Duck Jeep - Duck Selection Screen

import { motion } from 'framer-motion';
import { Lock, Check, Star } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { getDuckUnlockCost } from '../data/ducks';
import { TelegramDuck } from './TelegramDuck';

export function DuckScreen() {
  const { ducks, selectedDuck, player, selectDuck, unlockDuck } = useGameStore();

  const handleDuckClick = (duckId: string) => {
    const duck = ducks.find(d => d.id === duckId);
    if (!duck) return;

    if (duck.unlocked) {
      selectDuck(duckId);
    } else {
      // Try to unlock
      const success = unlockDuck(duckId);
      if (success) {
        selectDuck(duckId);
      }
    }
  };

  return (
    <div className="flex-1 overflow-y-auto pb-24 pt-20 px-4">
      <h2 className="text-2xl font-bold text-white mb-2">Choose Your Duck</h2>
      <p className="text-gray-400 mb-6">Each duck has unique personality and quips!</p>

      <div className="grid grid-cols-2 gap-4">
        {ducks.map((duck) => {
          const isSelected = selectedDuck?.id === duck.id;
          const unlockCost = getDuckUnlockCost(duck);
          const canAfford = player && player.quackBalance >= unlockCost;

          return (
            <motion.div
              key={duck.id}
              onClick={() => handleDuckClick(duck.id)}
              className={`relative rounded-2xl p-4 cursor-pointer transition-all ${
                isSelected
                  ? 'ring-2 ring-yellow-400 ring-offset-2 ring-offset-gray-900'
                  : ''
              } ${!duck.unlocked && !canAfford ? 'opacity-60' : ''}`}
              style={{ background: duck.bgColor }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              {/* Selected indicator */}
              {isSelected && (
                <div className="absolute top-2 right-2 bg-yellow-400 rounded-full p-1">
                  <Check className="w-4 h-4 text-gray-900" />
                </div>
              )}

              {/* Lock overlay for locked ducks */}
              {!duck.unlocked && (
                <div className="absolute inset-0 bg-black/50 rounded-2xl flex items-center justify-center">
                  <div className="text-center">
                    <Lock className="w-8 h-8 text-white mx-auto mb-2" />
                    <p className="text-white font-bold">{unlockCost.toLocaleString()}</p>
                    <p className="text-white/70 text-xs">$QUACK</p>
                  </div>
                </div>
              )}

              {/* Duck content */}
              <div className="text-center">
                <div className="mb-2 flex justify-center"><TelegramDuck size={60} /></div>
                <div className="text-2xl mb-2">{duck.emoji}</div>
                <h3 className="text-white font-bold">{duck.name}</h3>
                <p className="text-white/70 text-xs">{duck.region}</p>
                <p className="text-white/80 text-sm mt-1">{duck.personality}</p>

                {/* Stats */}
                {duck.unlocked && (
                  <div className="mt-3 flex justify-center gap-1">
                    {[...Array(duck.attitudeLevel)].map((_, i) => (
                      <Star key={i} className="w-3 h-3 text-yellow-400 fill-yellow-400" />
                    ))}
                    {[...Array(10 - duck.attitudeLevel)].map((_, i) => (
                      <Star key={i} className="w-3 h-3 text-white/30" />
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Selected duck details */}
      {selectedDuck && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-6 bg-gray-800 rounded-2xl p-4"
        >
          <h3 className="text-white font-bold text-lg mb-2">
            {selectedDuck.emoji} {selectedDuck.name}
          </h3>
          <p className="text-gray-400 italic mb-4">"{selectedDuck.signatureQuip}"</p>

          <div className="grid grid-cols-2 gap-3">
            <StatUpgrade
              label="Attitude"
              level={selectedDuck.attitudeLevel}
              description="+1 base earn/tap"
            />
            <StatUpgrade
              label="Outfit"
              level={selectedDuck.outfitLevel}
              description="Style points"
            />
            <StatUpgrade
              label="Driving"
              level={selectedDuck.drivingSkill}
              description="Race speed"
            />
            <StatUpgrade
              label="Luck"
              level={selectedDuck.luck}
              description="+1% crit chance"
            />
          </div>
        </motion.div>
      )}
    </div>
  );
}

function StatUpgrade({ label, level, description }: { label: string; level: number; description: string }) {
  const { selectedDuck, upgradeDuck, player } = useGameStore();
  const cost = Math.floor(1000 * Math.pow(1.5, level - 1));
  const canAfford = player && player.quackBalance >= cost;
  const isMaxed = level >= 10;

  const statKey = label.toLowerCase() === 'attitude' ? 'attitudeLevel' 
    : label.toLowerCase() === 'outfit' ? 'outfitLevel'
    : label.toLowerCase() === 'driving' ? 'drivingSkill'
    : 'luck';

  const handleUpgrade = () => {
    if (selectedDuck && canAfford && !isMaxed) {
      upgradeDuck(selectedDuck.id, statKey as 'attitudeLevel' | 'outfitLevel' | 'drivingSkill' | 'luck');
    }
  };

  return (
    <div className="bg-gray-700 rounded-xl p-3">
      <div className="flex justify-between items-center mb-1">
        <span className="text-white font-medium">{label}</span>
        <span className="text-yellow-400 font-bold">Lv.{level}</span>
      </div>
      <p className="text-gray-400 text-xs mb-2">{description}</p>
      <motion.button
        onClick={handleUpgrade}
        disabled={!canAfford || isMaxed}
        className={`w-full py-2 rounded-lg text-sm font-medium ${
          isMaxed
            ? 'bg-gray-600 text-gray-400'
            : canAfford
            ? 'bg-yellow-400 text-gray-900 hover:bg-yellow-300'
            : 'bg-gray-600 text-gray-400'
        }`}
        whileTap={{ scale: 0.95 }}
      >
        {isMaxed ? 'MAX' : `Upgrade ${cost.toLocaleString()} $QUACK`}
      </motion.button>
    </div>
  );
}

export default DuckScreen;
