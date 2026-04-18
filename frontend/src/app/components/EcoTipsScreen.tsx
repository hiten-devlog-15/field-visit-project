import { useState } from 'react';
import { useNavigate } from 'react-router';
import { motion } from 'motion/react';
import {
  Activity,
  BarChart3,
  Circle,
  Heart,
  Leaf,
  Plus,
  RefreshCw,
  Shield,
  User
} from 'lucide-react';
import { BottomNav } from './BottomNav';


const ecoTips = [
  {
    id: 1,
    icon: Heart,
    iconBg: '#D1FAE5',
    iconColor: '#059669',
    title: 'Choose paper-based packaging',
    description: 'When ordering on Amazon, select "ship in product packaging" to avoid extra plastic bubble wrap.',
    tags: ['Amazon'],
    tagColors: ['#FEF3C7', '#92400E']
  },
  {
    id: 2,
    icon: Circle,
    iconBg: '#FED7AA',
    iconColor: '#EA580C',
    title: 'Consolidate orders into fewer shipments',
    description: 'Grouping items from the same platform reduces total packaging by up to 40%.',
    tags: ['All platforms'],
    tagColors: ['#F3F4F6', '#374151']
  },
  {
    id: 3,
    icon: RefreshCw,
    iconBg: '#D1FAE5',
    iconColor: '#059669',
    title: 'Return packaging programmes',
    description: 'Flipkart and Amazon India run packaging take-back pilots. Opt in during checkout to recycle thermocol.',
    tags: ['Flipkart', 'Amazon'],
    tagColors: ['#DBEAFE', '#1E40AF']
  },
  {
    id: 4,
    icon: Shield,
    iconBg: '#DBEAFE',
    iconColor: '#1D4ED8',
    title: 'Prefer brands with eco-certification',
    description: 'Look for FSC-certified, biodegradable, or compostable packaging labels when browsing products.',
    tags: ['Buying tip'],
    tagColors: ['#E0E7FF', '#4338CA']
  },
  {
    id: 5,
    icon: BarChart3,
    iconBg: '#FEF3C7',
    iconColor: '#D97706',
    title: 'Set a monthly plastic cap',
    description: "You're currently at 4.8 kg. Setting a goal of 3.5 kg next month would reduce plastic waste by 27%.",
    tags: ['Goal: 3.5 kg'],
    tagColors: ['#D1FAE5', '#059669']
  },
];

export function EcoTipsScreen() {
  const navigate = useNavigate();
  const [activeNav, setActiveNav] = useState('tips');

  return (
    <div className="min-h-screen relative pb-24" style={{ maxWidth: '430px', margin: '0 auto', background: '#FAFAF8' }}>
      {/* Header */}
      <div className="p-5 pb-3 flex items-center justify-between">
        <div>
          <p className="text-xs text-muted-foreground mb-1">PACKWISE</p>
          <h1 className="text-2xl" style={{ color: '#3B6D11' }}>Eco Tips</h1>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium"
            style={{ backgroundColor: '#E8F4E0', color: '#3B6D11' }}>
            NN
          </div>
          <button className="text-sm text-muted-foreground hover:text-foreground transition-colors">
            Logout
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="px-5 space-y-5">
        {/* Personalized Header */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-[16px] p-4 flex items-start gap-3"
        >
          <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: '#D1FAE5' }}>
            <Leaf className="w-5 h-5" style={{ color: '#059669' }} />
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: '#059669' }}>
              PERSONALISED FOR YOUR WASTE PATTERN
            </p>
            <p className="text-sm text-foreground">
              Your top material is <strong>plastic (4.8 kg)</strong>. Here are targeted alternatives.
            </p>
          </div>
        </motion.div>

        {/* Eco Tips List */}
        <div className="space-y-4">
          {ecoTips.map((tip, index) => (
            <motion.div
              key={tip.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-white rounded-[16px] p-5 shadow-sm"
            >
              <div className="flex items-start gap-4">
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: tip.iconBg }}
                >
                  <tip.icon className="w-6 h-6" style={{ color: tip.iconColor }} />
                </div>

                <div className="flex-1">
                  <h3 className="text-foreground mb-2">{tip.title}</h3>
                  <p className="text-sm text-muted-foreground mb-3">{tip.description}</p>

                  <div className="flex flex-wrap gap-2">
                    {tip.tags.map((tag, tagIndex) => (
                      <span
                        key={tagIndex}
                        className="text-xs px-3 py-1 rounded-full"
                        style={{
                          backgroundColor: tip.tagColors[tagIndex * 2] || tip.tagColors[0],
                          color: tip.tagColors[tagIndex * 2 + 1] || tip.tagColors[1]
                        }}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Bottom Navigation */}
      <BottomNav active="tips" />

    </div>
  );
}
