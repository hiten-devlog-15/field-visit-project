import { useState } from 'react';
import { useNavigate } from 'react-router';
import { motion } from 'motion/react';
import { 
  User, 
  Settings, 
  Bell, 
  ShieldCheck, 
  HelpCircle, 
  LogOut, 
  ChevronRight,
  Camera,
  Mail,
  Smartphone,
  Loader2
} from 'lucide-react';
import { BottomNav } from './BottomNav';
import { auth, db } from '../lib/firebase';
import { signOut } from 'firebase/auth';
import { useEffect } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { toast } from 'sonner';


export function ProfileScreen() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState(true);
  const [role, setRole] = useState<string>('Loading...');
  const [isLoading, setIsLoading] = useState(true);

  const user = auth.currentUser;

  useEffect(() => {
    async function fetchUserRole() {
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          if (userDoc.exists()) {
            setRole(userDoc.data().role);
          }
        } catch (error) {
          console.error('Error fetching role:', error);
        } finally {
          setIsLoading(false);
        }
      }
    }
    fetchUserRole();
  }, [user]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate('/');
      toast.success('Signed out successfully');
    } catch (error) {
      toast.error('Failed to sign out');
    }
  };

  const settingsOptions = [
    { id: 'notifications', icon: Bell, label: 'Notifications', type: 'toggle', value: notifications, setter: setNotifications },
    { id: 'privacy', icon: ShieldCheck, label: 'Privacy & Security', type: 'link' },
    { id: 'help', icon: HelpCircle, label: 'Help Center', type: 'link' },
  ];


  return (
    <div className="min-h-screen relative pb-32" style={{ maxWidth: '430px', margin: '0 auto', background: '#FAFAF8' }}>
      {/* Header / Cover */}
      <div 
        className="h-32 w-full relative"
        style={{ background: 'linear-gradient(135deg, #3B6D11 0%, #639922 100%)' }}
      >
        <div className="absolute -bottom-12 left-6">
          <div className="relative">
            <div className="w-24 h-24 rounded-full border-4 border-white bg-gray-200 overflow-hidden shadow-lg">
              <div className="w-full h-full flex items-center justify-center text-gray-400 bg-gray-100">
                <User size={48} />
              </div>
            </div>
            <button className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-white shadow-md flex items-center justify-center border border-gray-100">
              <Camera size={16} className="text-[#3B6D11]" />
            </button>
          </div>
        </div>
      </div>

      {/* Profile Info */}
      <div className="pt-16 px-6">
        <h2 className="text-2xl font-bold text-gray-900">
          {user?.displayName || (user?.email ? user.email.split('@')[0] : 'Alex Kumar')}
        </h2>
        <p className="text-gray-500 mb-6 text-sm capitalize">{role} • Joined Recently</p>

        <div className="space-y-4 mb-8">
          <div className="flex items-center gap-3 p-3 bg-white rounded-xl shadow-sm">
            <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center text-[#3B6D11]">
              <Mail size={20} />
            </div>
            <div>
              <p className="text-xs text-gray-400">Email Address</p>
              <p className="text-sm font-medium">{user?.email || 'alex.kumar@example.com'}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 bg-white rounded-xl shadow-sm">
            <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center text-[#3B6D11]">
              <Smartphone size={20} />
            </div>
            <div>
              <p className="text-xs text-gray-400">Phone Number</p>
              <p className="text-sm font-medium">+91 98765 43210</p>
            </div>
          </div>
        </div>

        {/* Account Settings */}
        <div className="mb-8">
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Account Settings</h3>
          <div className="bg-white rounded-2xl shadow-sm overflow-hidden border border-gray-100">
            {settingsOptions.map((item, index) => (
              <div 
                key={item.id}
                className={`flex items-center justify-between p-4 ${index !== settingsOptions.length - 1 ? 'border-b border-gray-50' : ''}`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center text-gray-500">
                    <item.icon size={18} />
                  </div>
                  <span className="text-sm font-medium text-gray-700">{item.label}</span>
                </div>
                
                {item.type === 'toggle' ? (
                  <button 
                    onClick={() => item.setter && item.setter(!item.value)}
                    className={`w-11 h-6 rounded-full transition-colors relative ${item.value ? 'bg-[#3B6D11]' : 'bg-gray-200'}`}
                  >
                    <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${item.value ? 'left-6' : 'left-1'}`} />
                  </button>
                ) : (
                  <ChevronRight size={18} className="text-gray-300" />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Logout Button */}
        <motion.button
          whileTap={{ scale: 0.98 }}
          onClick={handleLogout}
          className="w-full py-4 rounded-xl flex items-center justify-center gap-2 bg-red-50 text-red-600 font-semibold shadow-sm border border-red-100 mb-8"
        >
          <LogOut size={20} />
          Sign Out
        </motion.button>

      </div>

      <BottomNav active="profile" />
    </div>
  );
}
