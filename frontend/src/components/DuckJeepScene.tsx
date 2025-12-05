// Duck Duck Jeep - Animated Duck in Jeep Scene

import { motion } from 'framer-motion';
import { useGameStore } from '../store/gameStore';

interface DuckJeepSceneProps {
  size?: number;
  isPressed?: boolean;
  className?: string;
}

export function DuckJeepScene({ 
  size = 300, 
  isPressed = false,
  className = ''
}: DuckJeepSceneProps) {
  const scale = size / 300;
  const { jeep, comboCount } = useGameStore();
  
  // Check if effects should be active based on combo count and upgrades
  const showTireSqueal = jeep.tireSqueal && comboCount >= 5;
  const showAfterburner = jeep.afterburner && comboCount >= 10;

  return (
    <div 
      className={`relative overflow-hidden ${className}`}
      style={{ width: size, height: size * 0.8 }}
    >
      {/* Sky background */}
      <div className="absolute inset-0 bg-gradient-to-b from-sky-400 via-sky-300 to-orange-200" />
      
      {/* Sun */}
      <motion.div
        className="absolute top-4 right-8 w-12 h-12 bg-yellow-300 rounded-full"
        animate={{ scale: [1, 1.1, 1] }}
        transition={{ duration: 2, repeat: Infinity }}
        style={{ 
          boxShadow: '0 0 40px rgba(255, 220, 100, 0.8)',
          transform: `scale(${scale})`
        }}
      />
      
      {/* Clouds */}
      <motion.div
        className="absolute top-6 flex gap-20"
        animate={{ x: [0, -200] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
      >
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex">
            <div className="w-16 h-8 bg-white rounded-full opacity-90" />
            <div className="w-12 h-6 bg-white rounded-full opacity-90 -ml-4 mt-1" />
            <div className="w-10 h-5 bg-white rounded-full opacity-90 -ml-3 mt-2" />
          </div>
        ))}
      </motion.div>
      
      {/* Mountains in background */}
      <div className="absolute bottom-24 left-0 right-0">
        <svg viewBox="0 0 300 60" className="w-full">
          <polygon points="0,60 40,20 80,60" fill="#6B7280" opacity="0.5" />
          <polygon points="60,60 120,10 180,60" fill="#4B5563" opacity="0.6" />
          <polygon points="150,60 200,25 250,60" fill="#6B7280" opacity="0.5" />
          <polygon points="220,60 270,15 320,60" fill="#4B5563" opacity="0.6" />
        </svg>
      </div>
      
      {/* Road */}
      <div className="absolute bottom-0 left-0 right-0 h-24 bg-gray-700">
        {/* Road stripes - animated */}
        <motion.div
          className="absolute top-1/2 left-0 right-0 flex gap-8 -translate-y-1/2"
          animate={{ x: [0, -64] }}
          transition={{ duration: 0.3, repeat: Infinity, ease: 'linear' }}
        >
          {[...Array(12)].map((_, i) => (
            <div 
              key={i} 
              className="w-12 h-2 bg-yellow-400 rounded-sm flex-shrink-0"
            />
          ))}
        </motion.div>
        
        {/* Road edges */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-white" />
        <div className="absolute bottom-0 left-0 right-0 h-2 bg-white" />
      </div>
      
      {/* Dust particles behind jeep */}
      <motion.div
        className="absolute bottom-16 left-4"
        animate={{ opacity: [0.3, 0.6, 0.3], x: [-10, -30, -50] }}
        transition={{ duration: 0.5, repeat: Infinity }}
      >
        <div className="w-8 h-6 bg-amber-200 rounded-full blur-md opacity-60" />
        <div className="w-6 h-4 bg-amber-200 rounded-full blur-md opacity-40 -ml-4 -mt-2" />
      </motion.div>

      {/* TIRE SQUEAL EFFECT - Shows at 5+ combo when unlocked */}
      {showTireSqueal && (
        <motion.div
          className="absolute bottom-8 left-1/2 -translate-x-1/2"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          {/* Smoke from tires */}
          <motion.div
            className="absolute -bottom-2 left-6"
            animate={{ 
              opacity: [0.8, 0.4, 0.8],
              scale: [1, 1.5, 1],
              y: [0, -10, 0]
            }}
            transition={{ duration: 0.3, repeat: Infinity }}
          >
            <div className="w-12 h-8 bg-gray-400 rounded-full blur-lg opacity-70" />
          </motion.div>
          <motion.div
            className="absolute -bottom-2 right-6"
            animate={{ 
              opacity: [0.6, 0.9, 0.6],
              scale: [1.2, 1, 1.2],
              y: [0, -8, 0]
            }}
            transition={{ duration: 0.25, repeat: Infinity }}
          >
            <div className="w-10 h-6 bg-gray-400 rounded-full blur-lg opacity-60" />
          </motion.div>
          {/* Squeal text */}
          <motion.div
            className="absolute -top-8 left-1/2 -translate-x-1/2 text-yellow-400 font-bold text-xs whitespace-nowrap"
            animate={{ scale: [1, 1.1, 1], opacity: [0.8, 1, 0.8] }}
            transition={{ duration: 0.2, repeat: Infinity }}
          >
            🔊 SCREECH!
          </motion.div>
        </motion.div>
      )}

      {/* AFTERBURNER FLAME EFFECT - Shows at 10+ combo when unlocked */}
      {showAfterburner && (
        <motion.div
          className="absolute bottom-14 left-8"
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          {/* F-16 style afterburner flame */}
          <motion.div
            animate={{ 
              scaleX: [1, 1.3, 0.9, 1.2, 1],
              opacity: [1, 0.9, 1, 0.8, 1]
            }}
            transition={{ duration: 0.15, repeat: Infinity }}
            style={{ transformOrigin: 'right center' }}
          >
            {/* Outer flame - blue/purple */}
            <div className="relative">
              <motion.div
                className="absolute -left-16 top-1/2 -translate-y-1/2"
                animate={{ width: ['60px', '80px', '55px', '75px'] }}
                transition={{ duration: 0.1, repeat: Infinity }}
              >
                <svg viewBox="0 0 80 30" className="w-20 h-8">
                  <defs>
                    <linearGradient id="flameGradient" x1="100%" y1="50%" x2="0%" y2="50%">
                      <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.9" />
                      <stop offset="40%" stopColor="#8B5CF6" stopOpacity="0.8" />
                      <stop offset="70%" stopColor="#F97316" stopOpacity="0.9" />
                      <stop offset="100%" stopColor="#FBBF24" stopOpacity="1" />
                    </linearGradient>
                  </defs>
                  <ellipse cx="60" cy="15" rx="55" ry="12" fill="url(#flameGradient)" />
                </svg>
              </motion.div>
              {/* Inner hot core */}
              <motion.div
                className="absolute -left-10 top-1/2 -translate-y-1/2 w-10 h-4 bg-white rounded-full blur-sm"
                animate={{ opacity: [0.9, 1, 0.9], scaleX: [1, 1.2, 1] }}
                transition={{ duration: 0.08, repeat: Infinity }}
                style={{ boxShadow: '0 0 20px #FCD34D, 0 0 40px #F97316' }}
              />
            </div>
          </motion.div>
          {/* Flame particles */}
          <motion.div
            className="absolute -left-20 top-0"
            animate={{ x: [-20, -60], opacity: [1, 0] }}
            transition={{ duration: 0.3, repeat: Infinity }}
          >
            <div className="w-3 h-3 bg-orange-400 rounded-full blur-sm" />
          </motion.div>
          <motion.div
            className="absolute -left-16 top-2"
            animate={{ x: [-10, -50], opacity: [1, 0] }}
            transition={{ duration: 0.25, repeat: Infinity, delay: 0.1 }}
          >
            <div className="w-2 h-2 bg-yellow-300 rounded-full blur-sm" />
          </motion.div>
        </motion.div>
      )}
      
      {/* Jeep with Duck */}
      <motion.div
        className="absolute bottom-12 left-1/2 -translate-x-1/2"
        animate={{ 
          y: isPressed ? [0, -15, 0] : [0, -3, 0, -2, 0],
          rotate: isPressed ? [0, -2, 2, 0] : [0, -0.5, 0.5, 0]
        }}
        transition={{ 
          duration: isPressed ? 0.15 : 0.4, 
          repeat: Infinity,
          ease: 'easeInOut'
        }}
      >
        <svg 
          width={140 * scale} 
          height={100 * scale} 
          viewBox="0 0 140 100"
        >
          {/* Jeep body */}
          <rect x="20" y="45" width="100" height="35" rx="5" fill="#2D5A27" />
          <rect x="25" y="35" width="90" height="15" rx="3" fill="#2D5A27" />
          
          {/* Windshield frame */}
          <rect x="70" y="25" width="40" height="25" rx="2" fill="#1a3d18" />
          <rect x="73" y="28" width="34" height="19" rx="1" fill="#87CEEB" opacity="0.6" />
          
          {/* Jeep front grille */}
          <rect x="105" y="50" width="15" height="25" rx="2" fill="#1a3d18" />
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x="107" y={52 + i * 4} width="11" height="2" rx="1" fill="#374151" />
          ))}
          
          {/* Headlights */}
          <circle cx="115" cy="55" r="4" fill="#FCD34D" />
          <circle cx="115" cy="68" r="4" fill="#FCD34D" />
          
          {/* Duck driver */}
          <g transform="translate(55, 15)">
            {/* Duck body in seat */}
            <ellipse cx="20" cy="35" rx="15" ry="12" fill="#FFD93D" />
            
            {/* Duck head */}
            <circle cx="22" cy="18" r="14" fill="#FFD93D" />
            
            {/* Duck eye */}
            <ellipse cx="28" cy="15" rx="4" ry="5" fill="white" />
            <ellipse cx="29" cy="16" rx="2.5" ry="3" fill="#1a1a1a" />
            <circle cx="30" cy="14" r="1" fill="white" />
            
            {/* Duck beak */}
            <ellipse cx="38" cy="22" rx="8" ry="4" fill="#FF6B35" />
            <path d="M30 22 Q38 25 46 22" stroke="#E55A1C" strokeWidth="1" fill="none" />
            
            {/* Wing on steering wheel */}
            <ellipse cx="35" cy="38" rx="8" ry="5" fill="#FFD93D" transform="rotate(-20 35 38)" />
            
            {/* Sunglasses */}
            <rect x="22" y="12" width="14" height="6" rx="2" fill="#1a1a1a" />
            <rect x="18" y="14" width="4" height="2" fill="#1a1a1a" />
          </g>
          
          {/* Steering wheel */}
          <circle cx="75" cy="52" r="8" fill="none" stroke="#374151" strokeWidth="2" />
          
          {/* Wheels */}
          <g>
            {/* Back wheel */}
            <circle cx="40" cy="80" r="14" fill="#1F2937" />
            <circle cx="40" cy="80" r="10" fill="#374151" />
            <circle cx="40" cy="80" r="4" fill="#6B7280" />
            {/* Wheel spin animation */}
            <motion.g
              animate={{ rotate: 360 }}
              transition={{ duration: 0.3, repeat: Infinity, ease: 'linear' }}
              style={{ transformOrigin: '40px 80px' }}
            >
              {[0, 60, 120, 180, 240, 300].map((angle) => (
                <line 
                  key={angle}
                  x1="40" y1="80" 
                  x2={40 + 8 * Math.cos(angle * Math.PI / 180)} 
                  y2={80 + 8 * Math.sin(angle * Math.PI / 180)}
                  stroke="#6B7280" 
                  strokeWidth="1.5"
                />
              ))}
            </motion.g>
            
            {/* Front wheel */}
            <circle cx="100" cy="80" r="14" fill="#1F2937" />
            <circle cx="100" cy="80" r="10" fill="#374151" />
            <circle cx="100" cy="80" r="4" fill="#6B7280" />
            <motion.g
              animate={{ rotate: 360 }}
              transition={{ duration: 0.3, repeat: Infinity, ease: 'linear' }}
              style={{ transformOrigin: '100px 80px' }}
            >
              {[0, 60, 120, 180, 240, 300].map((angle) => (
                <line 
                  key={angle}
                  x1="100" y1="80" 
                  x2={100 + 8 * Math.cos(angle * Math.PI / 180)} 
                  y2={80 + 8 * Math.sin(angle * Math.PI / 180)}
                  stroke="#6B7280" 
                  strokeWidth="1.5"
                />
              ))}
            </motion.g>
          </g>
          
          {/* Roll cage / roof bars */}
          <rect x="28" y="20" width="4" height="30" fill="#1a3d18" />
          <rect x="65" y="20" width="4" height="15" fill="#1a3d18" />
          <rect x="28" y="18" width="45" height="4" fill="#1a3d18" />
        </svg>
      </motion.div>
      
      {/* Speed lines */}
      <motion.div
        className="absolute left-0 top-1/2 flex flex-col gap-4"
        animate={{ x: [-20, -100], opacity: [0.8, 0] }}
        transition={{ duration: 0.4, repeat: Infinity, ease: 'linear' }}
      >
        <div className="w-16 h-0.5 bg-white rounded-full" />
        <div className="w-12 h-0.5 bg-white rounded-full ml-4" />
        <div className="w-20 h-0.5 bg-white rounded-full" />
      </motion.div>
      
      {/* Small bushes on far roadside edges - not blocking view */}
      <motion.div
        className="absolute bottom-[88px] right-0 flex gap-40"
        animate={{ x: [200, -100] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
      >
        {[0, 1, 2].map((i) => (
          <div key={i} className="w-4 h-3 bg-green-700 rounded-full opacity-60" />
        ))}
      </motion.div>
      
      {/* Opposite side bushes */}
      <motion.div
        className="absolute bottom-[88px] left-0 flex gap-48"
        animate={{ x: [150, -150] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'linear' }}
      >
        {[0, 1].map((i) => (
          <div key={i} className="w-3 h-2 bg-green-600 rounded-full opacity-50" />
        ))}
      </motion.div>
    </div>
  );
}

export default DuckJeepScene;
