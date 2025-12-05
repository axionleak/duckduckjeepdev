// Duck Duck Jeep - Racing Minigame Screen

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { racingApi } from '../api/client';
import { hapticFeedback, hapticNotification } from '../utils/telegram';

interface RacingScreenProps {
  telegramId: string;
}

const TRACKS = [
  { id: 'moab', name: 'Moab Desert', duration: 30000, icon: '🏜️' },
  { id: 'rubicon', name: 'Rubicon Trail', duration: 45000, icon: '🏔️' },
  { id: 'baja', name: 'Baja Circuit', duration: 40000, icon: '🌵' },
  { id: 'arctic', name: 'Arctic Tundra', duration: 35000, icon: '❄️' },
  { id: 'jungle', name: 'Jungle Safari', duration: 50000, icon: '🌴' },
];

type RaceState = 'lobby' | 'waiting' | 'countdown' | 'racing' | 'finished';

interface RacePlayer {
  telegramId: string;
  username: string;
  taps: number;
  position: number;
}

export default function RacingScreen({ telegramId }: RacingScreenProps) {
  const [state, setState] = useState<RaceState>('lobby');
  const [selectedTrack, setSelectedTrack] = useState(TRACKS[0]);
  const [raceId, setRaceId] = useState<string | null>(null);
  const [players, setPlayers] = useState<RacePlayer[]>([]);
  const [myTaps, setMyTaps] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [countdown, setCountdown] = useState(3);
  const [results, setResults] = useState<any>(null);
  const [entryFee, setEntryFee] = useState(0);

  // Poll for race status
  useEffect(() => {
    if (!raceId || state === 'lobby' || state === 'finished') return;

    const interval = setInterval(async () => {
      const { data } = await racingApi.status(raceId);
      if (data?.success) {
        setPlayers(data.players);
        setTimeRemaining(data.timeRemaining);

        if (!data.isActive && state === 'racing') {
          // Race ended
          setState('finished');
          setResults(data.race);
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [raceId, state]);

  // Countdown timer
  useEffect(() => {
    if (state !== 'countdown') return;

    if (countdown > 0) {
      const timer = setTimeout(() => {
        setCountdown(countdown - 1);
        hapticFeedback('medium');
      }, 1000);
      return () => clearTimeout(timer);
    } else {
      setState('racing');
      hapticNotification('success');
    }
  }, [state, countdown]);

  const createRace = async () => {
    hapticFeedback('medium');
    const { data } = await racingApi.create(telegramId, selectedTrack.id, entryFee);
    
    if (data?.success) {
      setRaceId(data.raceId);
      setState('waiting');
    }
  };

  const joinRace = async (joinRaceId: string) => {
    hapticFeedback('medium');
    const { data } = await racingApi.join(telegramId, joinRaceId);
    
    if (data?.success) {
      setRaceId(joinRaceId);
      setCountdown(3);
      setState('countdown');
    }
  };

  const handleTap = useCallback(async () => {
    if (state !== 'racing' || !raceId) return;

    hapticFeedback('light');
    setMyTaps((prev) => prev + 1);

    // Send tap to server (debounced)
    await racingApi.tap(telegramId, raceId, 1);
  }, [state, raceId, telegramId]);

  const formatTime = (ms: number) => {
    const seconds = Math.ceil(ms / 1000);
    return `${seconds}s`;
  };

  // Lobby View
  if (state === 'lobby') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-900 to-gray-800 p-4">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-white">🏎️ Racing</h1>
          <p className="text-gray-400">Compete in tap races to win QUACK!</p>
        </div>

        {/* Track Selection */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-white mb-3">Select Track</h2>
          <div className="space-y-2">
            {TRACKS.map((track) => (
              <button
                key={track.id}
                onClick={() => setSelectedTrack(track)}
                className={`w-full p-4 rounded-xl flex items-center justify-between transition-all ${
                  selectedTrack.id === track.id
                    ? 'bg-yellow-500 text-black'
                    : 'bg-gray-700 text-white'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{track.icon}</span>
                  <div className="text-left">
                    <p className="font-semibold">{track.name}</p>
                    <p className="text-sm opacity-70">
                      {track.duration / 1000}s race
                    </p>
                  </div>
                </div>
                {selectedTrack.id === track.id && <span>✓</span>}
              </button>
            ))}
          </div>
        </div>

        {/* Entry Fee */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-white mb-3">Entry Fee</h2>
          <div className="flex gap-2">
            {[0, 100, 500, 1000].map((fee) => (
              <button
                key={fee}
                onClick={() => setEntryFee(fee)}
                className={`flex-1 py-3 rounded-xl font-semibold transition-all ${
                  entryFee === fee
                    ? 'bg-green-500 text-black'
                    : 'bg-gray-700 text-white'
                }`}
              >
                {fee === 0 ? 'Free' : `${fee} 🪙`}
              </button>
            ))}
          </div>
        </div>

        {/* Create Race Button */}
        <button
          onClick={createRace}
          className="w-full py-4 bg-gradient-to-r from-yellow-500 to-orange-500 text-black font-bold text-lg rounded-xl hover:scale-105 active:scale-95 transition-transform"
        >
          🏁 Create Race
        </button>

        {/* Join Race Section */}
        <div className="mt-8">
          <h2 className="text-lg font-semibold text-white mb-3">Or Join a Race</h2>
          <input
            type="text"
            placeholder="Enter Race ID"
            className="w-full p-4 bg-gray-700 rounded-xl text-white placeholder-gray-400 mb-3"
            onChange={(e) => e.target.value.length === 8 && joinRace(e.target.value)}
          />
        </div>
      </div>
    );
  }

  // Waiting for Players
  if (state === 'waiting') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-900 to-gray-800 p-4 flex flex-col items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4 animate-bounce">⏳</div>
          <h2 className="text-xl font-bold text-white mb-2">Waiting for Players</h2>
          <p className="text-gray-400 mb-4">Share this code:</p>
          <div className="bg-gray-700 rounded-xl p-4 mb-6">
            <p className="text-2xl font-mono text-yellow-400">{raceId}</p>
          </div>
          <p className="text-gray-400">
            {players.length}/4 players joined
          </p>
          <button
            onClick={() => {
              setCountdown(3);
              setState('countdown');
            }}
            className="mt-6 px-8 py-3 bg-green-500 text-black font-bold rounded-xl"
          >
            Start Now ({players.length} players)
          </button>
        </div>
      </div>
    );
  }

  // Countdown
  if (state === 'countdown') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-900 to-gray-800 flex items-center justify-center">
        <motion.div
          key={countdown}
          initial={{ scale: 2, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0, opacity: 0 }}
          className="text-8xl font-bold text-yellow-400"
        >
          {countdown === 0 ? 'GO!' : countdown}
        </motion.div>
      </div>
    );
  }

  // Racing
  if (state === 'racing') {
    const sortedPlayers = [...players].sort((a, b) => b.taps - a.taps);
    const myPosition = sortedPlayers.findIndex(p => p.telegramId === telegramId) + 1;

    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-900 to-gray-800 p-4">
        {/* Timer */}
        <div className="text-center mb-4">
          <p className="text-4xl font-bold text-yellow-400">
            {formatTime(timeRemaining)}
          </p>
          <p className="text-gray-400">{selectedTrack.name}</p>
        </div>

        {/* Leaderboard */}
        <div className="bg-gray-800 rounded-xl p-3 mb-4">
          {sortedPlayers.map((player, i) => (
            <div
              key={player.telegramId}
              className={`flex items-center justify-between py-2 px-3 rounded-lg mb-1 ${
                player.telegramId === telegramId ? 'bg-yellow-500/20' : ''
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold text-gray-400">
                  {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`}
                </span>
                <span className="text-white">
                  {player.telegramId === telegramId ? 'You' : player.username}
                </span>
              </div>
              <span className="text-yellow-400 font-bold">{player.taps}</span>
            </div>
          ))}
        </div>

        {/* Your Stats */}
        <div className="text-center mb-4">
          <p className="text-gray-400">Your Position</p>
          <p className="text-3xl font-bold text-white">#{myPosition}</p>
          <p className="text-2xl text-yellow-400">{myTaps} taps</p>
        </div>

        {/* Tap Button */}
        <motion.button
          onTap={handleTap}
          whileTap={{ scale: 0.95 }}
          className="w-full h-48 bg-gradient-to-br from-yellow-500 to-orange-500 rounded-2xl flex items-center justify-center"
        >
          <div className="text-center">
            <p className="text-6xl">🏎️</p>
            <p className="text-2xl font-bold text-black mt-2">TAP!</p>
          </div>
        </motion.button>
      </div>
    );
  }

  // Finished
  if (state === 'finished' && results) {
    const myResult = players.find(p => p.telegramId === telegramId);
    const myPosition = [...players].sort((a, b) => b.taps - a.taps)
      .findIndex(p => p.telegramId === telegramId) + 1;

    // Prize distribution
    const prizes = [entryFee * 4 * 0.5, entryFee * 4 * 0.3, entryFee * 4 * 0.15, 0];
    const myPrize = entryFee > 0 ? prizes[myPosition - 1] || 0 : 0;

    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-900 to-gray-800 p-4 flex flex-col items-center justify-center">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="text-center"
        >
          <p className="text-6xl mb-4">
            {myPosition === 1 ? '🏆' : myPosition === 2 ? '🥈' : myPosition === 3 ? '🥉' : '🏁'}
          </p>
          <h2 className="text-2xl font-bold text-white mb-2">
            {myPosition === 1 ? 'You Won!' : `${myPosition}${myPosition === 2 ? 'nd' : myPosition === 3 ? 'rd' : 'th'} Place!`}
          </h2>
          <p className="text-gray-400 mb-4">{myResult?.taps || myTaps} total taps</p>

          {myPrize > 0 && (
            <div className="bg-yellow-500/20 rounded-xl p-4 mb-6">
              <p className="text-gray-300">You won</p>
              <p className="text-3xl font-bold text-yellow-400">+{myPrize} QUACK!</p>
            </div>
          )}

          <button
            onClick={() => {
              setState('lobby');
              setRaceId(null);
              setMyTaps(0);
              setPlayers([]);
              setResults(null);
            }}
            className="px-8 py-3 bg-gradient-to-r from-yellow-500 to-orange-500 text-black font-bold rounded-xl"
          >
            Race Again
          </button>
        </motion.div>
      </div>
    );
  }

  return null;
}
