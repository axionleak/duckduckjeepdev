// Duck Duck Jeep - Bottom Navigation

import { Home, DollarSign, Trophy, Users, ShoppingCart } from 'lucide-react';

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
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-gray-900/95 backdrop-blur-lg border-t border-gray-800">
      <div className="flex justify-around items-center max-w-md mx-auto py-2">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onTabChange(item.id)}
            className={`relative flex flex-col items-center gap-1 px-4 py-2 rounded-xl transition-colors ${
              activeTab === item.id
                ? 'text-yellow-400'
                : 'text-gray-400'
            }`}
          >
            {activeTab === item.id && (
              <div className="absolute inset-0 bg-yellow-400/10 rounded-xl pointer-events-none" />
            )}
            <span className="relative z-10 pointer-events-none">{item.icon}</span>
            <span className="relative z-10 text-xs font-medium pointer-events-none">{item.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
