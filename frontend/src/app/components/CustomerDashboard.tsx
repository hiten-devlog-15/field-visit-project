import {
  Activity, BarChart3, Circle, Heart, Leaf, Moon, Package, Plus, Lightbulb, RefreshCw, Shield, Sun, TrendingUp, User, LogOut
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import { auth, db } from '../lib/firebase';
import { collection, query, where, onSnapshot, orderBy, limit, doc, getDoc } from 'firebase/firestore';
import { signOut, onAuthStateChanged } from 'firebase/auth';


import { BottomNav } from './BottomNav';

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Cell } from 'recharts';


interface ActivityLog {
  id: string;
  platform: string;
  material: string;
  weight: string;
  numericWeight: number;
  date: string;
  status: string;
  color: string;
}


export function CustomerDashboard() {
  const navigate = useNavigate();
  const [darkMode, setDarkMode] = useState(false);
  const [userData, setUserData] = useState<{ name: string } | null>(null);
  const [recentLogs, setRecentLogs] = useState<ActivityLog[]>([]);
  const [stats, setStats] = useState({ total: 0, breakdown: [] as any[] });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        navigate('/');
        return;
      }

      // 1. Fetch User Profile Name (Try Firestore then Auth)
      const fetchProfile = async () => {
        try {
          const docSnap = await getDoc(doc(db, 'users', user.uid));
          if (docSnap.exists() && docSnap.data().name) {
            setUserData({ name: docSnap.data().name });
          } else {
            setUserData({ name: user.displayName || user.email?.split('@')[0] || 'Eco Sentinel' });
          }
        } catch (error) {
          console.error('Error fetching profile:', error);
          setUserData({ name: user.displayName || 'Eco Sentinel' });
        }
      };
      fetchProfile();

      // 2. Real-time Logs for Stats & Activity
      const q = query(
        collection(db, 'waste_orders'),
        where('customer_id', '==', user.uid),
        orderBy('created_at', 'desc')
      );

      const unsubscribeSnapshot = onSnapshot(q, (snapshot) => {
        const logs = snapshot.docs.map(doc => {
          const data = doc.data();
          const weightStr = data.weight || '0';
          const numWeight = weightStr === 'To be verified' ? 0 : parseFloat(weightStr.replace(/[^0-9.]/g, '')) || 0;
          
          return {
            id: doc.id,
            platform: data.platform || 'General',
            material: data.material || (Array.isArray(data.materials) ? data.materials[0] : 'Mixed'),
            weight: data.weight || '0g',
            numericWeight: numWeight,
            date: data.created_at?.toDate().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) || 'Today',
            status: data.status,
            color: data.status === 'accepted' ? '#3B6D11' : data.status === 'rejected' ? '#EF4444' : '#F59E0B'
          };
        });

        // Calculate Stats (Only from Accepted logs)
        const verified = logs.filter(l => l.status === 'accepted');
        const total = verified.reduce((sum, l) => sum + l.numericWeight, 0);
        
        const materialMap: Record<string, number> = {};
        const colors: Record<string, string> = { Plastic: '#EF4444', Cardboard: '#F59E0B', Thermocol: '#EC4899', Mixed: '#8B5CF6' };
        
        verified.forEach(l => {
          materialMap[l.material] = (materialMap[l.material] || 0) + l.numericWeight;
        });

        const breakdown = Object.entries(materialMap).map(([name, value]) => ({
          name,
          value: parseFloat(value.toFixed(1)),
          color: colors[name] || '#6B7280'
        }));

        setStats({ total, breakdown });
        setRecentLogs(logs.slice(0, 3) as any);
        setIsLoading(false);
      });

      return () => {
        unsubscribeSnapshot();
      };
    });

    return () => unsubscribe();
  }, [navigate]);

  const handleLogout = async () => {
    await signOut(auth);
    navigate('/');
  };

  const progress = Math.min((stats.total / 15) * 100, 100); // 15kg monthly goal


  return (
    <div className="min-h-screen relative pb-24" style={{ maxWidth: '430px', margin: '0 auto', background: darkMode ? '#1F2937' : '#FAFAF8' }}>
      {/* Header */}
      <div
        className="relative overflow-hidden"
        style={{
          background: darkMode ? 'linear-gradient(135deg, #2D5016 0%, #3B6D11 100%)' : 'linear-gradient(135deg, #3B6D11 0%, #639922 100%)',
          borderRadius: '0 0 32px 32px',
          padding: '24px 20px 32px'
        }}
      >
        {/* Decorative Elements */}
        <div className="absolute top-0 right-0 w-40 h-40 rounded-full opacity-10"
          style={{ background: 'radial-gradient(circle, #fff 0%, transparent 70%)', transform: 'translate(30%, -30%)' }} />

        <div className="relative z-10 flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-sm border border-white/30">
              <User className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-white/80 text-xs font-medium uppercase tracking-wider">Eco Sentinel</p>
              <h2 className="text-white text-xl font-bold">{userData?.name || 'Loading...'}</h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={handleLogout}
              className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center backdrop-blur-sm border border-white/10"
            >
              <LogOut className="w-4 h-4 text-white" />
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => setDarkMode(!darkMode)}
              className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-sm shadow-inner"
            >
              {darkMode ? <Sun className="w-5 h-5 text-white" /> : <Moon className="w-5 h-5 text-white" />}
            </motion.button>
          </div>
        </div>

        {/* Hero Stats Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className={`${darkMode ? 'bg-gray-800/90' : 'bg-white/95'} backdrop-blur-md rounded-[24px] p-6 shadow-2xl shadow-black/10`}
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-muted-foreground text-xs font-bold uppercase tracking-widest mb-1">Impact Verified</p>
              <h1 className="text-4xl font-black" style={{ color: darkMode ? '#86efac' : '#3B6D11' }}>
                {stats.total.toFixed(1)} <span className="text-xl font-medium">kg</span>
              </h1>
            </div>

            <div className="relative w-20 h-20">
              {/* Circular Progress */}
              <svg className="w-20 h-20 -rotate-90">
                <circle
                  cx="40"
                  cy="40"
                  r="32"
                  fill="none"
                  stroke="#E8F4E0"
                  strokeWidth="6"
                />
                <circle
                  cx="40"
                  cy="40"
                  r="32"
                  fill="none"
                  stroke="#3B6D11"
                  strokeWidth="6"
                  strokeDasharray={`${2 * Math.PI * 32}`}
                  strokeDashoffset={`${2 * Math.PI * 32 * (1 - progress / 100)}`}
                  strokeLinecap="round"
                  className="transition-all duration-1000"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <Leaf className="w-8 h-8" style={{ color: '#3B6D11' }} />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-sm">
            <TrendingUp className="w-4 h-4" style={{ color: '#639922' }} />
            <span style={{ color: '#639922' }}>+2.3 kg this week</span>
          </div>
        </motion.div>
      </div>

      {/* Main Content */}
      <div className="p-5 space-y-6 mt-6">
        {/* Analytics Section */}
        <div>
          <h3 className="mb-4" style={{ color: darkMode ? '#fff' : '#1F2937' }}>Waste Breakdown</h3>
          <div className="bg-white rounded-[24px] p-6 shadow-sm border border-gray-100">
            {stats.breakdown.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={stats.breakdown}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fontWeight: 600, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, fontWeight: 600, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                      {stats.breakdown.map((entry, index) => (
                        <Cell key={`bar-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>

                <div className="grid grid-cols-2 gap-3 mt-6">
                  {stats.breakdown.map((item) => (
                    <div key={item.name} className="flex items-center gap-2 bg-gray-50 p-2 rounded-xl">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="text-[11px] font-bold text-gray-600">{item.name}: {item.value}kg</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="py-10 text-center">
                <BarChart3 className="w-10 h-10 text-gray-200 mx-auto mb-2" />
                <p className="text-sm text-gray-400 font-medium">Verified data will appear here</p>
              </div>
            )}
          </div>

        </div>

        {/* Recent Activity */}
        <div>
          <h3 className="mb-4" style={{ color: darkMode ? '#fff' : '#1F2937' }}>Recent Activity</h3>
          <div className="space-y-3">
            <AnimatePresence mode="popLayout">
              {recentLogs.length > 0 ? (
                recentLogs.map((activity, index) => (
                  <motion.div
                    key={activity.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ delay: index * 0.05 }}
                    className="bg-white rounded-[20px] p-4 shadow-sm border border-gray-50 flex items-center gap-4 group"
                  >
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center transition-colors group-hover:bg-gray-50" style={{ backgroundColor: `${activity.color}10` }}>
                      <Package className="w-6 h-6" style={{ color: activity.color }} />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <p className="font-bold text-slate-800 text-sm">{activity.platform}</p>
                        <div className={`w-1.5 h-1.5 rounded-full ${
                          activity.status === 'accepted' ? 'bg-green-500' : 
                          activity.status === 'rejected' ? 'bg-rose-500' : 'bg-amber-400'
                        }`} />
                      </div>
                      <p className="text-[11px] font-bold text-slate-400 uppercase tracking-tight">
                        {activity.material} · {activity.weight}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-black text-slate-300 mb-1">{activity.date}</p>
                      <span className={`text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-md ${
                        activity.status === 'accepted' ? 'bg-green-50 text-green-600' :
                        activity.status === 'rejected' ? 'bg-rose-50 text-rose-600' :
                        'bg-amber-50 text-amber-600'
                      }`}>
                        {activity.status}
                      </span>
                    </div>
                  </motion.div>
                ))
              ) : (
                <div className="py-10 text-center bg-white rounded-3xl border border-dashed border-gray-200">
                   <p className="text-gray-400 text-sm font-medium">No recent activity found</p>
                </div>
              )}
            </AnimatePresence>
          </div>

        </div>

        {/* Eco Tips */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <Lightbulb className="w-5 h-5" style={{ color: '#639922' }} />
            <h3 style={{ color: darkMode ? '#fff' : '#1F2937' }}>Eco Tips for You</h3>
          </div>
          <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-[16px] p-4 shadow-sm">
            <div className="flex items-start gap-3 mb-3 pb-3 border-b border-green-200">
              <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                <Leaf className="w-4 h-4" style={{ color: '#3B6D11' }} />
              </div>
              <div>
                <p className="text-xs font-medium mb-1" style={{ color: '#639922' }}>PERSONALIZED FOR YOUR WASTE PATTERN</p>
                <p className="text-sm text-foreground">Your top material is <strong>Cardboard (6.8 kg)</strong>. Here are targeted alternatives:</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                  <Heart className="w-4 h-4 text-green-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground mb-1">Choose paper-based packaging</p>
                  <p className="text-xs text-muted-foreground mb-2">When ordering on Amazon, select "ship in product packaging" to avoid extra plastic bubble wrap.</p>
                  <span className="text-xs px-2 py-1 rounded-full bg-orange-100 text-orange-700">Amazon</span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-orange-50 flex items-center justify-center flex-shrink-0">
                  <Circle className="w-4 h-4 text-orange-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground mb-1">Consolidate orders into fewer shipments</p>
                  <p className="text-xs text-muted-foreground mb-2">Grouping items from the same platform reduces total packaging by up to 40%.</p>
                  <span className="text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-700">All platforms</span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                  <RefreshCw className="w-4 h-4 text-green-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground mb-1">Return packaging programmes</p>
                  <p className="text-xs text-muted-foreground mb-2">Flipkart and Amazon India run packaging take-back pilots. Opt in during checkout to recycle thermocol.</p>
                  <div className="flex gap-1">
                    <span className="text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-700">Flipkart</span>
                    <span className="text-xs px-2 py-1 rounded-full bg-orange-100 text-orange-700">Amazon</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Navigation */}
      <BottomNav active="home" />

    </div>
  );
}
