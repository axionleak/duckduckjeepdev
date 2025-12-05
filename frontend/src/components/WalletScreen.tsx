// Duck Duck Jeep - Wallet Screen

import { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Wallet, 
  ArrowUpRight, 
  ArrowDownLeft, 
  RefreshCw, 
  Copy, 
  ExternalLink,
  Coins,
  TrendingUp,
  Gift,
  CheckCircle
} from 'lucide-react';
import { TonConnectButton, useTonAddress, useTonWallet } from '@tonconnect/ui-react';
import { useGameStore } from '../store/gameStore';
import { formatQUACK } from '../utils/ton';

interface Transaction {
  id: string;
  type: 'earn' | 'spend' | 'receive' | 'send';
  amount: number;
  description: string;
  timestamp: number;
}

export function WalletScreen() {
  const { player } = useGameStore();
  const wallet = useTonWallet();
  const address = useTonAddress();
  const [copied, setCopied] = useState(false);

  // Mock transactions
  const [transactions] = useState<Transaction[]>([
    { id: '1', type: 'earn', amount: 1500, description: 'Tapping rewards', timestamp: Date.now() - 3600000 },
    { id: '2', type: 'spend', amount: -500, description: 'Engine upgrade', timestamp: Date.now() - 7200000 },
    { id: '3', type: 'receive', amount: 1000, description: 'Referral bonus', timestamp: Date.now() - 86400000 },
    { id: '4', type: 'earn', amount: 2500, description: 'Passive income', timestamp: Date.now() - 172800000 },
    { id: '5', type: 'spend', amount: -1000, description: 'New duck unlock', timestamp: Date.now() - 259200000 },
  ]);

  const handleCopyAddress = () => {
    if (address) {
      navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const formatAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-6)}`;
  };

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case 'earn': return <TrendingUp className="w-4 h-4 text-green-400" />;
      case 'spend': return <ArrowUpRight className="w-4 h-4 text-red-400" />;
      case 'receive': return <ArrowDownLeft className="w-4 h-4 text-blue-400" />;
      case 'send': return <ArrowUpRight className="w-4 h-4 text-orange-400" />;
      default: return <Coins className="w-4 h-4 text-gray-400" />;
    }
  };

  const formatTime = (timestamp: number) => {
    const diff = Date.now() - timestamp;
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return `${Math.floor(diff / 86400000)}d ago`;
  };

  return (
    <div className="flex-1 overflow-y-auto pb-20">
      <div className="p-4 space-y-4">
        {/* Wallet Connection */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-2xl p-4 border border-blue-500/30"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-blue-500/30 rounded-xl flex items-center justify-center">
                <Wallet className="w-6 h-6 text-blue-400" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">TON Wallet</h2>
                <p className="text-gray-400 text-sm">
                  {wallet ? 'Connected' : 'Connect to withdraw'}
                </p>
              </div>
            </div>
            <TonConnectButton />
          </div>

          {wallet && address && (
            <div className="bg-black/30 rounded-xl p-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-400">Your Address</p>
                  <p className="text-white font-mono">{formatAddress(address)}</p>
                </div>
                <button
                  onClick={handleCopyAddress}
                  className="p-2 bg-blue-500/20 rounded-lg hover:bg-blue-500/30 transition-colors"
                >
                  {copied ? (
                    <CheckCircle className="w-5 h-5 text-green-400" />
                  ) : (
                    <Copy className="w-5 h-5 text-blue-400" />
                  )}
                </button>
              </div>
            </div>
          )}
        </motion.div>

        {/* Balance Cards */}
        <div className="grid grid-cols-2 gap-4">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-gradient-to-br from-orange-500/20 to-yellow-500/20 rounded-2xl p-4 border border-orange-500/30"
          >
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">🪙</span>
              <span className="text-sm text-gray-400">$QUACK</span>
            </div>
            <p className="text-2xl font-bold text-white">
              {formatQUACK(player?.quackBalance || 0)}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              ≈ ${((player?.quackBalance || 0) * 0.0001).toFixed(2)}
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-2xl p-4 border border-blue-500/30"
          >
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">💎</span>
              <span className="text-sm text-gray-400">TON</span>
            </div>
            <p className="text-2xl font-bold text-white">0.00</p>
            <p className="text-xs text-gray-500 mt-1">Connect wallet</p>
          </motion.div>
        </div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-3 gap-3"
        >
          <button className="bg-gray-800/50 rounded-xl p-4 flex flex-col items-center gap-2 border border-gray-700 hover:bg-gray-700/50 transition-colors">
            <div className="w-10 h-10 bg-green-500/20 rounded-full flex items-center justify-center">
              <ArrowDownLeft className="w-5 h-5 text-green-400" />
            </div>
            <span className="text-xs text-gray-400">Deposit</span>
          </button>

          <button className="bg-gray-800/50 rounded-xl p-4 flex flex-col items-center gap-2 border border-gray-700 hover:bg-gray-700/50 transition-colors">
            <div className="w-10 h-10 bg-orange-500/20 rounded-full flex items-center justify-center">
              <ArrowUpRight className="w-5 h-5 text-orange-400" />
            </div>
            <span className="text-xs text-gray-400">Withdraw</span>
          </button>

          <button className="bg-gray-800/50 rounded-xl p-4 flex flex-col items-center gap-2 border border-gray-700 hover:bg-gray-700/50 transition-colors">
            <div className="w-10 h-10 bg-purple-500/20 rounded-full flex items-center justify-center">
              <RefreshCw className="w-5 h-5 text-purple-400" />
            </div>
            <span className="text-xs text-gray-400">Swap</span>
          </button>
        </motion.div>

        {/* Airdrop Banner */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-gradient-to-r from-purple-600/30 to-pink-600/30 rounded-2xl p-4 border border-purple-500/30"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-purple-500/30 rounded-xl flex items-center justify-center text-2xl">
              <Gift className="w-6 h-6 text-purple-400" />
            </div>
            <div className="flex-1">
              <h3 className="text-white font-bold">$QUACK Airdrop</h3>
              <p className="text-sm text-gray-400">Claim your tokens when available!</p>
            </div>
            <button className="px-4 py-2 bg-purple-500/30 rounded-lg text-purple-300 text-sm font-medium">
              Soon™
            </button>
          </div>
        </motion.div>

        {/* Transaction History */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-gray-800/50 rounded-2xl p-4 border border-gray-700"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-white font-semibold">Recent Activity</h3>
            <button className="text-sm text-orange-400 flex items-center gap-1">
              View All <ExternalLink className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3">
            {transactions.map((tx, index) => (
              <motion.div
                key={tx.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 * index }}
                className="flex items-center gap-3 p-3 bg-black/30 rounded-xl"
              >
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  tx.type === 'earn' || tx.type === 'receive' 
                    ? 'bg-green-500/20' 
                    : 'bg-red-500/20'
                }`}>
                  {getTransactionIcon(tx.type)}
                </div>
                <div className="flex-1">
                  <p className="font-medium text-white">{tx.description}</p>
                  <p className="text-xs text-gray-500">{formatTime(tx.timestamp)}</p>
                </div>
                <div className="text-right">
                  <p className={`font-bold ${
                    tx.amount > 0 ? 'text-green-400' : 'text-red-400'
                  }`}>
                    {tx.amount > 0 ? '+' : ''}{tx.amount.toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-500">$QUACK</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Stats Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-gray-800/50 rounded-2xl p-4 border border-gray-700"
        >
          <h3 className="text-white font-semibold mb-4">Lifetime Stats</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-black/30 rounded-xl p-3 text-center">
              <p className="text-xl font-bold text-orange-400">
                {((player?.totalEarned || 0)).toLocaleString()}
              </p>
              <p className="text-xs text-gray-400">Total Earned</p>
            </div>
            <div className="bg-black/30 rounded-xl p-3 text-center">
              <p className="text-xl font-bold text-yellow-400">
                {((player?.totalEarned || 0) - (player?.quackBalance || 0)).toLocaleString()}
              </p>
              <p className="text-xs text-gray-400">Total Spent</p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export default WalletScreen;
