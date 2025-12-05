// Duck Duck Jeep - Garage Screen (Jeep Upgrades)

import { motion } from 'framer-motion';
import { Shield, CircleDot, Gauge, ArrowUp } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { getJeepUpgradeCost, getAccessoryCost, calculateTapMultiplier } from '../data/jeeps';

export function GarageScreen() {
  const { jeep } = useGameStore();

  const tapMultiplier = calculateTapMultiplier(jeep);

  return (
    <div className="flex-1 overflow-y-auto pb-24 pt-20 px-4">
      <h2 className="text-2xl font-bold text-white mb-2">Your Garage</h2>
      <p className="text-gray-400 mb-6">Upgrade your Jeep to earn more $QUACK!</p>

      {/* Current Jeep Display */}
      <div 
        className="bg-gradient-to-br from-gray-800 to-gray-700 rounded-2xl p-6 mb-6 text-center"
      >
        <div className="text-7xl mb-4">🚙</div>
        <h3 className="text-white font-bold text-xl">{jeep.name}</h3>
        <div className="mt-2 inline-block bg-yellow-400/20 px-4 py-2 rounded-full">
          <span className="text-yellow-400 font-bold">
            x{tapMultiplier.toFixed(2)} Tap Multiplier
          </span>
        </div>

        {/* Accessories display */}
        <div className="flex justify-center gap-4 mt-4">
          {jeep.liftKit && (
            <span className="text-2xl" title="Lift Kit">⬆️</span>
          )}
          {jeep.winch && (
            <span className="text-2xl" title="Winch">🪝</span>
          )}
          {jeep.lightBar && (
            <span className="text-2xl" title="Light Bar">💡</span>
          )}
        </div>
      </div>

      {/* Upgrade Stats */}
      <div className="space-y-4 mb-6">
        <UpgradeCard
          icon={<Gauge className="w-6 h-6" />}
          label="Engine"
          level={jeep.engineLevel}
          description="+10% tap earnings per level"
          stat="engineLevel"
        />
        <UpgradeCard
          icon={<ArrowUp className="w-6 h-6" />}
          label="Suspension"
          level={jeep.suspensionLevel}
          description="+5% terrain bonus per level"
          stat="suspensionLevel"
        />
        <UpgradeCard
          icon={<CircleDot className="w-6 h-6" />}
          label="Tires"
          level={jeep.tiresLevel}
          description="-5% energy cost per level"
          stat="tiresLevel"
        />
        <UpgradeCard
          icon={<Shield className="w-6 h-6" />}
          label="Armor"
          level={jeep.armorLevel}
          description="+10% PvP defense per level"
          stat="armorLevel"
        />
      </div>

      {/* Accessories */}
      <h3 className="text-white font-bold text-lg mb-3">Accessories</h3>
      <div className="grid grid-cols-3 gap-3">
        <AccessoryCard
          icon="⬆️"
          label="Lift Kit"
          owned={jeep.liftKit}
          cost={getAccessoryCost('liftKit')}
          description="+15% tap bonus"
          accessory="liftKit"
        />
        <AccessoryCard
          icon="🪝"
          label="Winch"
          owned={jeep.winch}
          cost={getAccessoryCost('winch')}
          description="+10% tap bonus"
          accessory="winch"
        />
        <AccessoryCard
          icon="💡"
          label="Light Bar"
          owned={jeep.lightBar}
          cost={getAccessoryCost('lightBar')}
          description="+10% tap bonus"
          accessory="lightBar"
        />
      </div>
    </div>
  );
}

interface UpgradeCardProps {
  icon: React.ReactNode;
  label: string;
  level: number;
  description: string;
  stat: 'engineLevel' | 'suspensionLevel' | 'tiresLevel' | 'armorLevel';
}

function UpgradeCard({ icon, label, level, description, stat }: UpgradeCardProps) {
  const { player, upgradeJeep } = useGameStore();
  const cost = getJeepUpgradeCost(level);
  const canAfford = player && player.quackBalance >= cost;
  const isMaxed = level >= 10;

  const handleUpgrade = () => {
    if (canAfford && !isMaxed) {
      upgradeJeep(stat);
    }
  };

  return (
    <motion.div
      className="bg-gray-800 rounded-xl p-4 flex items-center gap-4"
      whileHover={{ scale: 1.01 }}
    >
      <div className="bg-gray-700 p-3 rounded-xl text-yellow-400">
        {icon}
      </div>
      <div className="flex-1">
        <div className="flex justify-between items-center">
          <span className="text-white font-medium">{label}</span>
          <span className="text-yellow-400 font-bold">Lv.{level}/10</span>
        </div>
        <p className="text-gray-400 text-sm">{description}</p>
        {/* Level progress bar */}
        <div className="mt-2 h-2 bg-gray-700 rounded-full overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full"
            style={{ width: `${level * 10}%` }}
          />
        </div>
      </div>
      <motion.button
        onClick={handleUpgrade}
        disabled={!canAfford || isMaxed}
        className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap ${
          isMaxed
            ? 'bg-gray-600 text-gray-400'
            : canAfford
            ? 'bg-yellow-400 text-gray-900 hover:bg-yellow-300'
            : 'bg-gray-600 text-gray-400'
        }`}
        whileTap={{ scale: 0.95 }}
      >
        {isMaxed ? 'MAX' : `${cost.toLocaleString()}`}
      </motion.button>
    </motion.div>
  );
}

interface AccessoryCardProps {
  icon: string;
  label: string;
  owned: boolean;
  cost: number;
  description: string;
  accessory: 'liftKit' | 'winch' | 'lightBar';
}

function AccessoryCard({ icon, label, owned, cost, description, accessory }: AccessoryCardProps) {
  const { player, buyJeepAccessory } = useGameStore();
  const canAfford = player && player.quackBalance >= cost;

  const handleBuy = () => {
    if (canAfford && !owned) {
      buyJeepAccessory(accessory);
    }
  };

  return (
    <motion.div
      onClick={handleBuy}
      className={`bg-gray-800 rounded-xl p-4 text-center cursor-pointer ${
        owned ? 'ring-2 ring-green-400' : ''
      }`}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
    >
      <div className="text-4xl mb-2">{icon}</div>
      <p className="text-white font-medium text-sm">{label}</p>
      <p className="text-gray-400 text-xs mb-2">{description}</p>
      {owned ? (
        <span className="text-green-400 text-sm font-medium">Owned ✓</span>
      ) : (
        <span className={`text-sm font-medium ${canAfford ? 'text-yellow-400' : 'text-gray-500'}`}>
          {cost.toLocaleString()} $QUACK
        </span>
      )}
    </motion.div>
  );
}

export default GarageScreen;
