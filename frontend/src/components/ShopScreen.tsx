// Shop Screen - Telegram Stars Payments

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '../store/gameStore';

interface ShopItem {
  id: string;
  name: string;
  description: string;
  starsPrice: number;
  type: 'coins' | 'boost' | 'premium' | 'cosmetic' | 'merchandise';
  value: number;
  icon: string;
  popular?: boolean;
  bestValue?: boolean;
  edition?: string;
  limitedQty?: number;
}

interface ShopData {
  coins: ShopItem[];
  boosts: ShopItem[];
  premium: ShopItem[];
  jeepUpgrades: ShopItem[];
  merchandise: ShopItem[];
}

export default function ShopScreen() {
  const [activeTab, setActiveTab] = useState<'coins' | 'boosts' | 'premium' | 'jeep' | 'merch'>('coins');
  const [shop, setShop] = useState<ShopData | null>(null);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState<string | null>(null);
  const { player, addQuack, jeep, unlockJeepEffect } = useGameStore();

  const API_URL = import.meta.env.VITE_API_URL || 'https://duckduckjeep-api-8e2278289f0b.herokuapp.com';

  useEffect(() => {
    fetchShop();
  }, []);

  const fetchShop = async () => {
    try {
      const response = await fetch(`${API_URL}/api/payments/shop`);
      const data = await response.json();
      if (data.success && data.shop) {
        setShop(data.shop);
      }
    } catch (error) {
      console.error('Failed to fetch shop:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePurchase = async (item: ShopItem) => {
    if (purchasing) return;
    
    setPurchasing(item.id);
    
    // Haptic feedback
    window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('medium');

    try {
      const tg = (window as any).Telegram?.WebApp;
      
      if (tg) {
        // Try to create an invoice via the backend
        try {
          const response = await fetch(`${API_URL}/api/payments/create-invoice`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              telegramId: String(player?.telegramId),
              itemId: item.id,
            }),
          });
          
          const data = await response.json();
          
          if (data.success && data.invoiceUrl && tg.openInvoice) {
            // Open the Telegram invoice
            tg.openInvoice(data.invoiceUrl, (status: string) => {
              if (status === 'paid') {
                // Payment successful - verify and credit
                verifyPayment(item, data.invoiceId);
                tg.HapticFeedback?.notificationOccurred('success');
              } else if (status === 'cancelled') {
                console.log('Payment cancelled');
              } else if (status === 'failed') {
                tg.showAlert('Payment failed. Please try again.', () => {});
              }
              setPurchasing(null);
            });
          } else {
            // Fallback to redirect
            tg.showAlert(
              `To purchase:\n\n1. Open @duck_duck_jeep_bot\n2. Use /shop command\n3. Select "${item.name}"\n\nYour items will be added automatically!`,
              () => {}
            );
            setPurchasing(null);
          }
        } catch (error) {
          console.error('Invoice creation error:', error);
          tg.showAlert('Payment system temporarily unavailable. Please try again later.', () => {});
          setPurchasing(null);
        }
      } else {
        // Demo mode for development
        await processDemoPurchase(item);
        setPurchasing(null);
      }
    } catch (error) {
      console.error('Purchase error:', error);
      setPurchasing(null);
    }
  };

  const verifyPayment = async (item: ShopItem, invoiceId: string) => {
    try {
      const response = await fetch(`${API_URL}/api/payments/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          telegramId: String(player?.telegramId),
          itemId: item.id,
          paymentId: invoiceId,
        }),
      });
      
      const data = await response.json();
      
      if (data.success) {
        if (item.type === 'coins') {
          addQuack(item.value);
        } else if (item.type === 'cosmetic') {
          // Unlock the Jeep effect
          if (item.id === 'jeep_tire_squeal') {
            unlockJeepEffect('tireSqueal');
          } else if (item.id === 'jeep_afterburner') {
            unlockJeepEffect('afterburner');
          }
        }
      }
      
      (window as any).Telegram?.WebApp?.showAlert(`✅ Purchase successful!\n\n${item.name} has been added to your account.`, () => {});
    } catch (error) {
      console.error('Verification error:', error);
    }
  };

  const processDemoPurchase = async (item: ShopItem) => {
    // Demo purchase for development testing
    console.log('Demo purchase:', item);
    
    if (item.type === 'coins') {
      addQuack(item.value);
      alert(`Demo: Added ${item.value.toLocaleString()} coins!`);
    } else if (item.type === 'cosmetic') {
      // Unlock the Jeep effect in demo mode
      if (item.id === 'jeep_tire_squeal') {
        unlockJeepEffect('tireSqueal');
      } else if (item.id === 'jeep_afterburner') {
        unlockJeepEffect('afterburner');
      }
      alert(`Demo: ${item.name} unlocked! Try getting a 5+ or 10+ combo to see it!`);
    } else {
      alert(`Demo: ${item.name} activated!`);
    }
  };

  const tabs = [
    { id: 'coins', label: '🪙 Coins', icon: '💰' },
    { id: 'boosts', label: '⚡ Boosts', icon: '🚀' },
    { id: 'jeep', label: '🚗 Jeep', icon: '🔥' },
    { id: 'premium', label: '👑 Premium', icon: '⭐' },
    { id: 'merch', label: '🦆 Merch', icon: '👕' },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-b from-yellow-400 to-orange-500">
        <div className="animate-spin text-6xl">🦆</div>
      </div>
    );
  }

  // Map tab to shop data key
  const getItems = (): ShopItem[] => {
    if (!shop) return [];
    switch (activeTab) {
      case 'coins': return shop.coins || [];
      case 'boosts': return shop.boosts || [];
      case 'premium': return shop.premium || [];
      case 'jeep': return shop.jeepUpgrades || [];
      case 'merch': return shop.merchandise || [];
      default: return [];
    }
  };
  
  const currentItems = getItems();
  
  // Check if a Jeep upgrade is already owned
  const isJeepUpgradeOwned = (itemId: string): boolean => {
    if (itemId === 'jeep_tire_squeal') return jeep.tireSqueal;
    if (itemId === 'jeep_afterburner') return jeep.afterburner;
    return false;
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-yellow-400 to-orange-500 pb-24">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-pink-600 p-4 text-white">
        <h1 className="text-2xl font-bold text-center">🛒 Duck Shop</h1>
        <p className="text-center text-purple-200 text-sm mt-1">
          Pay with Telegram Stars ⭐
        </p>
        
        {/* Balance Display */}
        <div className="flex justify-center gap-4 mt-3">
          <div className="bg-white/20 rounded-full px-4 py-1 flex items-center gap-2">
            <span>🪙</span>
            <span className="font-bold">{(player?.quackBalance || 0).toLocaleString()}</span>
          </div>
        </div>
      </div>
      
      {/* Conservation Fund Notice */}
      <div className="mx-4 mt-4 bg-green-600/90 rounded-xl p-3 flex items-center gap-3">
        <span className="text-2xl">🦆💚</span>
        <div className="flex-1">
          <p className="text-white text-sm font-medium">10% of your purchase helps real ducks!</p>
          <p className="text-green-100 text-xs">Supporting habitat conservation</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-4 overflow-x-auto">
        {tabs.map((tab) => (
          <motion.button
            key={tab.id}
            whileTap={{ scale: 0.95 }}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2 rounded-full font-bold whitespace-nowrap transition-all ${
              activeTab === tab.id
                ? 'bg-white text-purple-600 shadow-lg'
                : 'bg-white/30 text-white'
            }`}
          >
            {tab.label}
          </motion.button>
        ))}
      </div>

      {/* Items Grid */}
      <div className="px-4 space-y-3">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-3"
          >
            {currentItems.length === 0 && (
              <div className="bg-white/20 rounded-xl p-8 text-center">
                <div className="text-4xl mb-2">🛒</div>
                <p className="text-white font-medium">No items available</p>
                <p className="text-white/70 text-sm">Check back later!</p>
              </div>
            )}
            {currentItems.map((item, index) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className={`bg-white rounded-2xl p-4 shadow-lg relative overflow-hidden ${
                  item.popular ? 'ring-2 ring-yellow-400' : ''
                } ${item.bestValue ? 'ring-2 ring-green-400' : ''}`}
              >
                {/* Badges */}
                {item.popular && (
                  <div className="absolute top-0 right-0 bg-yellow-400 text-yellow-900 text-xs font-bold px-3 py-1 rounded-bl-lg">
                    🔥 POPULAR
                  </div>
                )}
                {item.bestValue && (
                  <div className="absolute top-0 right-0 bg-green-400 text-green-900 text-xs font-bold px-3 py-1 rounded-bl-lg">
                    💎 BEST VALUE
                  </div>
                )}

                <div className="flex items-center gap-4">
                  {/* Icon */}
                  <div className="text-4xl">{item.icon}</div>

                  {/* Details */}
                  <div className="flex-1">
                    <h3 className="font-bold text-gray-800">{item.name}</h3>
                    <p className="text-sm text-gray-500">{item.description}</p>
                    
                    {item.type === 'coins' && (
                      <div className="text-lg font-bold text-yellow-600 mt-1">
                        +{item.value.toLocaleString()} 🪙
                      </div>
                    )}
                    {item.type === 'boost' && (
                      <div className="text-lg font-bold text-purple-600 mt-1">
                        {item.value}x Multiplier ⚡
                      </div>
                    )}
                    {item.type === 'premium' && (
                      <div className="text-lg font-bold text-pink-600 mt-1">
                        {item.value >= 365 ? '♾️ Lifetime' : `${item.value} Days`} 👑
                      </div>
                    )}
                    {item.type === 'cosmetic' && (
                      <div className="text-lg font-bold text-orange-600 mt-1">
                        {item.id === 'jeep_tire_squeal' ? '5+ Combo Effect 🛞' : '10+ Combo Effect 🔥'}
                      </div>
                    )}
                    {item.type === 'merchandise' && (
                      <div className="mt-1">
                        {item.edition && (
                          <span className="inline-block bg-gradient-to-r from-yellow-400 to-amber-500 text-gray-900 text-xs font-bold px-2 py-1 rounded-full mr-2">
                            ✨ {item.edition}
                          </span>
                        )}
                        {item.limitedQty && (
                          <span className="text-sm text-gray-500">
                            First {item.limitedQty} only!
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Buy Button */}
                  {item.type === 'cosmetic' && isJeepUpgradeOwned(item.id) ? (
                    <div className="bg-green-500 text-white font-bold px-4 py-3 rounded-xl flex items-center gap-1">
                      <span>✓ OWNED</span>
                    </div>
                  ) : (
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handlePurchase(item)}
                      disabled={purchasing === item.id}
                      className={`bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold 
                        px-4 py-3 rounded-xl flex items-center gap-1 shadow-lg
                        ${purchasing === item.id ? 'opacity-50' : 'hover:shadow-xl'}`}
                    >
                      {purchasing === item.id ? (
                        <span className="animate-spin">⏳</span>
                      ) : (
                        <>
                          <span>{item.starsPrice}</span>
                          <span>⭐</span>
                        </>
                      )}
                    </motion.button>
                  )}
                </div>
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Info Banner */}
      <div className="mx-4 mt-6 bg-blue-100 rounded-xl p-4 border border-blue-200">
        <div className="flex items-start gap-3">
          <span className="text-2xl">ℹ️</span>
          <div>
            <h4 className="font-bold text-blue-800">About Telegram Stars</h4>
            <p className="text-sm text-blue-600 mt-1">
              Stars are Telegram's digital currency. You can buy Stars in the Telegram app 
              and use them to make purchases in bots and mini apps.
            </p>
          </div>
        </div>
      </div>

      {/* Premium Benefits */}
      {activeTab === 'premium' && (
        <div className="mx-4 mt-4 bg-gradient-to-r from-purple-100 to-pink-100 rounded-xl p-4">
          <h4 className="font-bold text-purple-800 mb-3">👑 Premium Benefits</h4>
          <ul className="space-y-2 text-sm">
            <li className="flex items-center gap-2 text-purple-700">
              <span>✅</span> No advertisements
            </li>
            <li className="flex items-center gap-2 text-purple-700">
              <span>✅</span> 1.5x earnings multiplier
            </li>
            <li className="flex items-center gap-2 text-purple-700">
              <span>✅</span> Exclusive 👑 badge
            </li>
            <li className="flex items-center gap-2 text-purple-700">
              <span>✅</span> Priority support
            </li>
            <li className="flex items-center gap-2 text-purple-700">
              <span>✅</span> Early access to features
            </li>
          </ul>
        </div>
      )}

      {/* Merchandise Info */}
      {activeTab === 'merch' && (
        <div className="mx-4 mt-4 bg-gradient-to-r from-yellow-100 to-orange-100 rounded-xl p-4">
          <h4 className="font-bold text-yellow-800 mb-3">🦆 $QUACK Merchandise</h4>
          <ul className="space-y-2 text-sm">
            <li className="flex items-center gap-2 text-yellow-700">
              <span>👕</span> Official $QUACK logo apparel
            </li>
            <li className="flex items-center gap-2 text-yellow-700">
              <span>🦆</span> Custom $QUACK rubber ducks
            </li>
            <li className="flex items-center gap-2 text-yellow-700">
              <span>✨</span> First 1000 ducks = Founders Edition with certificate
            </li>
            <li className="flex items-center gap-2 text-yellow-700">
              <span>🌍</span> Ships worldwide
            </li>
            <li className="flex items-center gap-2 text-yellow-700">
              <span>💬</span> Questions? Message <a href="https://t.me/ziatechsllc" target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">@ziatechsllc</a> on Telegram
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}
