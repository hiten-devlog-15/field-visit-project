import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Activity, User, Clock, CheckCircle2, XCircle, AlertCircle } from 'lucide-react';
import { BottomNav } from './BottomNav';
import { auth, db } from '../lib/firebase';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend } from 'recharts';


interface TrackedWaste {
  id: string;
  platform: string;
  date: string;
  weight: string;
  numericWeight: number;
  materials: string[];
  status: 'pending' | 'accepted' | 'rejected' | 'collected';
  collectionMethod?: string;
  rejectionReason?: string;
}


export function TrackScreen() {
  const navigate = useNavigate();
  const [entries, setEntries] = useState<TrackedWaste[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) {
      navigate('/');
      return;
    }

    const q = query(
      collection(db, 'waste_orders'),
      where('customer_id', '==', user.uid),
      orderBy('created_at', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const logs = snapshot.docs.map(doc => {
        const data = doc.data();
        const weightStr = data.weight || '0';
        const numericWeight = weightStr === 'To be verified' ? 0 : parseFloat(weightStr.replace(/[^0-9.]/g, '')) || 0;
        
        return {
          id: doc.id,
          platform: data.platform || 'General',
          date: data.created_at?.toDate().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) || 'Today',
          weight: data.weight || '0g',
          numericWeight,
          materials: Array.isArray(data.materials) ? data.materials : [data.material || 'Mixed'],
          status: data.status,
          collectionMethod: data.collection_method,
          rejectionReason: data.rejection_reason
        };
      }) as TrackedWaste[];
      
      setEntries(logs);
      setIsLoading(false);
    }, (error) => {
      console.error('Error fetching tracked logs:', error);
      if (error.code === 'failed-precondition') {
        console.warn('This usually means a Firestore composite index is missing! Check the Firebase console error for the direct linking URL.');
      }
    });

    return () => unsubscribe();
  }, [navigate]);

  // Calculate Chart Data based on Verified (Accepted or Collected) entries
  const verifiedEntries = entries.filter(e => e.status === 'accepted' || e.status === 'collected');
  const materialTotals: Record<string, number> = {};
  verifiedEntries.forEach(entry => {
    entry.materials.forEach(m => {
      materialTotals[m] = (materialTotals[m] || 0) + (entry.numericWeight / entry.materials.length);
    });
  });

  const totalVerifiedWeight = verifiedEntries.reduce((sum, e) => sum + e.numericWeight, 0);
  
  const wasteData = Object.entries(materialTotals).map(([name, weight]) => ({
    name,
    weight,
    value: totalVerifiedWeight > 0 ? Math.round((weight / totalVerifiedWeight) * 100) : 0,
    color: name === 'Plastic' ? '#639922' : name === 'Cardboard' ? '#F59E0B' : name === 'Thermocol' ? '#8B5CF6' : '#9CA3AF'
  })).sort((a, b) => b.weight - a.weight);

  const recyclableWeight = (materialTotals['Cardboard'] || 0) + (materialTotals['Paper'] || 0);
  const nonRecyclableWeight = totalVerifiedWeight - recyclableWeight;

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAF8]">
        <Clock className="w-8 h-8 animate-spin text-[#3B6D11]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen relative pb-24" style={{ maxWidth: '430px', margin: '0 auto', background: '#FAFAF8' }}>
      {/* Header */}
      <div className="p-5 pb-3 flex items-center justify-between">
        <div>
          <p className="text-xs text-muted-foreground mb-1">PACKWISE</p>
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: '#3B6D11' }}>Waste Track</h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold bg-[#E8F4E0] text-[#3B6D11]">
            {auth.currentUser?.displayName?.charAt(0) || 'U'}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="px-5 space-y-6">
        {/* Material Breakdown Chart */}
        <div className="bg-white rounded-[24px] p-6 shadow-sm border border-gray-100">
          <h3 className="mb-4 text-sm font-bold text-gray-400 uppercase tracking-widest">Verified Impact</h3>

          {totalVerifiedWeight > 0 ? (
            <>
              <div className="flex items-center justify-center mb-6">
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={wasteData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={85}
                      paddingAngle={4}
                      dataKey="value"
                      stroke="none"
                    >
                      {wasteData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="flex flex-wrap gap-x-4 gap-y-2 justify-center mb-6">
                {wasteData.map((item) => (
                  <div key={item.name} className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="text-xs font-bold text-gray-600">{item.name} {item.value}%</span>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-2xl p-4 bg-[#f1f7ed]">
                  <p className="text-xl font-black text-[#3B6D11]">{recyclableWeight.toFixed(1)} kg</p>
                  <p className="text-[10px] font-bold text-[#639922] uppercase tracking-wider">Recyclable</p>
                </div>
                <div className="rounded-2xl p-4 bg-amber-50">
                  <p className="text-xl font-black text-amber-700">{nonRecyclableWeight.toFixed(1)} kg</p>
                  <p className="text-[10px] font-bold text-amber-600 uppercase tracking-wider">Residual</p>
                </div>
              </div>
            </>
          ) : (
            <div className="py-10 text-center">
              <Activity className="w-12 h-12 text-gray-200 mx-auto mb-3" />
              <p className="text-sm text-gray-400 font-medium">Log waste to see impact charts</p>
            </div>
          )}
        </div>

        {/* Recent Entries */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-gray-800">Your Records</h3>
            <span className="text-xs font-bold text-gray-400">{entries.length} items</span>
          </div>
          
          <div className="space-y-3">
            <AnimatePresence>
              {entries.map((entry, index) => (
                <motion.div
                  key={entry.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-white rounded-2xl p-5 shadow-sm border border-gray-50 flex items-center justify-between group"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-bold text-gray-800">{entry.platform}</p>
                      {entry.status === 'pending' && <Clock className="w-3 h-3 text-amber-400" />}
                      {entry.status === 'accepted' && <CheckCircle2 className="w-3 h-3 text-green-500" />}
                      {entry.status === 'collected' && <CheckCircle2 className="w-3 h-3 text-[#3B6D11]" />}
                      {entry.status === 'rejected' && <XCircle className="w-3 h-3 text-rose-500" />}
                    </div>
                    <div className="flex items-center gap-2">
                       <p className="text-xs font-medium text-gray-400">
                         {entry.date} · {
                           entry.status === 'pending' ? 'Awaiting verification...' :
                           entry.status === 'accepted' ? 'Log validated. Ready for transfer.' :
                           entry.status === 'rejected' ? 'Verification failed. Click for details.' :
                           entry.status === 'collected' ? 'Successfully received by center.' :
                           entry.weight
                         }
                         {entry.collectionMethod ? ` · ${entry.collectionMethod}` : ''}
                       </p>
                       <span className={`text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-md ${
                         entry.status === 'accepted' ? 'bg-green-50 text-green-600' :
                         entry.status === 'collected' ? 'bg-[#E8F4E0] text-[#3B6D11]' :
                         entry.status === 'rejected' ? 'bg-rose-50 text-rose-600' :
                         'bg-amber-50 text-amber-600'
                       }`}>
                         {entry.status === 'accepted' ? 'READY' : entry.status}
                       </span>
                    </div>
                    
                    {entry.status === 'rejected' && entry.rejectionReason && (
                      <div className="mt-2 flex items-start gap-1.5 p-2 bg-rose-50/50 rounded-lg">
                        <AlertCircle className="w-3 h-3 text-rose-400 mt-0.5 flex-shrink-0" />
                        <p className="text-[10px] text-rose-700 italic">"{entry.rejectionReason}"</p>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1 justify-end max-w-[120px]">
                    {entry.materials.map((material) => (
                      <span
                        key={material}
                        className="text-[9px] font-bold px-2 py-1 rounded-full bg-gray-50 text-gray-500"
                      >
                        {material}
                      </span>
                    ))}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      </div>


      {/* Bottom Navigation */}
      <BottomNav active="track" />

    </div>
  );
}
