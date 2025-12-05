// Duck Duck Jeep - Landing Page for non-Telegram users

import { motion } from 'framer-motion';
import { VERSION, BUILD_NUMBER } from '../version';
import { TelegramDuck } from './TelegramDuck';
import { Send, Star, Trophy, Coins, Zap } from 'lucide-react';

const BOT_USERNAME = 'duck_duck_jeep_bot';

export function LandingPage() {
  const openTelegramBot = () => {
    window.open(`https://t.me/${BOT_USERNAME}`, '_blank');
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
        className="text-yellow-400 text-lg mb-8 text-center"
      >
        Telegram's First Tap-to-Earn Game for Duck Conservation 🦆💚
      </motion.p>

      {/* CTA Button */}
      <motion.button
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.4 }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={openTelegramBot}
        className="flex items-center gap-3 bg-[#0088cc] hover:bg-[#0099dd] text-white font-bold py-4 px-8 rounded-2xl shadow-lg shadow-blue-500/30 mb-10 transition-colors"
      >
        <Send className="w-6 h-6" />
        <span className="text-xl">Play on Telegram</span>
      </motion.button>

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

      {/* Conservation Impact Banner */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.9 }}
        className="w-full max-w-md mt-8 bg-gradient-to-r from-green-900/50 to-emerald-900/50 border border-green-500/30 rounded-2xl p-4 text-center"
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
