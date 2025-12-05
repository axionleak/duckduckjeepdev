// Duck Duck Jeep - Bottom Navigation

import { Home, DollarSign, Trophy, Users, ShoppingCart } from 'lucide-react';
import { useCallback, useRef } from 'react';

interface NavItem {
  id: string;
  icon: React.ReactNode;
  label: string;
}

const navItems: NavItem[] = [
  { id: 'home', icon: <Home className="w-5 h-5" />, label: 'Home' },
  { id: 'earn', icon: <DollarSign className="w-5 h-5" />, label: 'Earn' },
  { id: 'leaderboard', icon: <Trophy className="w-5 h-5" />, label: 'Ranks' },
  { id: 'squads', icon: <Users className="w-5 h-5" />, label: 'Squads' },
  { id: 'shop', icon: <ShoppingCart className="w-5 h-5" />, label: 'Shop' },
];

interface BottomNavProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export function BottomNav({ activeTab, onTabChange }: BottomNavProps) {
  const lastTapRef = useRef<{ id: string; time: number } | null>(null);

  const handleNavigation = useCallback((id: string) => {
    // Debounce: ignore if same tab tapped within 300ms
    const now = Date.now();
    if (lastTapRef.current && lastTapRef.current.id === id && now - lastTapRef.current.time < 300) {
      return;
    }
    lastTapRef.current = { id, time: now };
    onTabChange(id);
  }, [onTabChange]);

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-gray-900/95 backdrop-blur-lg border-t border-gray-800 select-none touch-manipulation">
      <div className="flex justify-around items-center max-w-md mx-auto py-2">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              handleNavigation(item.id);
            }}
            className={`relative flex flex-col items-center gap-1 px-4 py-2 rounded-xl transition-colors touch-manipulation ${
              activeTab === item.id
                ? 'text-yellow-400'
                : 'text-gray-400 active:text-yellow-300'
            }`}
          >
            {activeTab === item.id && (
              <div className="absolute inset-0 bg-yellow-400/10 rounded-xl" />
            )}
            <span className="relative z-10">{item.icon}</span>
            <span className="relative z-10 text-xs font-medium">{item.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
