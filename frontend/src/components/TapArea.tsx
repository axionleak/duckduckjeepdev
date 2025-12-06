// Duck Duck Jeep - Tap Area Component

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '../store/gameStore';
import { hapticFeedback } from '../utils/telegram';
import { DuckJeepScene } from './DuckJeepScene';

interface TapParticleType {
  id: number;
  x: number;
  y: number;
  amount: number;
  critical: boolean;
}

interface TapAreaProps {
  onShowTerms: () => void;
}

export function TapArea({ onShowTerms }: TapAreaProps) {
  const { selectedDuck, selectedTrack, tap, showQuip, currentQuip, dismissQuip, comboCount } = useGameStore();
  const [particles, setParticles] = useState<TapParticleType[]>([]);
  const [isPressed, setIsPressed] = useState(false);

  const handleTap = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    const result = tap();
    if (!result) return;

    // Haptic feedback
    hapticFeedback(result.critical ? 'heavy' : 'light');

    // Get tap position
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    let x: number, y: number;
    
    if ('touches' in e) {
      x = e.touches[0].clientX - rect.left;
      y = e.touches[0].clientY - rect.top;
    } else {
      x = e.clientX - rect.left;
      y = e.clientY - rect.top;
    }

    // Add particle
    const particle: TapParticleType = {
      id: Date.now() + Math.random(),
      x,
      y,
      amount: result.earned,
      critical: result.critical,
    };

    setParticles(prev => [...prev, particle]);

    // Remove particle after animation
    setTimeout(() => {
      setParticles(prev => prev.filter(p => p.id !== particle.id));
    }, 1000);
  }, [tap]);

  if (!selectedDuck || !selectedTrack) return null;

  return (
    <div className="relative flex-1 flex flex-col items-center justify-center overflow-hidden">
      {/* Background gradient based on track terrain */}
      <div 
        className="absolute inset-0 opacity-30"
        style={{ background: selectedDuck.bgColor }}
      />

      {/* Track info */}
      <div className="absolute top-4 left-4 right-4 flex justify-between items-center">
        <div className="bg-black/40 rounded-lg px-3 py-1 backdrop-blur-sm">
          <span className="text-white text-sm">
            {selectedTrack.flag} {selectedTrack.name}
          </span>
        </div>
        {comboCount > 1 && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="bg-orange-500 rounded-lg px-3 py-1"
          >
            <span className="text-white text-sm font-bold">
              🔥 x{comboCount} COMBO
            </span>
          </motion.div>
        )}
      </div>

      {/* Duck in Jeep Scene - Main tap target */}
      <motion.div
        className="relative cursor-pointer select-none rounded-2xl overflow-hidden shadow-2xl"
        onMouseDown={() => setIsPressed(true)}
        onMouseUp={() => setIsPressed(false)}
        onMouseLeave={() => setIsPressed(false)}
        onTouchStart={(e) => {
          setIsPressed(true);
          handleTap(e);
        }}
        onTouchEnd={() => setIsPressed(false)}
        onClick={handleTap}
        animate={{
          scale: isPressed ? 0.95 : 1,
        }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      >
        {/* Glow effect */}
        <div 
          className="absolute -inset-4 rounded-3xl blur-3xl opacity-40"
          style={{ background: selectedDuck.bgColor }}
        />

        {/* Duck Jeep Scene */}
        <DuckJeepScene size={320} isPressed={isPressed} className="rounded-2xl" />

        {/* Duck name overlay */}
        <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 text-center bg-black/50 rounded-lg px-3 py-1 backdrop-blur-sm">
          <p className="text-white font-bold text-sm drop-shadow-lg">
            {selectedDuck.name}
          </p>
          <p className="text-white/70 text-xs">
            {selectedDuck.personality}
          </p>
        </div>
      </motion.div>

      {/* Floating particles */}
      <AnimatePresence>
        {particles.map(particle => (
          <motion.div
            key={particle.id}
            initial={{ 
              opacity: 1, 
              x: particle.x, 
              y: particle.y,
              scale: 1,
            }}
            animate={{ 
              opacity: 0, 
              y: particle.y - 100,
              scale: particle.critical ? 2 : 1.5,
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1, ease: 'easeOut' }}
            className="absolute pointer-events-none"
            style={{ left: 0, top: 0 }}
          >
            <span 
              className={`font-bold text-2xl ${
                particle.critical 
                  ? 'text-yellow-300 drop-shadow-[0_0_10px_rgba(255,215,0,0.8)]' 
                  : 'text-white drop-shadow-lg'
              }`}
            >
              +{particle.amount}
              {particle.critical && ' 💥'}
            </span>
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Quip popup */}
      <AnimatePresence>
        {showQuip && currentQuip && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -50, scale: 0.8 }}
            className="absolute bottom-32 left-4 right-4"
            onClick={dismissQuip}
          >
            <div className="bg-white rounded-2xl p-4 shadow-xl relative">
              {/* Speech bubble tail */}
              <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 w-6 h-6 bg-white rotate-45" />
              
              <p className="text-gray-800 font-medium text-center text-lg relative z-10">
                "{currentQuip}"
              </p>
              <p className="text-gray-500 text-sm text-center mt-1">
                — {selectedDuck.name}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Conservation badge */}
      <motion.div 
        className="absolute bottom-32 left-0 right-0 flex justify-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
      >
        <div className="bg-green-500/20 border border-green-500/40 rounded-full px-3 py-1">
          <span className="text-green-400 text-xs">🌳 We buy land where ducks live hunt-free forever</span>
        </div>
      </motion.div>

      {/* Tap instruction */}
      <motion.p 
        className="absolute bottom-28 text-white/60 text-sm text-center px-4"
        animate={{ opacity: [0.4, 0.8, 0.4] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        Tap the duck to earn $QUACK!
      </motion.p>

      {/* Terms of Use & Privacy Agreement */}
      <div className="absolute bottom-8 left-0 right-0 text-center px-4 space-y-1">
        <p className="text-white/40 text-xs">
          By tapping you agree to{' '}
          <a 
            href="https://telegram.org/privacy"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-400/70 underline hover:text-blue-400"
          >
            Telegram's Privacy Policy
          </a>
        </p>
        <p className="text-white/40 text-xs">
          and ZiaTechs LLC{' '}
          <button 
            onClick={(e) => {
              e.stopPropagation();
              onShowTerms();
            }}
            className="text-yellow-400/70 underline hover:text-yellow-400"
          >
            Terms of Use
          </button>
        </p>
      </div>
    </div>
  );
}
