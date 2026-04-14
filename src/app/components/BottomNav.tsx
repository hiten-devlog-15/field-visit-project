import { useNavigate } from 'react-router';
import { motion } from 'motion/react';
import { Home, Plus, Activity, Lightbulb, User } from 'lucide-react';

interface BottomNavProps {
  active: 'home' | 'log' | 'track' | 'tips' | 'profile';
}

export function BottomNav({ active }: BottomNavProps) {
  const navigate = useNavigate();

  const navItems = [
    { id: 'home', icon: Home, label: 'Home', path: '/customer' },
    { id: 'log', icon: Plus, label: 'Log', path: '/log-waste' },
    { id: 'track', icon: Activity, label: 'Track', path: '/track' },
    { id: 'tips', icon: Lightbulb, label: 'Eco Tips', path: '/eco-tips' },
    { id: 'profile', icon: User, label: 'Profile', path: '/profile' },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-border shadow-2xl shadow-black/10 z-50"
      style={{ maxWidth: '430px', margin: '0 auto', borderRadius: '24px 24px 0 0' }}>
      <div className="flex items-center justify-around px-4 py-4">
        {navItems.map((item) => (
          <motion.button
            key={item.id}
            whileTap={{ scale: 0.9 }}
            onClick={() => navigate(item.path)}
            className="flex flex-col items-center gap-1 transition-all"
          >
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
                active === item.id ? 'shadow-lg' : ''
              }`}
              style={{
                background: active === item.id ? 'linear-gradient(135deg, #3B6D11 0%, #639922 100%)' : 'transparent',
              }}
            >
              <item.icon
                className="w-5 h-5 transition-colors"
                style={{ color: active === item.id ? '#fff' : '#9CA3AF' }}
              />
            </div>
            <span className={`text-xs transition-colors ${active === item.id ? 'font-medium' : ''}`}
              style={{ color: active === item.id ? '#3B6D11' : '#9CA3AF' }}>
              {item.label}
            </span>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
