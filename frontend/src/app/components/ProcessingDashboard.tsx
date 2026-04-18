import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ArrowLeft, Check, X, Clock, Package, MapPin, Loader2, 
  BarChart3, TrendingUp, DollarSign, LogOut 
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth, db } from '../lib/firebase';
import { toast } from 'sonner';
import { 
  collection, 
  query, 
  onSnapshot, 
  doc, 
  updateDoc, 
  orderBy,
  Timestamp 
} from 'firebase/firestore';



interface WasteLog {
  id: string;
  customer: string;
  date: string;
  timestamp: Date | null;
  material: string;
  platform: string;
  weight: string;
  numericWeight: number; // For stats
  location: string;
  status: 'pending' | 'accepted' | 'rejected' | 'collected';
  collectionMethod?: string;
  rejectionReason?: string;
  imageUrl?: string;
  color: string;
}





export function ProcessingDashboard() {
  const navigate = useNavigate();
  const [logs, setLogs] = useState<WasteLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'accepted' | 'collected' | 'rejected'>('all');

  // Route protection and real-time listener for waste logs
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (!user) {
        navigate('/');
      }
    });

    const q = query(collection(db, 'waste_orders'), orderBy('created_at', 'desc'));
    
    const unsubscribeSnapshot = onSnapshot(q, (querySnapshot) => {
      const logsData: WasteLog[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        const createdAt = data.created_at as Timestamp;
        const dateObj = createdAt ? createdAt.toDate() : null;
        
        // Parse numeric weight for stats (e.g., "1.5 kg" -> 1.5)
        const weightStr = data.weight || '0';
        const numericWeight = weightStr === 'To be verified' ? 0 : parseFloat(weightStr.replace(/[^0-9.]/g, '')) || 0;

        logsData.push({
          id: doc.id,
          customer: data.customer_name || 'Unknown',
          date: createdAt ? createdAt.toDate().toLocaleString() : 'Just now',
          timestamp: dateObj,
          material: Array.isArray(data.materials) ? data.materials.join(', ') : data.material || 'Mixed',
          platform: data.platform || 'Other',
          weight: data.weight || 'N/A',
          numericWeight,
          location: data.location || 'Unknown',
          status: data.status as any,
          collectionMethod: data.collection_method,
          rejectionReason: data.rejection_reason,
          imageUrl: data.image_url,
          color: data.status === 'collected' || data.status === 'accepted' ? '#10B981' : data.status === 'rejected' ? '#EF4444' : '#F59E0B'
        });
      });
      setLogs(logsData);
      setIsLoading(false);
    }, (error) => {
      console.error('Snapshot error:', error);
      toast.error('Failed to load real-time updates');
      setIsLoading(false);
    });

    return () => {
      unsubscribeAuth();
      unsubscribeSnapshot();
    };
  }, [navigate]);

  const pendingCount = logs.filter(log => log.status === 'pending').length;
  const processedLogs = logs.filter(log => log.status === 'accepted' || log.status === 'collected');
  const totalWeight = processedLogs.reduce((sum, log) => sum + log.numericWeight, 0);
  const estimatedRevenue = totalWeight * 120; // 120 credits per kg
  const rejectedCount = logs.filter(log => log.status === 'rejected').length;


  const filteredLogs = filterStatus === 'all'
    ? logs
    : logs.filter(log => log.status === filterStatus);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate('/');
      toast.success('Logged out successfully');
    } catch (error) {
      toast.error('Failed to log out');
    }
  };

  const handleAccept = async (logId: string) => {

    try {
      const logRef = doc(db, 'waste_orders', logId);
      await updateDoc(logRef, {
        status: 'accepted'
      });
      toast.success('Waste log accepted');
    } catch (error) {
      console.error('Accept error:', error);
      toast.error('Failed to accept log');
    }
  };

  const handleCollected = async (logId: string) => {
    try {
      const logRef = doc(db, 'waste_orders', logId);
      await updateDoc(logRef, {
        status: 'collected'
      });
      toast.success('Marked as physically collected');
    } catch (error) {
      console.error('Collect error:', error);
      toast.error('Failed to update status');
    }
  };

  const handleRejectClick = (logId: string) => {
    setSelectedLogId(logId);
    setShowRejectModal(true);
  };

  const confirmRejection = async () => {
    if (!rejectionReason.trim()) {
      toast.error('Please provide a reason for rejection');
      return;
    }

    if (selectedLogId) {
      try {
        const logRef = doc(db, 'waste_orders', selectedLogId);
        await updateDoc(logRef, {
          status: 'rejected',
          rejection_reason: rejectionReason
        });
        toast.success('Waste log rejected');
      } catch (error) {
        console.error('Reject error:', error);
        toast.error('Failed to reject log');
      }
    }

    setShowRejectModal(false);
    setRejectionReason('');
    setSelectedLogId(null);
  };


  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc]">
        <div className="text-center">
          <Loader2 className="w-10 h-10 animate-spin text-[#3B6D11] mx-auto mb-4" />
          <p className="text-slate-500 font-medium tracking-tight">Accessing Green Hub Manager...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative pb-10" style={{ maxWidth: '430px', margin: '0 auto', background: '#F1F5F9' }}>
      {/* Professional Header */}
      <div className="bg-[#1e293b] text-white p-6 pb-20 rounded-b-[40px] shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-green-500/10 rounded-full blur-3xl -mr-20 -mt-20" />
        
        <div className="relative z-10">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-green-500/20 flex items-center justify-center border border-green-500/30">
                <BarChart3 className="w-5 h-5 text-green-400" />
              </div>
              <h1 className="text-xl font-bold tracking-tight">Processing Hub</h1>
            </div>
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={handleLogout}
              className="w-10 h-10 rounded-full bg-slate-700/50 flex items-center justify-center border border-slate-600/50 hover:bg-slate-700 transition-colors"
            >
              <LogOut className="w-4 h-4 text-slate-300" />
            </motion.button>
          </div>

          {/* Business Metrics Grid */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-slate-800/80 backdrop-blur-md p-4 rounded-2xl border border-slate-700 shadow-lg">
              <div className="flex justify-center mb-2">
                <Clock className="w-4 h-4 text-amber-400" />
              </div>
              <p className="text-lg font-bold text-center">{pendingCount}</p>
              <p className="text-[10px] uppercase tracking-widest font-black text-slate-500 text-center">Pending</p>
            </div>
            <div className="bg-slate-800/80 backdrop-blur-md p-4 rounded-2xl border border-slate-700 shadow-lg">
              <div className="flex justify-center mb-2">
                <TrendingUp className="w-4 h-4 text-green-400" />
              </div>
              <p className="text-lg font-bold text-center">{totalWeight.toFixed(1)}kg</p>
              <p className="text-[10px] uppercase tracking-widest font-black text-slate-500 text-center">Tonnage</p>
            </div>
            <div className="bg-slate-800/80 backdrop-blur-md p-4 rounded-2xl border border-slate-700 shadow-lg">
              <div className="flex justify-center mb-2">
                <DollarSign className="w-4 h-4 text-emerald-400" />
              </div>
              <p className="text-lg font-bold text-center">₹{estimatedRevenue.toLocaleString()}</p>
              <p className="text-[10px] uppercase tracking-widest font-black text-slate-500 text-center">Revenue</p>
            </div>
          </div>
        </div>
      </div>

      {/* Task Queue Tabs */}
      <div className="px-6 -mt-10 relative z-20">
        <div className="flex gap-2 bg-slate-800/40 backdrop-blur-xl p-1.5 rounded-2xl border border-slate-700/50 shadow-xl">
          {[
            { id: 'pending' as const, label: 'Tasks', icon: Clock },
            { id: 'accepted' as const, label: 'Ready', icon: Package },
            { id: 'collected' as const, label: 'Archived', icon: Check },
            { id: 'rejected' as const, label: 'Declined', icon: X },
          ].map((tab) => (
            <motion.button
              key={tab.id}
              whileTap={{ scale: 0.95 }}
              onClick={() => setFilterStatus(tab.id)}
              className="flex-1 py-3.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2"
              style={{
                background: filterStatus === tab.id ? '#3B6D11' : 'transparent',
                color: filterStatus === tab.id ? '#fff' : '#94a3b8',
                boxShadow: filterStatus === tab.id ? '0 10px 15px -3px rgba(59, 109, 17, 0.4)' : 'none'
              }}
            >
              <tab.icon className="w-3.5 h-3.5" />
              {tab.label}
            </motion.button>
          ))}
        </div>
      </div>

      {/* Main Task Feed */}
      <div className="px-6 mt-8 space-y-5">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-slate-800 font-bold tracking-tight">
            {filterStatus === 'pending' ? 'Active Inflow' : 'Activity Log'}
          </h2>
          <span className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">
            {filteredLogs.length} Records
          </span>
        </div>

        <div className="space-y-4">
          <AnimatePresence mode="popLayout">
            {filteredLogs.length === 0 ? (
              <motion.div 
                initial={{ opacity: 0 }} 
                animate={{ opacity: 1 }}
                className="py-20 text-center bg-white/50 rounded-3xl border border-dashed border-slate-300"
              >
                <Package className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500 font-medium">Queue is clear</p>
              </motion.div>
            ) : filteredLogs.map((log, index) => (
              <motion.div
                layout
                key={log.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
                className={`bg-white rounded-[28px] overflow-hidden shadow-sm border group transition-colors ${
                  log.status === 'accepted' && log.collectionMethod === 'Request Pick-up' 
                    ? 'border-orange-400 border-2' 
                    : 'border-slate-100 border'
                }`}
              >
                {/* Visual Verification Section */}
                <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                  {log.imageUrl ? (
                    <img src={log.imageUrl} alt="Waste" className="w-full h-full object-cover transition-transform group-hover:scale-105 duration-500" />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center">
                      <Package className="w-12 h-12 text-slate-300 mb-2" />
                      <span className="text-[10px] font-bold text-slate-400 tracking-widest">NO IMAGE</span>
                    </div>
                  )}
                  <div className="absolute top-4 left-4">
                    <div className="px-3 py-1.5 rounded-full bg-black/40 backdrop-blur-md text-white text-[10px] font-bold flex items-center gap-1.5 border border-white/20">
                      <Clock className="w-3 h-3 text-amber-400" />
                      {log.timestamp ? formatDistanceToNow(log.timestamp, { addSuffix: true }) : 'Just now'}
                    </div>
                  </div>
                  <div className="absolute top-4 right-4">
                    <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-lg">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: log.color }} />
                    </div>
                  </div>
                </div>

                {/* Data Metadata Section */}
                <div className="p-6">
                  <div className="flex items-center justify-between mb-5">
                    <div>
                      <h3 className="text-lg font-bold text-slate-800">{log.customer}</h3>
                      <div className="flex items-center gap-1 text-slate-400 -mt-1">
                        <MapPin className="w-3 h-3" />
                        <span className="text-[11px] font-medium">{log.location}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-black tracking-widest text-slate-400 uppercase">Weight</p>
                      <p className="text-lg font-black text-[#3B6D11]">{log.weight}</p>
                    </div>
                  </div>

                  <div className="bg-slate-50 rounded-2xl p-4 flex items-center justify-between mb-6">
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-tighter mb-1">Material Type</p>
                      <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[#3B6D11] text-xs font-bold shadow-sm">
                        {log.material}
                      </span>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-tighter mb-1">Platform</p>
                      <span className="text-slate-700 text-xs font-bold">{log.platform}</span>
                    </div>
                  </div>

                  {log.status === 'pending' ? (
                    <div className="flex gap-3">
                      <motion.button
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => handleAccept(log.id)}
                        className="flex-1 py-4 rounded-2xl bg-[#3B6D11] text-white text-sm font-bold shadow-lg shadow-green-900/20 flex items-center justify-center gap-2"
                      >
                        <Check className="w-4 h-4" />
                        Approve
                      </motion.button>
                      <motion.button
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => handleRejectClick(log.id)}
                        className="flex-1 py-4 rounded-2xl bg-white text-rose-600 text-sm font-bold border-2 border-rose-50 hover:bg-rose-50 transition-colors flex items-center justify-center gap-2"
                      >
                        <X className="w-4 h-4" />
                        Decline
                      </motion.button>
                    </div>
                  ) : log.status === 'accepted' ? (
                    <div className={`p-4 rounded-2xl border-2 flex flex-col items-center justify-center gap-3 ${
                      log.collectionMethod === 'Request Pick-up' 
                        ? 'bg-orange-50 border-orange-200' 
                        : 'bg-green-50 border-green-100'
                    }`}>
                      <div className={`text-xs font-bold uppercase tracking-wider ${
                        log.collectionMethod === 'Request Pick-up' ? 'text-orange-600' : 'text-[#3B6D11]'
                      }`}>
                        {log.collectionMethod === 'Request Pick-up' 
                          ? '🚨 Team Pick-Up Required' 
                          : '🚶‍♂️ Awaiting Drop-off'}
                      </div>
                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleCollected(log.id)}
                        className="bg-[#3B6D11] text-white px-5 py-2.5 rounded-xl font-bold text-sm w-full shadow-md"
                      >
                        Mark as Collected
                      </motion.button>
                    </div>
                  ) : (
                    <div className={`p-4 rounded-2xl text-center text-xs font-bold flex flex-col gap-1 ${
                      log.status === 'collected' ? 'bg-green-50 text-[#3B6D11]' : 'bg-rose-50 text-rose-600'
                    }`}>
                      <div className="flex items-center justify-center gap-1.5">
                        {log.status === 'collected' ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                        {log.status === 'collected' ? 'PHYSICALLY COLLECTED & ARCHIVED' : 'REJECTED LOG'}
                      </div>
                      {log.rejectionReason && (
                        <p className="text-[10px] font-medium text-rose-400 italic">
                          "{log.rejectionReason}"
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>


      {/* Rejection Modal */}
      <AnimatePresence>
        {showRejectModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 z-40"
              onClick={() => setShowRejectModal(false)}
              style={{ maxWidth: '430px', margin: '0 auto' }}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="fixed inset-x-0 bottom-0 z-50 p-5"
              style={{ maxWidth: '430px', margin: '0 auto' }}
            >
              <div className="bg-white rounded-[24px] p-6 shadow-2xl">
                <h3 className="mb-2 text-foreground">Reason for Rejection</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Please provide a reason why this waste log is being rejected
                </p>

                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="e.g., Photo quality is unclear, incorrect material classification..."
                  className="w-full px-4 py-3 rounded-xl border border-input bg-input-background focus:outline-none focus:ring-2 focus:ring-ring transition-all resize-none"
                  rows={4}
                />

                <div className="flex gap-3 mt-4">
                  <button
                    onClick={() => setShowRejectModal(false)}
                    className="flex-1 py-3 rounded-xl border-2 transition-all"
                    style={{ borderColor: '#E5E7EB', color: '#6B7280' }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={confirmRejection}
                    className="flex-1 py-3 rounded-xl text-white transition-all shadow-md"
                    style={{ background: 'linear-gradient(135deg, #DC2626 0%, #EF4444 100%)' }}
                  >
                    Confirm Rejection
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
