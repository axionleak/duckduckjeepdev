// Duck Duck Jeep - TON Betting Tap Racing Screen 🏎️💰

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { hapticFeedback, hapticNotification } from '../utils/telegram';

const API_URL = import.meta.env.VITE_API_URL || 'https://duckduckjeep-api-8e2278289f0b.herokuapp.com';

interface TonRacingScreenProps {
  telegramId: string;
  username?: string;
  onNavigate?: (tab: string) => void;
}

// Entry fee tiers in TON
const ENTRY_FEES = [0.1, 0.5, 1, 2, 5];

interface Lobby {
  lobbyId: string;
  entryFeeTon: number;
  players: Player[];
  playerCount: number;
  readyCount: number;
  status: 'waiting' | 'countdown' | 'racing' | 'finished';
  minPlayers: number;
  maxPlayers: number;
  readyThreshold: number;
  countdownStartedAt?: number;
  raceStartedAt?: number;
  raceEndsAt?: number;
  potAmountTon: number;
  estimatedPrize?: number;
}

interface Player {
  telegramId: string;
  username?: string;
  isReady: boolean;
  taps: number;
  position?: number;
  prizeTon?: number;
  mysteryBoxWon?: boolean;
}

interface RaceResult {
  position: number;
  prizeTon: number;
  mysteryBoxWon: boolean;
  totalTaps: number;
  winner: Player;
  topThree: Player[];
}

type ScreenState = 'fee-select' | 'lobby' | 'countdown' | 'racing' | 'results';

