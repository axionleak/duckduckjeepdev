// Duck Duck Jeep - Conservation Fund Component
// 10% of all proceeds buy land where ducks can live hunt-free forever! 🦆🌳

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Heart, TreePine, Users, DollarSign } from 'lucide-react';

interface ConservationFund {
  totalStars: number;
  totalUsd: number;
  contributors: number;
  mission: string;
  lastUpdated: number | null;
}

export function ConservationBanner() {
  const [fund, setFund] = useState<ConservationFund | null>(null);
  const [loading, setLoading] = useState(true);

  const API_URL = import.meta.env.VITE_API_URL || 'https://duckduckjeep-api-8e2278289f0b.herokuapp.com';

  useEffect(() => {
    fetchFund();
  }, []);

  const fetchFund = async () => {
    try {
      const response = await fetch(`${API_URL}/api/payments/conservation-fund`);
      const data = await response.json();
      if (data.success) {
        setFund(data.fund);
      }
    } catch (error) {
      console.error('Failed to fetch conservation fund:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !fund) {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gradient-to-r from-green-600 to-emerald-600 rounded-2xl p-4 mx-4 mb-4 shadow-lg"
    >
      <div className="flex items-center gap-2 mb-2">
        <div className="bg-white/20 rounded-full p-2">
          <Heart className="w-5 h-5 text-white" fill="white" />
        </div>
        <div>
          <h3 className="text-white font-bold text-sm">Duck Conservation Fund</h3>
          <p className="text-green-100 text-xs">10% of all proceeds help real ducks! 🦆</p>
        </div>
      </div>
      
      <div className="grid grid-cols-3 gap-2 mt-3">
        <div className="bg-white/10 rounded-lg p-2 text-center">
          <DollarSign className="w-4 h-4 text-green-200 mx-auto mb-1" />
          <p className="text-white font-bold text-lg">${fund.totalUsd.toFixed(2)}</p>
          <p className="text-green-200 text-xs">Raised</p>
        </div>
        <div className="bg-white/10 rounded-lg p-2 text-center">
          <Users className="w-4 h-4 text-green-200 mx-auto mb-1" />
          <p className="text-white font-bold text-lg">{fund.contributors}</p>
          <p className="text-green-200 text-xs">Contributors</p>
        </div>
        <div className="bg-white/10 rounded-lg p-2 text-center">
          <TreePine className="w-4 h-4 text-green-200 mx-auto mb-1" />
          <p className="text-white font-bold text-lg">🌿</p>
          <p className="text-green-200 text-xs">Habitats</p>
        </div>
      </div>
      
      <p className="text-green-100 text-xs text-center mt-3 italic">
        "Buying land where ducks live freely and can never be hunted"
      </p>
    </motion.div>
  );
}

// Full page version for dedicated conservation page
export default function ConservationScreen() {
  const [fund, setFund] = useState<ConservationFund | null>(null);
  const [loading, setLoading] = useState(true);

  const API_URL = import.meta.env.VITE_API_URL || 'https://duckduckjeep-api-8e2278289f0b.herokuapp.com';

  useEffect(() => {
    fetchFund();
  }, []);

  const fetchFund = async () => {
    try {
      const response = await fetch(`${API_URL}/api/payments/conservation-fund`);
      const data = await response.json();
      if (data.success) {
        setFund(data.fund);
      }
    } catch (error) {
      console.error('Failed to fetch conservation fund:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-b from-green-600 to-emerald-700">
        <div className="animate-bounce text-6xl">🦆</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-600 to-emerald-700 pb-24 pt-20">
      {/* Header */}
      <div className="text-center px-4 mb-8">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', bounce: 0.5 }}
          className="text-6xl mb-4"
        >
          🦆💚
        </motion.div>
        <h1 className="text-3xl font-bold text-white mb-2">
          Duck Conservation Fund
        </h1>
        <p className="text-green-100">
          10% of ALL proceeds buy hunt-free land for ducks
        </p>
      </div>

      {/* Stats */}
      <div className="px-4 mb-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/20 backdrop-blur rounded-3xl p-6"
        >
          <div className="text-center mb-6">
            <p className="text-green-200 text-sm mb-1">Total Raised</p>
            <p className="text-5xl font-bold text-white">
              ${fund?.totalUsd.toFixed(2) || '0.00'}
            </p>
            <p className="text-green-200 text-sm mt-1">
              ({fund?.totalStars.toLocaleString() || 0} ⭐ Telegram Stars)
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white/10 rounded-xl p-4 text-center">
              <Users className="w-8 h-8 text-green-200 mx-auto mb-2" />
              <p className="text-2xl font-bold text-white">{fund?.contributors || 0}</p>
              <p className="text-green-200 text-sm">Contributors</p>
            </div>
            <div className="bg-white/10 rounded-xl p-4 text-center">
              <Heart className="w-8 h-8 text-pink-300 mx-auto mb-2" fill="currentColor" />
              <p className="text-2xl font-bold text-white">10%</p>
              <p className="text-green-200 text-sm">Of Every Purchase</p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Mission */}
      <div className="px-4 mb-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-2xl p-6 shadow-lg"
        >
          <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <TreePine className="w-6 h-6 text-green-600" />
            Our Mission
          </h2>
          <p className="text-gray-600 mb-4">
            Every time you make a purchase in Duck Duck Jeep, <strong>10% goes directly 
            to the Duck Conservation Fund</strong>. This money is used to:
          </p>
          <ul className="space-y-3">
            <li className="flex items-start gap-3">
              <span className="text-2xl">🌳</span>
              <div>
                <p className="font-semibold text-gray-800">Purchase Hunt-Free Land</p>
                <p className="text-gray-500 text-sm">Buy land where ducks can live freely and <strong>never be hunted</strong></p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-2xl">🏡</span>
              <div>
                <p className="font-semibold text-gray-800">Create Protected Habitats</p>
                <p className="text-gray-500 text-sm">Build wetlands, nesting areas and safe zones forever protected</p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-2xl">✨</span>
              <div>
                <p className="font-semibold text-gray-800">Visit Our Duck Land!</p>
                <p className="text-gray-500 text-sm"><strong>Supporters who spend in the app get invited to visit</strong> our conservation land and see the ducks you helped save!</p>
              </div>
            </li>
          </ul>
        </motion.div>
      </div>

      {/* CTA */}
      <div className="px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-gradient-to-r from-yellow-400 to-orange-500 rounded-2xl p-6 text-center"
        >
          <p className="text-white font-bold text-lg mb-2">
            Every Purchase Helps! 🛒
          </p>
          <p className="text-white/90 text-sm">
            Shop in the Duck Shop and automatically contribute to saving real ducks.
            No extra cost to you - we donate 10% of our proceeds!
          </p>
        </motion.div>
      </div>

      {/* Footer note */}
      <p className="text-center text-green-200/60 text-xs mt-8 px-4">
        Duck Duck Jeep is committed to giving back to nature. 
        Transparency reports coming soon.
      </p>
    </div>
  );
}
