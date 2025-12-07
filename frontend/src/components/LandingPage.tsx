// Duck Duck Jeep - Landing Page for non-Telegram users

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { VERSION, BUILD_NUMBER } from '../version';
import { TelegramDuck } from './TelegramDuck';
import { Send, Star, Trophy, Coins, Zap, ExternalLink, Shield } from 'lucide-react';

const BOT_USERNAME = 'duck_duck_jeep_bot';
const API_URL = import.meta.env.VITE_API_URL || 'https://duckduckjeep-api-8e2278289f0b.herokuapp.com';

interface DuckBankData {
  totalUsd: number;
  totalStars: number;
  contributors: number;
  goalAmount: number;
  progressPercent: number;
  amountRemaining: number;
}

interface ConservationWallet {
  address: string;
  balanceTon: number;
  balanceUsd: number;
  transactionCount: number;
  explorerUrl: string;
  tonviewerUrl: string;
  network: string;
  progressPercent: number;
}

export function LandingPage() {
  const [duckBank, setDuckBank] = useState<DuckBankData | null>(null);
  const [conservationWallet, setConservationWallet] = useState<ConservationWallet | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchDuckBank();
    fetchConservationWallet();
  }, []);

  const fetchDuckBank = async () => {
    try {
      const response = await fetch(`${API_URL}/api/payments/conservation-fund`);
      const data = await response.json();
      if (data.success && data.fund) {
        setDuckBank({
          totalUsd: data.fund.totalUsd,
          totalStars: data.fund.totalStars,
          contributors: data.fund.contributors,
          goalAmount: data.fund.goalAmount,
          progressPercent: data.fund.progressPercent,
          amountRemaining: data.fund.amountRemaining,
        });
      }
    } catch (error) {
      console.error('Failed to fetch duck bank:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchConservationWallet = async () => {
    try {
      const response = await fetch(`${API_URL}/api/payments/conservation-wallet`);
      const data = await response.json();
      if (data.success && data.wallet) {
        setConservationWallet(data.wallet);
      }
    } catch (error) {
      console.error('Failed to fetch conservation wallet:', error);
    }
  };

  const openTelegramBot = () => {
    window.open(`https://t.me/${BOT_USERNAME}`, '_blank');
  };

  const formatCurrency = (amount: number) => {
    if (amount >= 1000000) {
      return `$${(amount / 1000000).toFixed(2)}M`;
    } else if (amount >= 1000) {
      return `$${(amount / 1000).toFixed(1)}K`;
    }
    return `$${amount.toFixed(2)}`;
  };

  const features = [
    { icon: <Zap className="w-6 h-6" />, title: 'Tap to Earn', desc: 'Tap the duck to earn QUACK coins' },
    { icon: <span className="text-2xl">🌳</span>, title: 'Save Ducks', desc: 'We buy hunt-free land for ducks' },
    { icon: <Trophy className="w-6 h-6" />, title: 'Compete', desc: 'Climb the global leaderboard' },
    { icon: <Coins className="w-6 h-6" />, title: 'Win TON', desc: 'Instant crypto payouts to winners' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 via-gray-800 to-gray-900 flex flex-col items-center justify-center p-6">
      {/* Animated Duck Logo */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-6"
      >
        <motion.div
          animate={{ 
            rotate: [0, 5, -5, 0],
            y: [0, -10, 0]
          }}
          transition={{ 
            duration: 2, 
            repeat: Infinity,
            ease: "easeInOut"
          }}
        >
          <TelegramDuck size={140} />
        </motion.div>
      </motion.div>

      {/* Title */}
      <motion.h1
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="text-4xl md:text-5xl font-bold text-white mb-2 text-center"
      >
        Duck Duck Jeep
      </motion.h1>
      
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="text-yellow-400 text-lg mb-6 text-center"
      >
        Telegram's First Tap-to-Earn Game for Duck Conservation 🦆💚
      </motion.p>

      {/* 🏦 SCROOGE MCDUCK STYLE DUCK BANK */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.35, type: 'spring', bounce: 0.4 }}
        className="w-full max-w-md mb-8"
      >
        <div className="bg-gradient-to-br from-yellow-500/20 via-amber-600/20 to-yellow-700/20 border-2 border-yellow-500/50 rounded-3xl p-5 relative overflow-hidden">
          {/* Coin pile decoration */}
          <div className="absolute -right-4 -top-4 text-6xl opacity-30 rotate-12">🪙</div>
          <div className="absolute -left-2 -bottom-2 text-4xl opacity-20 -rotate-12">💰</div>
          
          {/* Header */}
          <div className="flex items-center justify-center gap-2 mb-4">
            <span className="text-3xl">🦆</span>
            <h2 className="text-xl font-bold text-yellow-400">THE DUCK BANK</h2>
            <span className="text-3xl">🏦</span>
          </div>
          
          <p className="text-yellow-200/80 text-xs text-center mb-4 italic">
            "Swimming in coins for conservation!" - Scrooge McDuck vibes 🎩
          </p>

          {/* Main Amount - Scrooge style */}
          <div className="bg-black/30 rounded-2xl p-4 mb-4">
            <p className="text-yellow-300/70 text-xs text-center mb-1">TOTAL CONSERVATION FUND</p>
            {isLoading ? (
              <div className="flex justify-center">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                  className="text-3xl"
                >
                  🪙
                </motion.div>
              </div>
            ) : (
              <motion.p
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', bounce: 0.5 }}
                className="text-4xl md:text-5xl font-bold text-center text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-amber-400 to-yellow-500"
              >
                {formatCurrency(duckBank?.totalUsd || 0)}
              </motion.p>
            )}
            <p className="text-yellow-400/60 text-xs text-center mt-1">
              {duckBank?.totalStars?.toLocaleString() || 0} ⭐ Telegram Stars
            </p>
          </div>

          {/* Progress to $1M Goal */}
          <div className="mb-4">
            <div className="flex justify-between text-xs mb-1">
              <span className="text-yellow-300/70">Progress to First Land Purchase</span>
              <span className="text-yellow-400 font-bold">{(duckBank?.progressPercent || 0).toFixed(2)}%</span>
            </div>
            <div className="h-3 bg-black/40 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${duckBank?.progressPercent || 0}%` }}
                transition={{ delay: 0.5, duration: 1, ease: 'easeOut' }}
                className="h-full bg-gradient-to-r from-yellow-400 via-amber-500 to-yellow-600 rounded-full relative"
              >
                <div className="absolute inset-0 bg-white/20 animate-pulse" />
              </motion.div>
            </div>
            <p className="text-yellow-300/60 text-xs text-center mt-2">
              🎯 <strong className="text-yellow-400">$1,000,000</strong> goal = First duck conservation land purchase!
            </p>
            {duckBank && duckBank.amountRemaining > 0 && (
              <p className="text-yellow-200/50 text-xs text-center mt-1">
                {formatCurrency(duckBank.amountRemaining)} remaining
              </p>
            )}
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-black/20 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-yellow-400">{duckBank?.contributors?.toLocaleString() || 0}</p>
              <p className="text-yellow-300/60 text-xs">Duck Savers</p>
            </div>
            <div className="bg-black/20 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-green-400">30%</p>
              <p className="text-green-300/60 text-xs">Of Every Race</p>
            </div>
          </div>

          {/* 🔒 BLOCKCHAIN TRANSPARENCY SECTION */}
          {conservationWallet && (
            <div className="mt-4 p-3 bg-green-900/30 border border-green-500/30 rounded-xl">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Shield className="w-4 h-4 text-green-400" />
                <p className="text-green-400 font-bold text-sm">BLOCKCHAIN VERIFIED</p>
              </div>
              
              <div className="bg-black/30 rounded-lg p-2 mb-2">
                <p className="text-green-300/70 text-xs text-center mb-1">Conservation Wallet Balance</p>
                <p className="text-2xl font-bold text-green-400 text-center">
                  {conservationWallet.balanceTon.toFixed(4)} TON
                </p>
                <p className="text-green-300/60 text-xs text-center">
                  ≈ ${conservationWallet.balanceUsd.toFixed(2)} USD
                </p>
              </div>
              
              <p className="text-green-300/60 text-xs text-center mb-2 break-all font-mono">
                {conservationWallet.address}
              </p>
              
              <div className="flex justify-center gap-2">
                <a 
                  href={conservationWallet.explorerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 bg-blue-900/30 px-2 py-1 rounded"
                >
                  <ExternalLink className="w-3 h-3" />
                  TONScan
                </a>
                <a 
                  href={conservationWallet.tonviewerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 bg-blue-900/30 px-2 py-1 rounded"
                >
                  <ExternalLink className="w-3 h-3" />
                  TonViewer
                </a>
              </div>
              
              <p className="text-green-300/50 text-[10px] text-center mt-2 italic">
                🔐 Verify this balance yourself on the blockchain - we're 100% transparent!
              </p>
            </div>
          )}

          {/* Call to action */}
          <p className="text-center text-yellow-200/70 text-xs mt-4">
            🦆 Play the game & see YOUR personal contribution in the app!
          </p>
        </div>
      </motion.div>

      {/* CTA Button */}
      <motion.button
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.4 }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={openTelegramBot}
        className="flex items-center gap-3 bg-[#0088cc] hover:bg-[#0099dd] text-white font-bold py-4 px-8 rounded-2xl shadow-lg shadow-blue-500/30 mb-8 transition-colors"
      >
        <Send className="w-6 h-6" />
        <span className="text-xl">Play on Telegram</span>
      </motion.button>

      {/* 💰 PAYOUT SPLIT SECTION - 50/30/20 */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.45 }}
        className="w-full max-w-md mb-8"
      >
        <div className="bg-gradient-to-br from-blue-900/30 via-purple-900/20 to-blue-900/30 border-2 border-blue-500/40 rounded-3xl p-5 relative overflow-hidden">
          {/* TON crystal decoration */}
          <div className="absolute -right-4 -top-4 text-5xl opacity-20 rotate-12">💎</div>
          <div className="absolute -left-2 -bottom-2 text-3xl opacity-15 -rotate-12">⚡</div>
          
          {/* Header */}
          <div className="flex items-center justify-center gap-2 mb-4">
            <span className="text-2xl">💰</span>
            <h2 className="text-xl font-bold text-blue-400">HOW PAYOUTS WORK</h2>
            <span className="text-2xl">⚡</span>
          </div>
          
          <p className="text-blue-200/80 text-xs text-center mb-4 italic">
            Transparent, instant, and conservation-focused 🦆
          </p>

          {/* Payout Split Visualization */}
          <div className="bg-black/30 rounded-2xl p-4 mb-4">
            <p className="text-blue-300/70 text-xs text-center mb-3">EVERY PRIZE POOL IS SPLIT</p>
            
            {/* 50% Winner */}
            <div className="flex items-center gap-3 mb-3">
              <div className="w-16 text-right">
                <span className="text-3xl font-bold text-yellow-400">50%</span>
              </div>
              <div className="flex-1 h-8 bg-yellow-500/30 rounded-lg relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-yellow-500/60 to-yellow-400/40 flex items-center px-3">
                  <span className="text-yellow-200 font-semibold text-sm">🏆 Player Wins</span>
                </div>
              </div>
            </div>
            
            {/* 30% Conservation */}
            <div className="flex items-center gap-3 mb-3">
              <div className="w-16 text-right">
                <span className="text-3xl font-bold text-green-400">30%</span>
              </div>
              <div className="flex-1 h-8 bg-green-500/30 rounded-lg relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-green-500/60 to-green-400/40 flex items-center px-3">
                  <span className="text-green-200 font-semibold text-sm">🦆 Duck Conservation</span>
                </div>
              </div>
            </div>
            
            {/* 20% DuckDuckJeep */}
            <div className="flex items-center gap-3">
              <div className="w-16 text-right">
                <span className="text-3xl font-bold text-blue-400">20%</span>
              </div>
              <div className="flex-1 h-8 bg-blue-500/30 rounded-lg relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500/60 to-blue-400/40 flex items-center px-3">
                  <span className="text-blue-200 font-semibold text-sm">🎮 Duck Duck Jeep</span>
                </div>
              </div>
            </div>
          </div>

          {/* Instant Payout Badge */}
          <div className="bg-gradient-to-r from-purple-900/50 to-blue-900/50 border border-purple-500/30 rounded-xl p-3 text-center">
            <div className="flex items-center justify-center gap-2 mb-1">
              <span className="text-xl">⚡</span>
              <p className="text-purple-300 font-bold text-sm">INSTANT PAYOUTS</p>
              <span className="text-xl">⚡</span>
            </div>
            <p className="text-purple-200/80 text-xs">
              Winners receive TON cryptocurrency <strong className="text-green-400">instantly</strong> to their wallet
            </p>
            <div className="flex items-center justify-center gap-2 mt-2">
              <span className="text-lg">💎</span>
              <p className="text-blue-300/70 text-xs">
                Powered by the <strong className="text-blue-400">TON Network</strong> — fast, secure, & transparent
              </p>
            </div>
          </div>

          <p className="text-center text-blue-200/60 text-xs mt-3">
            🔐 All payouts are blockchain-verified and publicly auditable
          </p>
        </div>
      </motion.div>

      {/* Features Grid */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="grid grid-cols-2 gap-4 max-w-md w-full"
      >
        {features.map((feature, index) => (
          <motion.div
            key={feature.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 + index * 0.1 }}
            className="bg-gray-800/50 backdrop-blur border border-gray-700 rounded-xl p-4 text-center"
          >
            <div className="text-yellow-400 flex justify-center mb-2">
              {feature.icon}
            </div>
            <h3 className="text-white font-semibold mb-1">{feature.title}</h3>
            <p className="text-gray-400 text-sm">{feature.desc}</p>
          </motion.div>
        ))}
      </motion.div>

      {/* Endangered Species Priority Banner */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.85 }}
        className="w-full max-w-md mt-8 bg-gradient-to-r from-red-900/40 to-orange-900/40 border border-red-500/30 rounded-2xl p-4"
      >
        <p className="text-red-400 font-bold text-center mb-2">🚨 Endangered Species First</p>
        <p className="text-red-200/80 text-sm text-center">
          At <strong className="text-green-400">$1 Million</strong>, we buy habitat for the 
          <strong className="text-red-300"> most endangered duck species</strong> on the IUCN Red List.
        </p>
        <p className="text-red-300/70 text-xs text-center mt-2 italic">
          "We work from the top of the endangered list down—the ducks who need the most help, get the most help first." 🦆
        </p>
      </motion.div>

      {/* Conservation Impact Banner */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.9 }}
        className="w-full max-w-md mt-4 bg-gradient-to-r from-green-900/50 to-emerald-900/50 border border-green-500/30 rounded-2xl p-4 text-center"
      >
        <p className="text-green-400 font-bold text-lg mb-1">🌳 Real Land. Real Ducks. Real Impact.</p>
        <p className="text-green-200/80 text-sm">
          10% of ALL proceeds go toward purchasing land where ducks can live freely and <strong>never be hunted</strong>.
        </p>
        <p className="text-yellow-400/90 text-sm mt-2">
          ✨ Supporters who spend in the app get invited to visit our duck conservation land!
        </p>
        <p className="text-green-400/60 text-xs mt-2">The first Telegram game protecting wildlife through land ownership 💚</p>
      </motion.div>

      {/* Stats */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
        className="flex items-center gap-6 mt-8 text-gray-400"
      >
        <div className="flex items-center gap-2">
          <Star className="w-5 h-5 text-yellow-400" />
          <span>Free to Play</span>
        </div>
        <div className="w-1 h-1 bg-gray-600 rounded-full" />
        <div className="flex items-center gap-2">
          <span className="text-xl">🦆</span>
          <span className="text-green-400">Helping Real Ducks</span>
        </div>
      </motion.div>

      {/* Footer */}
      <motion.footer
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
        className="mt-auto pt-10 text-gray-500 text-sm flex flex-col items-center gap-3"
      >
        <div className="flex items-center gap-4">
          <a 
            href="https://t.me/duck_duck_jeep_bot" 
            target="_blank" 
            rel="noopener noreferrer"
            className="hover:text-blue-400 transition-colors"
          >
            📱 Telegram
          </a>
          <span className="text-gray-700">•</span>
          <a 
            href="https://x.com/duckduckjeeptel" 
            target="_blank" 
            rel="noopener noreferrer"
            className="hover:text-blue-400 transition-colors"
          >
            🐦 X/Twitter
          </a>
        </div>
        <span>© 2025 Duck Duck Jeep • ZiaTechs LLC 🦆</span>
        <span className="text-gray-600 text-xs">v{VERSION} (build {BUILD_NUMBER})</span>
      </motion.footer>
    </div>
  );
}