export default function TonRacingScreen({ telegramId, username, onNavigate }: TonRacingScreenProps) {
  const [screenState, setScreenState] = useState<ScreenState>('fee-select');
  const [selectedFee, setSelectedFee] = useState<number>(0.1);
  const [lobby, setLobby] = useState<Lobby | null>(null);
  const [myTaps, setMyTaps] = useState(0);
  const [countdown, setCountdown] = useState(10);
  const [timeRemaining, setTimeRemaining] = useState(30);
  const [result, setResult] = useState<RaceResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [paymentAddress, setPaymentAddress] = useState('');
  const [totalPot, setTotalPot] = useState(0);
  
  const pollInterval = useRef<ReturnType<typeof setInterval> | null>(null);
  const countdownInterval = useRef<ReturnType<typeof setInterval> | null>(null);
  const raceInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  // Clear all intervals on unmount
  useEffect(() => {
    return () => {
      if (pollInterval.current) clearInterval(pollInterval.current);
      if (countdownInterval.current) clearInterval(countdownInterval.current);
      if (raceInterval.current) clearInterval(raceInterval.current);
    };
  }, []);

  // Start payment flow
  const startPayment = async () => {
    hapticFeedback('medium');
    setLoading(true);
    setError(null);
    
    try {
      // Get payment address from backend
      const res = await fetch(`${API_URL}/api/ton-racing/payment-address`);
      const data = await res.json();
      
      if (data.success) {
        setPaymentAddress(data.address);
        setShowPayment(true);
      } else {
        setError(data.error || 'Failed to get payment address');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Join lobby after payment
  const joinLobby = async (paymentHash?: string) => {
    setLoading(true);
    setError(null);
    
    try {
      const res = await fetch(`${API_URL}/api/ton-racing/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          telegramId,
          username: username || `Player${telegramId.slice(-4)}`,
          entryFeeTon: selectedFee,
          paymentTxHash: paymentHash
        })
      });
      
      const data = await res.json();
      
      if (data.success) {
        setLobby(data.lobby);
        setTotalPot(data.lobby.potAmountTon);
        setScreenState('lobby');
        setShowPayment(false);
        startPolling(data.lobby.lobbyId);
        hapticNotification('success');
      } else {
        setError(data.error || 'Failed to join race');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Poll for lobby/race updates
  const startPolling = (lobbyId: string) => {
    if (pollInterval.current) clearInterval(pollInterval.current);
    
    pollInterval.current = setInterval(async () => {
      try {
        const res = await fetch(`${API_URL}/api/ton-racing/status/${lobbyId}?telegramId=${telegramId}`);
        const data = await res.json();
        
        if (data.success) {
          const newLobby = data.lobby;
          setLobby(newLobby);
          setTotalPot(newLobby.potAmountTon);
          
          // Handle state transitions
          if (newLobby.status === 'countdown' && screenState !== 'countdown') {
            setScreenState('countdown');
            startCountdown(newLobby.countdownStartedAt);
          } else if (newLobby.status === 'racing' && screenState !== 'racing') {
            setScreenState('racing');
            startRaceTimer(newLobby.raceEndsAt);
          } else if (newLobby.status === 'finished' && screenState !== 'results') {
            handleRaceEnd(data);
          }
        }
      } catch (err) {
        console.error('Polling error:', err);
      }
    }, 1000);
  };

  // Handle countdown
  const startCountdown = (startedAt?: number) => {
    if (countdownInterval.current) clearInterval(countdownInterval.current);
    
    const updateCountdown = () => {
      const elapsed = Date.now() - (startedAt || Date.now());
      const remaining = Math.max(0, 10 - Math.floor(elapsed / 1000));
      setCountdown(remaining);
      
      if (remaining > 0 && remaining <= 5) {
        hapticFeedback('medium');
      }
      
      if (remaining <= 0) {
        if (countdownInterval.current) clearInterval(countdownInterval.current);
        setScreenState('racing');
        hapticNotification('success');
      }
    };
    
    updateCountdown();
    countdownInterval.current = setInterval(updateCountdown, 100);
  };

  // Handle race timer
  const startRaceTimer = (endsAt?: number) => {
    if (raceInterval.current) clearInterval(raceInterval.current);
    
    const updateTimer = () => {
      const remaining = Math.max(0, (endsAt || Date.now() + 30000) - Date.now());
      setTimeRemaining(Math.ceil(remaining / 1000));
      
      if (remaining <= 0) {
        if (raceInterval.current) clearInterval(raceInterval.current);
      }
    };
    
    updateTimer();
    raceInterval.current = setInterval(updateTimer, 100);
  };

  // Handle race end
  const handleRaceEnd = (data: any) => {
    if (pollInterval.current) clearInterval(pollInterval.current);
    if (raceInterval.current) clearInterval(raceInterval.current);
    
    const me = data.lobby.players.find((p: Player) => p.telegramId === telegramId);
    
    setResult({
      position: me?.position || 0,
      prizeTon: me?.prizeTon || 0,
      mysteryBoxWon: me?.mysteryBoxWon || false,
      totalTaps: me?.taps || myTaps,
      winner: data.lobby.players.find((p: Player) => p.position === 1),
      topThree: data.lobby.players.filter((p: Player) => p.position && p.position <= 3)
    });
    
    setScreenState('results');
    
    if (me?.position === 1) {
      hapticNotification('success');
    } else {
      hapticNotification('warning');
    }
  };

  // Mark as ready
  const markReady = async () => {
    if (!lobby) return;
    hapticFeedback('medium');
    
    try {
      const res = await fetch(`${API_URL}/api/ton-racing/ready`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          telegramId,
          lobbyId: lobby.lobbyId
        })
      });
      
      const data = await res.json();
      if (data.success) {
        setIsReady(true);
        hapticNotification('success');
      }
    } catch (err) {
      console.error('Failed to mark ready:', err);
    }
  };

  // Handle tap during race
  const handleTap = useCallback(async () => {
    if (screenState !== 'racing' || !lobby) return;
    
    hapticFeedback('light');
    setMyTaps(prev => prev + 1);
    
    try {
      await fetch(`${API_URL}/api/ton-racing/tap`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          telegramId,
          lobbyId: lobby.lobbyId,
          taps: 1
        })
      });
    } catch (err) {
      // Silent fail - tap count will sync from server
    }
  }, [screenState, lobby, telegramId]);

  // Reset and go back to fee selection
  const reset = () => {
    setScreenState('fee-select');
    setLobby(null);
    setMyTaps(0);
    setResult(null);
    setIsReady(false);
    setError(null);
    if (pollInterval.current) clearInterval(pollInterval.current);
  };

  // FEE SELECTION SCREEN
  if (screenState === 'fee-select') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 p-4">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">🏎️💎</div>
          <h1 className="text-2xl font-bold text-white mb-2">TON Racing</h1>
          <p className="text-gray-400 text-sm">
            Bet TON • Race 10+ Players • Win Big!
          </p>
          {onNavigate && (
            <button
              onClick={() => onNavigate('race-history')}
              className="mt-3 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white text-sm rounded-lg transition-colors"
            >
              📊 View My Race History
            </button>
          )}
        </div>

        {/* Rules Card */}
        <div className="bg-slate-800/60 rounded-2xl p-4 mb-6 border border-slate-700">
          <h3 className="text-yellow-400 font-semibold mb-3">📋 How It Works</h3>
          <ul className="space-y-2 text-gray-300 text-sm">
            <li>• Pick a stake level - all racers bet the same</li>
            <li>• Minimum 10 players to start (80% must ready up)</li>
            <li>• 30-second tap race - most taps wins!</li>
            <li>• Winner takes 50% of the pot in TON</li>
            <li>• 30% goes to Wildlife Conservation 🦆</li>
            <li>• Top 3 get a Mystery Box 🎁</li>
          </ul>
        </div>

        {/* Entry Fee Selection */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-white mb-3">Select Your Stake</h2>
          <div className="grid grid-cols-5 gap-2">
            {ENTRY_FEES.map((fee) => (
              <button
                key={fee}
                onClick={() => {
                  setSelectedFee(fee);
                  hapticFeedback('light');
                }}
                className={`py-4 rounded-xl font-bold text-sm transition-all ${
                  selectedFee === fee
                    ? 'bg-gradient-to-br from-blue-500 to-cyan-500 text-white scale-105 shadow-lg shadow-blue-500/30'
                    : 'bg-slate-700 text-gray-300 hover:bg-slate-600'
                }`}
              >
                <div className="text-lg">{fee}</div>
                <div className="text-xs opacity-70">TON</div>
              </button>
            ))}
          </div>
        </div>

        {/* Potential Winnings */}
        <div className="bg-gradient-to-r from-green-900/50 to-emerald-900/50 rounded-2xl p-4 mb-6 border border-green-700/50">
          <div className="text-center">
            <p className="text-gray-400 text-sm">Potential Prize (10 players)</p>
            <p className="text-3xl font-bold text-green-400">
              {(selectedFee * 10 * 0.6).toFixed(2)} TON
            </p>
            <p className="text-gray-500 text-xs mt-1">
              More players = bigger pot! 💰
            </p>
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="bg-red-500/20 border border-red-500/50 rounded-xl p-3 mb-4">
            <p className="text-red-400 text-sm text-center">{error}</p>
          </div>
        )}

        {/* Join Button */}
        <button
          onClick={startPayment}
          disabled={loading}
          className={`w-full py-4 rounded-xl font-bold text-lg transition-all ${
            loading
              ? 'bg-gray-600 text-gray-400'
              : 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white hover:scale-[1.02] active:scale-[0.98]'
          }`}
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <span className="animate-spin">⏳</span> Loading...
            </span>
          ) : (
            <>💎 Pay {selectedFee} TON & Join Race</>
          )}
        </button>

        {/* TON Payment Modal */}
        <AnimatePresence>
          {showPayment && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
              onClick={() => setShowPayment(false)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-slate-800 rounded-2xl p-6 max-w-sm w-full border border-slate-600"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="text-center mb-6">
                  <div className="text-4xl mb-3">💎</div>
                  <h3 className="text-xl font-bold text-white">Send TON</h3>
                  <p className="text-gray-400 text-sm mt-2">
                    Send exactly {selectedFee} TON to join the race
                  </p>
                </div>

                <div className="bg-slate-900 rounded-xl p-4 mb-4">
                  <p className="text-gray-400 text-xs mb-1">Send to:</p>
                  <p className="text-white font-mono text-sm break-all">
                    {paymentAddress}
                  </p>
                </div>

                <div className="bg-green-500/20 rounded-xl p-3 mb-4">
                  <p className="text-green-400 text-sm text-center">
                    ✅ LIVE on TON Mainnet! Real TON prizes! 💎
                  </p>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => setShowPayment(false)}
                    className="flex-1 py-3 bg-slate-700 text-white rounded-xl font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => joinLobby()}
                    className="flex-1 py-3 bg-blue-500 text-white rounded-xl font-semibold"
                  >
                    I Sent It ✓
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // LOBBY SCREEN
  if (screenState === 'lobby' && lobby) {
    const readyPercentage = lobby.playerCount > 0 
      ? Math.round((lobby.readyCount / lobby.playerCount) * 100)
      : 0;
    const playersNeeded = Math.max(0, lobby.minPlayers - lobby.playerCount);
    
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 p-4">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="text-4xl mb-2">🏁</div>
          <h1 className="text-xl font-bold text-white">Race Lobby</h1>
          <p className="text-blue-400 font-semibold">{lobby.entryFeeTon} TON Entry</p>
        </div>

        {/* Pot Display */}
        <div className="bg-gradient-to-r from-yellow-900/50 to-orange-900/50 rounded-2xl p-4 mb-4 border border-yellow-600/30">
          <div className="text-center">
            <p className="text-gray-400 text-sm">Current Pot</p>
            <p className="text-4xl font-bold text-yellow-400">{totalPot.toFixed(2)} TON</p>
            <p className="text-green-400 text-sm mt-1">
              Winner gets: {(totalPot * 0.6).toFixed(2)} TON
            </p>
          </div>
        </div>

        {/* Players Status */}
        <div className="bg-slate-800/60 rounded-2xl p-4 mb-4 border border-slate-700">
          <div className="flex justify-between items-center mb-3">
            <span className="text-gray-400">Players</span>
            <span className="text-white font-bold">
              {lobby.playerCount} / {lobby.minPlayers}+
            </span>
          </div>
          
          {/* Progress to minimum */}
          <div className="h-3 bg-slate-700 rounded-full overflow-hidden mb-3">
            <motion.div
              className="h-full bg-gradient-to-r from-blue-500 to-cyan-500"
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, (lobby.playerCount / lobby.minPlayers) * 100)}%` }}
            />
          </div>
          
          {playersNeeded > 0 ? (
            <p className="text-yellow-400 text-sm text-center">
              Need {playersNeeded} more players to start!
            </p>
          ) : (
            <p className="text-green-400 text-sm text-center">
              ✓ Minimum players reached! Ready up!
            </p>
          )}
        </div>

        {/* Ready Status */}
        <div className="bg-slate-800/60 rounded-2xl p-4 mb-4 border border-slate-700">
          <div className="flex justify-between items-center mb-3">
            <span className="text-gray-400">Ready</span>
            <span className="text-white font-bold">{readyPercentage}% / 80%</span>
          </div>
          
          <div className="h-3 bg-slate-700 rounded-full overflow-hidden">
            <motion.div
              className={`h-full ${readyPercentage >= 80 ? 'bg-green-500' : 'bg-orange-500'}`}
              animate={{ width: `${readyPercentage}%` }}
            />
          </div>
        </div>

        {/* Player List */}
        <div className="bg-slate-800/60 rounded-2xl p-4 mb-4 border border-slate-700 max-h-40 overflow-y-auto">
          <h3 className="text-gray-400 text-sm mb-2">Players</h3>
          <div className="space-y-2">
            {lobby.players.slice(0, 10).map((player) => (
              <div 
                key={player.telegramId}
                className={`flex items-center justify-between py-1 px-2 rounded-lg ${
                  player.telegramId === telegramId ? 'bg-blue-500/20' : ''
                }`}
              >
                <span className="text-white text-sm">
                  {player.telegramId === telegramId ? '👤 You' : player.username || 'Racer'}
                </span>
                <span className={`text-sm ${player.isReady ? 'text-green-400' : 'text-gray-500'}`}>
                  {player.isReady ? '✓ Ready' : 'Waiting...'}
                </span>
              </div>
            ))}
            {lobby.playerCount > 10 && (
              <p className="text-gray-500 text-sm text-center">
                +{lobby.playerCount - 10} more players
              </p>
            )}
          </div>
        </div>

        {/* Ready Button */}
        {!isReady ? (
          <button
            onClick={markReady}
            disabled={playersNeeded > 0}
            className={`w-full py-4 rounded-xl font-bold text-lg transition-all ${
              playersNeeded > 0
                ? 'bg-gray-600 text-gray-400'
                : 'bg-gradient-to-r from-green-500 to-emerald-500 text-white hover:scale-[1.02] active:scale-[0.98] animate-pulse'
            }`}
          >
            {playersNeeded > 0 ? 'Waiting for more players...' : '✓ Ready Up!'}
          </button>
        ) : (
          <div className="text-center py-4">
            <p className="text-green-400 font-semibold mb-2">✓ You're Ready!</p>
            <p className="text-gray-400 text-sm">Waiting for others ({readyPercentage}% ready)...</p>
          </div>
        )}

        {/* Leave Button */}
        <button
          onClick={reset}
          className="w-full mt-3 py-3 bg-slate-700 text-gray-400 rounded-xl font-semibold"
        >
          Leave Lobby
        </button>
      </div>
    );
  }

  // COUNTDOWN SCREEN
  if (screenState === 'countdown') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <motion.div
          className="text-center"
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
        >
          <p className="text-gray-400 text-lg mb-4">Race starting in...</p>
          <motion.div
            key={countdown}
            initial={{ scale: 1.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.5, opacity: 0 }}
            className={`text-9xl font-bold ${
              countdown <= 3 ? 'text-red-400' : 'text-yellow-400'
            }`}
          >
            {countdown}
          </motion.div>
          <p className="text-gray-400 mt-4">Get your fingers ready! 👆</p>
        </motion.div>
      </div>
    );
  }

  // RACING SCREEN
  if (screenState === 'racing' && lobby) {
    const sortedPlayers = [...lobby.players].sort((a, b) => b.taps - a.taps);
    const myPosition = sortedPlayers.findIndex(p => p.telegramId === telegramId) + 1;
    const leader = sortedPlayers[0];

    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 p-4">
        {/* Timer */}
        <div className="text-center mb-4">
          <p className={`text-5xl font-bold ${
            timeRemaining <= 5 ? 'text-red-400 animate-pulse' : 'text-yellow-400'
          }`}>
            {timeRemaining}s
          </p>
          <p className="text-gray-400">TAP FAST!</p>
        </div>

        {/* Position & Taps */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="bg-slate-800/60 rounded-xl p-3 text-center border border-slate-700">
            <p className="text-gray-400 text-sm">Your Position</p>
            <p className="text-3xl font-bold text-white">
              {myPosition === 1 ? '🥇' : myPosition === 2 ? '🥈' : myPosition === 3 ? '🥉' : `#${myPosition}`}
            </p>
          </div>
          <div className="bg-slate-800/60 rounded-xl p-3 text-center border border-slate-700">
            <p className="text-gray-400 text-sm">Your Taps</p>
            <p className="text-3xl font-bold text-cyan-400">{myTaps}</p>
          </div>
        </div>

        {/* Leader Info */}
        {leader && leader.telegramId !== telegramId && (
          <div className="bg-yellow-500/10 rounded-xl p-3 mb-4 border border-yellow-500/30">
            <div className="flex justify-between items-center">
              <span className="text-yellow-400">🏆 Leader: {leader.username || 'Racer'}</span>
              <span className="text-white font-bold">{leader.taps} taps</span>
            </div>
            {myPosition > 1 && (
              <p className="text-gray-400 text-sm mt-1">
                You need {leader.taps - myTaps + 1} more taps to take the lead!
              </p>
            )}
          </div>
        )}

        {/* Top 5 */}
        <div className="bg-slate-800/60 rounded-xl p-3 mb-4 border border-slate-700">
          {sortedPlayers.slice(0, 5).map((player, i) => (
            <div 
              key={player.telegramId}
              className={`flex items-center justify-between py-2 ${
                player.telegramId === telegramId ? 'text-cyan-400 font-bold' : 'text-gray-300'
              }`}
            >
              <span>
                {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`}{' '}
                {player.telegramId === telegramId ? 'YOU' : player.username || 'Racer'}
              </span>
              <span className="font-mono">{player.taps}</span>
            </div>
          ))}
        </div>

        {/* TAP BUTTON */}
        <motion.button
          onTap={handleTap}
          whileTap={{ scale: 0.95 }}
          className="w-full h-52 bg-gradient-to-br from-blue-500 via-cyan-500 to-blue-600 rounded-2xl flex flex-col items-center justify-center shadow-xl shadow-blue-500/30"
        >
          <span className="text-7xl mb-2">👆</span>
          <span className="text-2xl font-bold text-white">TAP!</span>
        </motion.button>
      </div>
    );
  }

  // RESULTS SCREEN
  if (screenState === 'results' && result) {
    const isWinner = result.position === 1;
    const isTopThree = result.position <= 3;

    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 p-4 flex flex-col">
        {/* Winner Celebration */}
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center mb-6 pt-8"
        >
          <div className="text-7xl mb-4">
            {isWinner ? '🏆' : isTopThree ? '🎉' : '🏁'}
          </div>
          <h1 className={`text-3xl font-bold ${
            isWinner ? 'text-yellow-400' : isTopThree ? 'text-cyan-400' : 'text-white'
          }`}>
            {isWinner ? 'YOU WON!' : isTopThree ? `${result.position}${result.position === 2 ? 'nd' : 'rd'} Place!` : `#${result.position} Finish`}
          </h1>
          <p className="text-gray-400 mt-2">{result.totalTaps} total taps</p>
        </motion.div>

        {/* Prize */}
        {result.prizeTon > 0 && (
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="bg-gradient-to-r from-green-900/50 to-emerald-900/50 rounded-2xl p-6 mb-4 border border-green-500/30 text-center"
          >
            <p className="text-gray-400 mb-1">You Won</p>
            <p className="text-4xl font-bold text-green-400">
              +{result.prizeTon.toFixed(2)} TON
            </p>
            <p className="text-gray-500 text-sm mt-2">
              Will be sent to your TON wallet shortly 💎
            </p>
          </motion.div>
        )}

        {/* Mystery Box */}
        {result.mysteryBoxWon && (
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="bg-gradient-to-r from-purple-900/50 to-pink-900/50 rounded-2xl p-6 mb-4 border border-purple-500/30 text-center"
          >
            <div className="text-5xl mb-2">🎁</div>
            <p className="text-lg font-bold text-purple-400">Mystery Box Won!</p>
            <p className="text-gray-400 text-sm">Check your Mystery Boxes to open it!</p>
          </motion.div>
        )}

        {/* Podium */}
        <div className="bg-slate-800/60 rounded-2xl p-4 mb-6 border border-slate-700">
          <h3 className="text-gray-400 text-sm mb-3 text-center">Podium</h3>
          <div className="flex justify-center items-end gap-3">
            {/* 2nd Place */}
            {result.topThree[1] && (
              <div className="text-center">
                <div className="text-3xl mb-1">🥈</div>
                <div className="bg-slate-700 w-20 h-16 rounded-t-lg flex items-center justify-center">
                  <span className="text-gray-300 text-sm">
                    {result.topThree[1].username?.slice(0, 6) || 'Racer'}
                  </span>
                </div>
              </div>
            )}
            {/* 1st Place */}
            {result.topThree[0] && (
              <div className="text-center">
                <div className="text-4xl mb-1">🥇</div>
                <div className="bg-yellow-500/30 w-24 h-24 rounded-t-lg flex items-center justify-center border-t-4 border-yellow-500">
                  <span className="text-yellow-400 font-bold text-sm">
                    {result.topThree[0].telegramId === telegramId ? 'YOU!' : result.topThree[0].username?.slice(0, 6) || 'Racer'}
                  </span>
                </div>
              </div>
            )}
            {/* 3rd Place */}
            {result.topThree[2] && (
              <div className="text-center">
                <div className="text-2xl mb-1">🥉</div>
                <div className="bg-slate-700 w-20 h-12 rounded-t-lg flex items-center justify-center">
                  <span className="text-gray-300 text-sm">
                    {result.topThree[2].username?.slice(0, 6) || 'Racer'}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Race Again */}
        <div className="mt-auto">
          <button
            onClick={reset}
            className="w-full py-4 bg-gradient-to-r from-blue-500 to-cyan-500 text-white font-bold text-lg rounded-xl"
          >
            🏎️ Race Again
          </button>
        </div>
      </div>
    );
  }

  return null;
}
