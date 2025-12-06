// Duck Duck Jeep - Duck Lottery Screen
// Minimum 50 players to start, no maximum
// 50/30/20 split: Winner / Conservation / Business

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '../store/gameStore';
import { Users, Trophy, Ticket, Gift, Loader2, Crown, TrendingUp, History } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'https://duckduckjeep-api-8e2278289f0b.herokuapp.com';

interface LotteryRound {
  id: number;
  totalEntries: number;
  poolAmount: number;
  potentialWinnings: number;
  entriesNeeded: number;
  isReady: boolean;
  minPlayers: number;
  spinCost: number;
  winnerPercentage: number;
  // Ready/Countdown fields
  readyCount: number;
  readyPercentage: string;
  readyThreshold: number;
  minReadyPlayers: number;
  canStartCountdown: boolean;
  status: 'active' | 'countdown' | 'completed';
  countdownSeconds: number;
  countdownRemaining: number | null;
  countdownEndsAt: number | null;
}

interface Participant {
  telegramId: string;
  username: string;
  entries: number;
  isReady: boolean;
}

interface DrawResult {
  winner: {
    telegramId: string;
    username: string;
    amount: number;
    walletAddress?: string;
  };
  payout?: {
    enabled: boolean;
    sent: boolean;
    txHash?: string;
    tonAmount?: string;
    error?: string;
  };
  round: {
    poolAmount: number;
    winnerAmount: number;
  };
}

interface HistoryEntry {
  roundId: number;
  poolAmount: number;
  winnerAmount: number;
  completedAt: number;
  isWinner: boolean;
}

