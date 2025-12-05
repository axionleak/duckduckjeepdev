// Duck Duck Jeep - Conservation Fund Component
// 10% of all proceeds buy land where ducks can live hunt-free forever! 🦆🌳

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Heart, TreePine, Users, DollarSign, TrendingUp, Award } from 'lucide-react';

interface ConservationFund {
  totalStars: number;
  totalUsd: number;
  contributors: number;
  mission: string;
  lastUpdated: number | null;
  goalAmount: number;
  progressPercent: number;
  amountRemaining: number;
}

interface MyContribution {
  totalStars: number;
  totalUsd: number;
  contributionCount: number;
  percentOfFund: number;
  conservationRank: string;
  firstContribution: number | null;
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
  const [myContribution, setMyContribution] = useState<MyContribution | null>(null);
  const [loading, setLoading] = useState(true);

  const API_URL = import.meta.env.VITE_API_URL || 'https://duckduckjeep-api-8e2278289f0b.herokuapp.com';

  // Get Telegram user ID
  const getTelegramId = (): string | null => {
    const tg = (window as any).Telegram?.WebApp;
    return tg?.initDataUnsafe?.user?.id?.toString() || null;
  };

  useEffect(() => {
    fetchFund();
    fetchMyContribution();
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

  const fetchMyContribution = async () => {
    const telegramId = getTelegramId();
    if (!telegramId) return;

    try {
      const response = await fetch(`${API_URL}/api/payments/my-conservation-contribution/${telegramId}`);
      const data = await response.json();
      if (data.success) {
        setMyContribution(data.contribution);
      }
    } catch (error) {
      console.error('Failed to fetch my contribution:', error);
    }
  };

  const formatCurrency = (amount: number) => {
    if (amount >= 1000000) return `$${(amount / 1000000).toFixed(2)}M`;
    if (amount >= 1000) return `$${(amount / 1000).toFixed(1)}K`;
    return `$${amount.toFixed(2)}`;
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
      <div className="text-center px-4 mb-6">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', bounce: 0.5 }}
          className="text-6xl mb-4"
        >
          🦆🏦
        </motion.div>
        <h1 className="text-3xl font-bold text-white mb-2">
          The Duck Bank
        </h1>
        <p className="text-green-100 text-sm italic">
          "Swimming in coins for conservation!" 🎩
        </p>
      </div>

      {/* $1M Goal Progress */}
      <div className="px-4 mb-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-br from-yellow-500/30 via-amber-600/20 to-yellow-700/30 border-2 border-yellow-500/50 rounded-3xl p-5"
        >
          <div className="text-center mb-4">
            <p className="text-yellow-200/80 text-xs mb-1">TOTAL CONSERVATION FUND</p>
            <motion.p
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', bounce: 0.5, delay: 0.2 }}
              className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-amber-400 to-yellow-500"
            >
              {formatCurrency(fund?.totalUsd || 0)}
            </motion.p>
            <p className="text-yellow-400/60 text-sm mt-1">
              {fund?.totalStars?.toLocaleString() || 0} ⭐ Telegram Stars
            </p>
          </div>

          {/* Progress Bar */}
          <div className="mb-4">
            <div className="flex justify-between text-xs mb-2">
              <span className="text-yellow-300/70">First Land Purchase Goal</span>
              <span className="text-yellow-400 font-bold">{(fund?.progressPercent || 0).toFixed(2)}%</span>
            </div>
            <div className="h-4 bg-black/40 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${fund?.progressPercent || 0}%` }}
                transition={{ delay: 0.5, duration: 1.5, ease: 'easeOut' }}
                className="h-full bg-gradient-to-r from-yellow-400 via-amber-500 to-yellow-600 rounded-full relative"
              >
                <div className="absolute inset-0 bg-white/20 animate-pulse" />
              </motion.div>
            </div>
            <p className="text-center text-yellow-300 text-sm mt-2 font-bold">
              🎯 $1,000,000 = First Duck Conservation Land Purchase!
            </p>
            {fund && fund.amountRemaining > 0 && (
              <p className="text-center text-yellow-200/60 text-xs mt-1">
                {formatCurrency(fund.amountRemaining)} remaining to goal
              </p>
            )}
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-black/20 rounded-xl p-4 text-center">
              <Users className="w-8 h-8 text-yellow-200 mx-auto mb-2" />
              <p className="text-2xl font-bold text-white">{fund?.contributors || 0}</p>
              <p className="text-yellow-200 text-sm">Duck Savers</p>
            </div>
            <div className="bg-black/20 rounded-xl p-4 text-center">
              <Heart className="w-8 h-8 text-pink-300 mx-auto mb-2" fill="currentColor" />
              <p className="text-2xl font-bold text-white">10%</p>
              <p className="text-yellow-200 text-sm">Of Every Purchase</p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* MY PERSONAL CONTRIBUTION - Scrooge Style! */}
      <div className="px-4 mb-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-gradient-to-br from-blue-600/30 to-indigo-700/30 border-2 border-blue-400/40 rounded-3xl p-5"
        >
          <div className="flex items-center justify-center gap-2 mb-4">
            <Award className="w-6 h-6 text-blue-300" />
            <h2 className="text-xl font-bold text-white">Your Contribution</h2>
            <TrendingUp className="w-6 h-6 text-green-400" />
          </div>

          {myContribution && myContribution.totalUsd > 0 ? (
            <>
              <div className="text-center mb-4">
                <p className="text-blue-200/80 text-xs mb-1">YOU'VE HELPED RAISE</p>
                <p className="text-4xl font-bold text-blue-300">
                  ${myContribution.totalUsd.toFixed(2)}
                </p>
                <p className="text-blue-400/60 text-sm mt-1">
                  {myContribution.totalStars?.toLocaleString() || 0} ⭐ Stars contributed
                </p>
              </div>

              <div className="bg-black/20 rounded-xl p-4 text-center mb-4">
                <p className="text-lg mb-1">{myContribution.conservationRank}</p>
                <p className="text-blue-200/70 text-xs">Your Conservation Rank</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-black/20 rounded-xl p-3 text-center">
                  <p className="text-xl font-bold text-white">{myContribution.contributionCount}</p>
                  <p className="text-blue-200/70 text-xs">Contributions</p>
                </div>
                <div className="bg-black/20 rounded-xl p-3 text-center">
                  <p className="text-xl font-bold text-white">{myContribution.percentOfFund.toFixed(2)}%</p>
                  <p className="text-blue-200/70 text-xs">Of Total Fund</p>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-6">
              <p className="text-5xl mb-4">🐣</p>
              <p className="text-blue-200 font-semibold mb-2">No contributions yet!</p>
              <p className="text-blue-300/70 text-sm">
                Make a purchase in the shop and 10% will automatically<br/>
                go to saving real ducks! 🦆
              </p>
            </div>
          )}
        </motion.div>
      </div>

      {/* Mission */}
      <div className="px-4 mb-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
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

      {/* Endangered Species Priority */}
      <div className="px-4 mb-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-gradient-to-br from-red-50 to-orange-50 border-2 border-red-200 rounded-2xl p-6 shadow-lg"
        >
          <h2 className="text-xl font-bold text-red-800 mb-3 flex items-center gap-2">
            <span className="text-2xl">🚨</span>
            Endangered First Priority
          </h2>
          <p className="text-gray-700 mb-4">
            When we reach <strong className="text-green-600">$1,000,000</strong>, our first land purchase 
            will prioritize the <strong>most endangered duck species</strong> on the IUCN Red List.
          </p>
          
          <div className="bg-white/70 rounded-xl p-4 mb-4">
            <p className="font-semibold text-gray-800 mb-2">🦆 How We Allocate Conservation Funds:</p>
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 bg-red-500 rounded-full" />
                <span className="text-gray-700"><strong>Critically Endangered</strong> - Top Priority</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 bg-orange-500 rounded-full" />
                <span className="text-gray-700"><strong>Endangered</strong> - High Priority</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 bg-yellow-500 rounded-full" />
                <span className="text-gray-700"><strong>Vulnerable</strong> - Priority Support</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 bg-blue-500 rounded-full" />
                <span className="text-gray-700"><strong>Near Threatened</strong> - Preventive Care</span>
              </div>
            </div>
          </div>

          <p className="text-gray-600 text-sm italic">
            "We work from the top of the endangered list down—the ducks who need the most help, 
            get the most help first." 🦆❤️
          </p>
        </motion.div>
      </div>

      {/* Currently Most Endangered Ducks */}
      <div className="px-4 mb-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl p-6 shadow-lg"
        >
          <h2 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
            <span className="text-xl">🔴</span>
            Critically Endangered Ducks We're Fighting For
          </h2>
          <div className="space-y-3">
            <div className="bg-white/10 rounded-xl p-3 flex items-center gap-3">
              <span className="text-3xl">🦆</span>
              <div>
                <p className="font-semibold text-white">Madagascar Pochard</p>
                <p className="text-red-300 text-xs">~100 individuals left in the wild</p>
              </div>
            </div>
            <div className="bg-white/10 rounded-xl p-3 flex items-center gap-3">
              <span className="text-3xl">🦆</span>
              <div>
                <p className="font-semibold text-white">Brazilian Merganser</p>
                <p className="text-red-300 text-xs">~250 individuals remaining</p>
              </div>
            </div>
            <div className="bg-white/10 rounded-xl p-3 flex items-center gap-3">
              <span className="text-3xl">🦆</span>
              <div>
                <p className="font-semibold text-white">White-headed Duck</p>
                <p className="text-orange-300 text-xs">Endangered - declining population</p>
              </div>
            </div>
            <div className="bg-white/10 rounded-xl p-3 flex items-center gap-3">
              <span className="text-3xl">🦆</span>
              <div>
                <p className="font-semibold text-white">Laysan Duck</p>
                <p className="text-orange-300 text-xs">Critically Endangered - restricted to Hawaii</p>
              </div>
            </div>
          </div>
          <p className="text-gray-400 text-xs text-center mt-4">
            Source: IUCN Red List of Threatened Species
          </p>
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
