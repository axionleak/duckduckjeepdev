// Duck Duck Jeep - Sound Settings Component

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Volume2, VolumeX } from 'lucide-react';
import { soundManager, playSound } from '../utils/soundManager';

interface SoundSettingsProps {
  compact?: boolean;
}

export function SoundSettings({ compact = false }: SoundSettingsProps) {
  const [muted, setMuted] = useState(soundManager.isMuted());
  const [volume, setVolume] = useState(soundManager.getVolume());

  const handleToggleMute = () => {
    const newMuted = soundManager.toggleMute();
    setMuted(newMuted);
    if (!newMuted) {
      playSound('click');
    }
  };

  const handleVolumeChange = (newVolume: number) => {
    soundManager.setVolume(newVolume);
    setVolume(newVolume);
    playSound('click');
  };

  if (compact) {
    return (
      <motion.button
        whileTap={{ scale: 0.95 }}
        onClick={handleToggleMute}
        className={`p-2 rounded-full ${muted ? 'bg-gray-500' : 'bg-white/20'}`}
      >
        {muted ? (
          <VolumeX className="w-5 h-5 text-white" />
        ) : (
          <Volume2 className="w-5 h-5 text-white" />
        )}
      </motion.button>
    );
  }

  return (
    <div className="bg-white/10 rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold text-white flex items-center gap-2">
          <Volume2 className="w-5 h-5" />
          Sound Settings
        </h3>
        
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={handleToggleMute}
          className={`px-4 py-2 rounded-full font-bold ${
            muted 
              ? 'bg-gray-500 text-white' 
              : 'bg-green-500 text-white'
          }`}
        >
          {muted ? '🔇 Muted' : '🔊 On'}
        </motion.button>
      </div>
      
      {!muted && (
        <div className="flex items-center gap-3">
          <VolumeX className="w-4 h-4 text-white/50" />
          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={volume}
            onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
            className="flex-1 h-2 bg-white/20 rounded-lg appearance-none cursor-pointer"
            style={{
              background: `linear-gradient(to right, #FFD700 ${volume * 100}%, rgba(255,255,255,0.2) ${volume * 100}%)`
            }}
          />
          <Volume2 className="w-4 h-4 text-white/50" />
        </div>
      )}
    </div>
  );
}

export default SoundSettings;