export function LuckyWheelScreen() {
  const [loading, setLoading] = useState(true);
  const [entering, setEntering] = useState(false);
  const [markingReady, setMarkingReady] = useState(false);
  const [round, setRound] = useState<LotteryRound | null>(null);
  const [playerEntries, setPlayerEntries] = useState(0);
  const [playerIsReady, setPlayerIsReady] = useState(false);
  const [winChance, setWinChance] = useState('0');
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [stats, setStats] = useState({ totalWins: 0, totalWon: 0 });
  const [showHistory, setShowHistory] = useState(false);
  const [drawResult, setDrawResult] = useState<DrawResult | null>(null);
  const [entriesToBuy, setEntriesToBuy] = useState(1);
  const [countdownSeconds, setCountdownSeconds] = useState<number | null>(null);
  
  const { player } = useGameStore();

  useEffect(() => {
    if (player?.telegramId) {
      fetchStatus();
      const interval = setInterval(fetchStatus, 5000); // Poll every 5 seconds
      return () => clearInterval(interval);
    }
  }, [player?.telegramId]);

  // Countdown timer effect
  useEffect(() => {
    if (round?.status === 'countdown' && round.countdownRemaining !== null) {
      setCountdownSeconds(round.countdownRemaining);
      
      const timer = setInterval(() => {
        setCountdownSeconds(prev => {
          if (prev === null || prev <= 0) {
            clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      
      return () => clearInterval(timer);
    }
  }, [round?.status, round?.countdownRemaining]);

  const fetchStatus = async () => {
    try {
      const response = await fetch(`${API_URL}/api/lucky-wheel/status/${player?.telegramId}`);
      const data = await response.json();
      
      if (data.success) {
        setRound(data.round);
        setPlayerEntries(data.player.entryCount);
        setPlayerIsReady(data.player.isReady);
        setWinChance(data.player.winChance);
        setParticipants(data.participants);
        setHistory(data.history);
        setStats(data.stats);
      }
    } catch (error) {
      console.error('Failed to fetch lottery status:', error);
    } finally {
      setLoading(false);
    }
  };

  const markReady = async () => {
    if (markingReady || !round || playerIsReady) return;
    
    setMarkingReady(true);
    window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('medium');

    try {
      const response = await fetch(`${API_URL}/api/lucky-wheel/ready`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          telegramId: String(player?.telegramId),
        }),
      });

      const data = await response.json();
      
      if (data.success) {
        window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('success');
        setPlayerIsReady(true);
        
        // If countdown started, update state
        if (data.countdownStarted) {
          fetchStatus();
        }
      } else {
        window.Telegram?.WebApp?.showAlert?.(data.error || 'Failed to mark ready', () => {});
      }
    } catch (error) {
      console.error('Failed to mark ready:', error);
      window.Telegram?.WebApp?.showAlert?.('Network error', () => {});
    } finally {
      setMarkingReady(false);
    }
  };

  const enterLottery = async () => {
    if (entering || !round) return;
    
    setEntering(true);
    window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('medium');

    try {
      // Step 1: Create invoice for lottery entry
      const invoiceResponse = await fetch(`${API_URL}/api/lucky-wheel/create-invoice`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          telegramId: String(player?.telegramId),
          entries: entriesToBuy,
        }),
      });

      const invoiceData = await invoiceResponse.json();
      
      if (!invoiceData.success) {
        window.Telegram?.WebApp?.showAlert?.(invoiceData.error || 'Failed to create invoice', () => {});
        setEntering(false);
        return;
      }

      // Step 2: Open Telegram Stars payment
      const tg = window.Telegram?.WebApp;
      if (!tg?.openInvoice) {
        window.Telegram?.WebApp?.showAlert?.('Telegram payment not available', () => {});
        setEntering(false);
        return;
      }

      // Open the invoice link - this will show Telegram's payment UI
      tg.openInvoice(invoiceData.invoiceLink, async (status: string) => {
        if (status === 'paid') {
          // Step 3: Payment successful - register entry
          try {
            const entryResponse = await fetch(`${API_URL}/api/lucky-wheel/enter`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                telegramId: String(player?.telegramId),
                entries: entriesToBuy,
                invoiceId: invoiceData.invoiceId,
              }),
            });

            const entryData = await entryResponse.json();
            
            if (entryData.success) {
              window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('success');
              setPlayerEntries(prev => prev + entriesToBuy);
              setRound(entryData.round);
              fetchStatus();
            } else {
              window.Telegram?.WebApp?.showAlert?.(entryData.error || 'Failed to enter', () => {});
            }
          } catch (error) {
            console.error('Failed to register entry:', error);
            window.Telegram?.WebApp?.showAlert?.('Payment received but entry failed. Contact support.', () => {});
          }
        } else if (status === 'cancelled') {
          // User cancelled payment
          console.log('Payment cancelled');
        } else if (status === 'failed') {
          window.Telegram?.WebApp?.showAlert?.('Payment failed. Please try again.', () => {});
        }
        
        setEntering(false);
      });
    } catch (error) {
      console.error('Failed to enter lottery:', error);
      window.Telegram?.WebApp?.showAlert?.('Network error', () => {});
      setEntering(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-b from-purple-600 to-purple-900">
        <Loader2 className="w-12 h-12 text-white animate-spin" />
      </div>
    );
  }

  const progressPercent = round ? (round.totalEntries / round.minPlayers) * 100 : 0;

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-600 to-purple-900 pb-24 overflow-y-auto">
      {/* Winner Announcement Modal */}
      <AnimatePresence>
        {drawResult && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setDrawResult(null)}
          >
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.5, opacity: 0 }}
              className="bg-gradient-to-br from-yellow-500 to-orange-600 rounded-3xl p-8 max-w-sm w-full text-center"
              onClick={e => e.stopPropagation()}
            >
              <div className="text-6xl mb-4">🎉</div>
              <h2 className="text-2xl font-bold text-white mb-2">WE HAVE A WINNER!</h2>
              
              <div className="bg-white/20 rounded-2xl p-4 mb-4">
                <Crown className="w-12 h-12 text-yellow-300 mx-auto mb-2" />
                <p className="text-white text-xl font-bold">{drawResult.winner.username}</p>
                <p className="text-yellow-200 text-sm">
                  {drawResult.winner.telegramId === String(player?.telegramId) ? "That's YOU! 🎊" : ''}
                </p>
              </div>
              
              <div className="text-white mb-4">
                <p className="text-sm opacity-80">Won</p>
                <p className="text-3xl font-bold text-yellow-200">
                  {drawResult.winner.amount.toLocaleString()} QUACK
                </p>
                <p className="text-sm opacity-60">
                  from a pool of {drawResult.round.poolAmount.toLocaleString()}
                </p>
                
                {/* Show TON payout status */}
                {drawResult.payout?.sent && (
                  <div className="mt-3 bg-green-500/30 rounded-lg p-2">
                    <p className="text-green-200 text-sm font-bold">
                      💸 {drawResult.payout.tonAmount} TON sent instantly!
                    </p>
                  </div>
                )}
                {drawResult.payout?.enabled && !drawResult.payout?.sent && drawResult.payout?.error && (
                  <div className="mt-3 bg-yellow-500/30 rounded-lg p-2">
                    <p className="text-yellow-200 text-xs">
                      ⚠️ {drawResult.payout.error}
                    </p>
                  </div>
                )}
              </div>
              
              <button
                onClick={() => setDrawResult(null)}
                className="w-full py-3 bg-white/20 rounded-xl text-white font-bold hover:bg-white/30 transition-all"
              >
                New Round Started!
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="text-center p-6 text-white">
        <div className="text-5xl mb-2">🎰</div>
        <h1 className="text-3xl font-bold">🦆 Duck Lottery</h1>
        <p className="text-purple-200">Min 50 players • Winner 50% | Conservation 30%</p>
        <p className="text-purple-300 text-xs mt-2">Need help? Message <a href="https://t.me/ziatechsllc" target="_blank" rel="noopener noreferrer" className="text-yellow-400 underline">@ziatechsllc</a> on Telegram</p>
      </div>

      {/* Current Round Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-4 bg-white/10 backdrop-blur-lg rounded-3xl p-6 border border-white/20 mb-4"
      >
        {/* Pool Amount */}
        <div className="text-center mb-6">
          <p className="text-purple-200 text-sm">Current Prize Pool</p>
          <p className="text-4xl font-bold text-white">
            {round?.poolAmount?.toLocaleString() || 0} <span className="text-yellow-400">QUACK</span>
          </p>
          <p className="text-green-400 text-sm mt-1">
            Winner gets: {round?.potentialWinnings?.toLocaleString() || 0} QUACK (50%)
          </p>
        </div>

        {/* Progress Bar */}
        <div className="mb-6">
          <div className="flex justify-between text-sm text-purple-200 mb-2">
            <span className="flex items-center gap-1">
              <Users className="w-4 h-4" />
              {round?.totalEntries || 0} entries (min {round?.minPlayers || 50})
            </span>
            <span>{(round?.entriesNeeded ?? 0) > 0 ? `${round?.entriesNeeded} more to start` : '✅ Entries met!'}</span>
          </div>
          <div className="h-4 bg-white/20 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(progressPercent, 100)}%` }}
              transition={{ duration: 0.5 }}
              className={`h-full rounded-full ${
                progressPercent >= 100 
                  ? 'bg-gradient-to-r from-green-400 to-green-500 animate-pulse' 
                  : 'bg-gradient-to-r from-yellow-400 to-orange-500'
              }`}
            />
          </div>
          
          {/* Ready Status Section */}
          {round?.isReady && round?.status !== 'countdown' && (
            <div className="mt-4 bg-white/10 rounded-xl p-4">
              <div className="flex justify-between text-sm text-purple-200 mb-2">
                <span>🙋 Players Ready</span>
                <span>{round.readyCount}/{round.totalEntries} ({round.readyPercentage}%)</span>
              </div>
              <div className="h-2 bg-white/20 rounded-full overflow-hidden mb-3">
                <motion.div
                  animate={{ width: `${parseFloat(round.readyPercentage)}%` }}
                  className="h-full rounded-full bg-gradient-to-r from-green-400 to-emerald-500"
                />
              </div>
              
              {/* Ready Button */}
              {playerEntries > 0 && !playerIsReady && (
                <button
                  onClick={markReady}
                  disabled={markingReady}
                  className="w-full py-3 bg-gradient-to-r from-green-400 to-emerald-500 rounded-xl font-bold text-gray-900 hover:scale-[1.02] active:scale-[0.98] transition-all"
                >
                  {markingReady ? (
                    <span className="flex items-center justify-center gap-2">
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Marking Ready...
                    </span>
                  ) : (
                    <span>🙋 I&apos;m Ready to Watch!</span>
                  )}
                </button>
              )}
              
              {playerIsReady && (
                <div className="text-center text-green-400 font-bold">
                  ✅ You&apos;re Ready! Waiting for others...
                </div>
              )}
              
              <p className="text-center text-purple-200 text-xs mt-2">
                Spin starts when {round.readyThreshold}% ready or {round.minReadyPlayers}+ players ready
              </p>
            </div>
          )}
          
          {/* Countdown Timer */}
          {round?.status === 'countdown' && countdownSeconds !== null && (
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              className="mt-4 bg-gradient-to-r from-orange-500 to-red-500 rounded-xl p-6 text-center"
            >
              <p className="text-white text-lg mb-2">🎰 SPIN COUNTDOWN!</p>
              <p className="text-5xl font-bold text-white mb-2">
                {countdownSeconds}
              </p>
              <p className="text-orange-100 text-sm">
                seconds until the wheel spins!
              </p>
              {!playerIsReady && playerEntries > 0 && (
                <button
                  onClick={markReady}
                  className="mt-3 px-6 py-2 bg-white/20 rounded-lg text-white font-bold hover:bg-white/30"
                >
                  🙋 Mark Ready
                </button>
              )}
            </motion.div>
          )}
        </div>

        {/* Your Entries */}
        {playerEntries > 0 && (
          <div className="bg-white/10 rounded-xl p-4 mb-4">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Ticket className="w-5 h-5 text-yellow-400" />
                <span className="text-white">Your Entries</span>
              </div>
              <div className="text-right">
                <span className="text-2xl font-bold text-yellow-400">{playerEntries}</span>
                <p className="text-xs text-purple-200">{winChance}% win chance</p>
              </div>
            </div>
          </div>
        )}

        {/* Buy Entries */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-white">Entries to buy:</span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setEntriesToBuy(Math.max(1, entriesToBuy - 1))}
                className="w-8 h-8 rounded-full bg-white/20 text-white font-bold"
              >
                -
              </button>
              <span className="text-2xl font-bold text-white w-8 text-center">{entriesToBuy}</span>
              <button
                onClick={() => setEntriesToBuy(Math.min(10, entriesToBuy + 1))}
                className="w-8 h-8 rounded-full bg-white/20 text-white font-bold"
              >
                +
              </button>
            </div>
          </div>
          
          <button
            onClick={enterLottery}
            disabled={entering || round?.status === 'countdown'}
            className={`w-full py-4 rounded-xl font-bold text-lg transition-all ${
              entering || round?.status === 'countdown'
                ? 'bg-gray-500 text-gray-300 cursor-not-allowed'
                : 'bg-gradient-to-r from-yellow-400 to-orange-500 text-gray-900 hover:scale-[1.02] active:scale-[0.98]'
            }`}
          >
            {entering ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 className="w-5 h-5 animate-spin" />
                Entering...
              </span>
            ) : round?.status === 'countdown' ? (
              'Spin in progress...'
            ) : (
              <span className="flex items-center justify-center gap-2">
                <Ticket className="w-5 h-5" />
                Buy {entriesToBuy} {entriesToBuy === 1 ? 'Entry' : 'Entries'} • {(round?.spinCost || 10) * entriesToBuy} ⭐
              </span>
            )}
          </button>
          
          <p className="text-center text-purple-200 text-xs">
            Uses Telegram Stars • {round?.spinCost || 10} ⭐ per entry
          </p>
        </div>
      </motion.div>

      {/* Stats Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="mx-4 bg-white/10 backdrop-blur-lg rounded-2xl p-4 mb-4"
      >
        <div className="flex items-center justify-around">
          <div className="text-center">
            <Trophy className="w-6 h-6 text-yellow-400 mx-auto mb-1" />
            <p className="text-2xl font-bold text-white">{stats.totalWins}</p>
            <p className="text-xs text-purple-200">Wins</p>
          </div>
          <div className="w-px h-12 bg-white/20" />
          <div className="text-center">
            <Gift className="w-6 h-6 text-green-400 mx-auto mb-1" />
            <p className="text-2xl font-bold text-white">{stats.totalWon.toLocaleString()}</p>
            <p className="text-xs text-purple-200">QUACK Won</p>
          </div>
        </div>
      </motion.div>

      {/* Participants */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="mx-4 bg-white/10 backdrop-blur-lg rounded-2xl p-4 mb-4"
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-white font-bold flex items-center gap-2">
            <Users className="w-5 h-5" />
            Current Participants
          </h3>
          <span className="text-purple-200 text-sm">{participants.length} players</span>
        </div>
        
        {participants.length === 0 ? (
          <p className="text-purple-200 text-center py-4">Be the first to enter!</p>
        ) : (
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {participants.map((p, i) => (
              <div 
                key={p.telegramId}
                className={`flex items-center justify-between p-2 rounded-lg ${
                  p.telegramId === String(player?.telegramId) ? 'bg-yellow-500/20' : 'bg-white/5'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-purple-200 text-sm w-6">#{i + 1}</span>
                  <span className="text-white">{p.username}</span>
                  {p.telegramId === String(player?.telegramId) && (
                    <span className="text-xs bg-yellow-500 text-gray-900 px-2 py-0.5 rounded-full">YOU</span>
                  )}
                  {p.isReady && round?.isReady && (
                    <span className="text-green-400 text-sm">✅</span>
                  )}
                </div>
                <span className="text-yellow-400 font-bold">{p.entries}x</span>
              </div>
            ))}
          </div>
        )}
      </motion.div>

      {/* History Toggle */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="mx-4"
      >
        <button
          onClick={() => setShowHistory(!showHistory)}
          className="w-full bg-white/10 backdrop-blur-lg rounded-2xl p-4 flex items-center justify-between"
        >
          <span className="text-white font-bold flex items-center gap-2">
            <History className="w-5 h-5" />
            Your Lottery History
          </span>
          <TrendingUp className={`w-5 h-5 text-purple-200 transition-transform ${showHistory ? 'rotate-180' : ''}`} />
        </button>
        
        <AnimatePresence>
          {showHistory && history.length > 0 && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="bg-white/5 rounded-b-2xl p-4 space-y-2">
                {history.map(h => (
                  <div 
                    key={h.roundId}
                    className={`flex items-center justify-between p-3 rounded-lg ${
                      h.isWinner ? 'bg-green-500/20 border border-green-500/30' : 'bg-white/5'
                    }`}
                  >
                    <div>
                      <p className="text-white text-sm">Round #{h.roundId}</p>
                      <p className="text-purple-200 text-xs">
                        {new Date(h.completedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right">
                      {h.isWinner ? (
                        <>
                          <p className="text-green-400 font-bold">🏆 WON!</p>
                          <p className="text-yellow-400 text-sm">+{h.winnerAmount.toLocaleString()}</p>
                        </>
                      ) : (
                        <p className="text-gray-400 text-sm">Not won</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* How It Works */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="mx-4 mt-4 bg-white/10 backdrop-blur-lg rounded-2xl p-4"
      >
        <h3 className="text-white font-bold mb-3">How It Works</h3>
        <div className="space-y-2 text-sm text-purple-200">
          <p>🎟️ Buy entries with Telegram Stars (10⭐ each)</p>
          <p>👥 Wait for 50 total entries from all players</p>
          <p>🎲 Random winner selected automatically</p>
          <p>💰 Winner 50% | Conservation 30% | Operations 20%</p>
          <p>📈 More entries = higher chance to win!</p>
        </div>
      </motion.div>
    </div>
  );
}

export default LuckyWheelScreen;
