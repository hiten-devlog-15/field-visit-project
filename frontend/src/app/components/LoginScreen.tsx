import { useState, useEffect } from 'react';

import { useNavigate } from 'react-router';
import { motion } from 'motion/react';
import { Leaf, Sparkles, Loader2, User, Factory, ArrowLeft, ChevronRight } from 'lucide-react';

import { auth, db, googleProvider } from '../lib/firebase';
import { 
  signInWithEmailAndPassword, 
  signInWithRedirect,
  signInWithPopup,
  getRedirectResult,
  onAuthStateChanged,
  createUserWithEmailAndPassword 
} from 'firebase/auth';


import { doc, getDoc, setDoc } from 'firebase/firestore';


import { toast } from 'sonner';


export function LoginScreen() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [isSignUp, setIsSignUp] = useState(false);
  const [role, setRole] = useState<'customer' | 'processor' | null>(null);



  const handleAuth = async () => {
    if (!email || !password) {
      toast.error('Please enter both email and password');
      return;
    }

    setIsLoading(true);
    try {
      let user;
      const currentRole = role || 'customer'; // Fallback
      
      if (isSignUp) {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        user = userCredential.user;
        
        // Create user document with role
        await setDoc(doc(db, 'users', user.uid), {
          uid: user.uid,
          email: user.email,
          role: currentRole,
          createdAt: new Date().toISOString()
        });
        
        toast.success(`Welcome back, Sentinel! Registered as ${currentRole === 'customer' ? 'Customer' : 'Processing Unit'}`);
      } else {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        user = userCredential.user;
      }

      // Check role and redirect
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (userDoc.exists()) {
        const userRole = userDoc.data().role;
        navigate(userRole === 'customer' ? '/customer' : '/processor');
        if (!isSignUp) toast.success('Welcome back!');
      } else if (!isSignUp) {
        // Fallback: If user exists but role doc doesn't, set it to the current path
        await setDoc(doc(db, 'users', user.uid), {
          uid: user.uid,
          email: user.email,
          role: currentRole,
          createdAt: new Date().toISOString()
        });
        navigate(currentRole === 'customer' ? '/customer' : '/processor');
        toast.success(`Initial login as ${currentRole}`);
      }

    } catch (error: any) {
      console.error('Auth error:', error);
      toast.error(error.message || 'Authentication failed');
    } finally {
      setIsLoading(false);
    }
  };


  // Ironclad Auth Listener with Safety Timeout
  useEffect(() => {
    let isMounted = true;
    console.log("Auth System: Ironclad Listener Booting...");

    // 1. Safety Timeout: After 6 seconds, reveal the login buttons if no user is found
    // This acts as a fallback in case getRedirectResult hangs indefinitely
    const safetyTimeout = setTimeout(() => {
      if (isMounted) {
        console.log("Auth System: 6s Timeout Reached. No session detected.");
        setIsAuthChecking(false);
      }
    }, 6000);

    // 2. Consume Redirect Result safely
    // Wait for the redirect result to settle before deciding to show the landing page.
    // getRedirectResult will resolve with null if no redirect happened.
    getRedirectResult(auth)
      .then((result) => {
        console.log("Auth System: Passive Redirect Check:", result ? "Result Found" : "No Result");
        // If it resolved and we still don't have a user, it's safe to show the login screen
        if (isMounted && !auth.currentUser) {
          clearTimeout(safetyTimeout);
          setIsAuthChecking(false);
        }
      })
      .catch((err) => {
        console.error("Auth System: Redirect Consumption Error:", err);
        if (isMounted) {
          clearTimeout(safetyTimeout);
          setIsAuthChecking(false);
          toast.error("Login was interrupted. Please try again.");
        }
      });

    // 3. The Ironclad Listener (Active)
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!isMounted) return;

      if (user) {
        console.log("Auth System: Session Detected for:", user.email);
        
        try {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          let userRole: 'customer' | 'processor' | null = null;

          if (userDoc.exists()) {
            userRole = userDoc.data().role;
            console.log("Auth System: Role found in Firestore:", userRole);
          } else {
            // New user via Google Redirect - retrieve pending role
            const pendingRole = localStorage.getItem('pending_role') as 'customer' | 'processor' | null;
            userRole = pendingRole || 'customer';
            
            console.log("Auth System: New user, creating profile with role:", userRole);
            await setDoc(doc(db, 'users', user.uid), {
              uid: user.uid,
              email: user.email,
              role: userRole,
              createdAt: new Date().toISOString(),
              name: user.displayName
            });
            localStorage.removeItem('pending_role'); 
          }

          if (userRole && isMounted) {
            clearTimeout(safetyTimeout);
            navigate(userRole === 'customer' ? '/customer' : '/processor');
          }
        } catch (error: any) {
          console.error("Auth System: Firestore lookup failed", error);
          if (isMounted) {
            toast.error("Profile access failed: " + (error.message || 'Please map your network.'));
            setIsAuthChecking(false);
          }
        }
      } 
    });

    return () => {
      isMounted = false;
      unsubscribe();
      clearTimeout(safetyTimeout);
    };
  }, [navigate]);





  const handleGoogleLogin = async () => {
    setIsLoading(true);
    try {
      // Save role choice before redirect because state will be lost
      if (role) {
        localStorage.setItem('pending_role', role);
      }

      const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      
      if (isLocalhost) {
        console.log("Auth System: Localhost detected. Using Popup for Google Login.");
        await signInWithPopup(auth, googleProvider);
        // Note: onAuthStateChanged will handle the rest
      } else {
        console.log("Auth System: Production/APK detected. Using Redirect for Google Login.");
        await signInWithRedirect(auth, googleProvider);
      }
    } catch (error: any) {
      console.error('Google login error:', error);
      toast.error('Error initiating Google sign-in: ' + (error.message || 'Unknown error'));
      setIsLoading(false);
    }
  };



  if (isAuthChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAF8]">
        <div className="text-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            className="w-12 h-12 border-4 border-[#3B6D11]/20 border-t-[#3B6D11] rounded-full mx-auto mb-4"
          />
          <p className="text-[#3B6D11] font-bold tracking-tight">Securely Authenticating...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden flex items-center justify-center p-6" style={{ maxWidth: '430px', margin: '0 auto' }}>

      {/* Organic Background Shapes */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 0.15, scale: 1 }}
          transition={{ duration: 1.2, ease: "easeOut" }}
          className="absolute -top-24 -right-24 w-96 h-96 rounded-full"
          style={{ background: 'radial-gradient(circle, #639922 0%, transparent 70%)' }}
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 0.1, scale: 1 }}
          transition={{ duration: 1.4, delay: 0.2, ease: "easeOut" }}
          className="absolute -bottom-32 -left-32 w-80 h-80 rounded-full"
          style={{ background: 'radial-gradient(circle, #3B6D11 0%, transparent 70%)' }}
        />
      </div>

      {/* Main Content */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.3 }}
        className="w-full relative z-10"
      >
        {!role ? (
          /* Role Selection View */
          <div className="space-y-6">
            <div className="text-center mb-10">
              <div className="inline-flex items-center justify-center mb-6 relative">
                <div className="w-20 h-20 rounded-3xl flex items-center justify-center relative shadow-xl shadow-green-900/20"
                  style={{ background: 'linear-gradient(135deg, #3B6D11 0%, #639922 100%)' }}>
                  <Leaf className="w-10 h-10 text-white" />
                </div>
              </div>
              <h1 className="text-3xl font-bold text-[#3B6D11] mb-2">Welcome to PackWise</h1>
              <p className="text-muted-foreground">Select your entry point to continue</p>
            </div>

            <div className="grid gap-4">
              <motion.button
                whileHover={{ scale: 1.02, y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setRole('customer')}
                className="group relative bg-white p-6 rounded-[24px] shadow-lg shadow-black/5 border-2 border-transparent hover:border-[#639922] transition-all text-left overflow-hidden"
              >
                <div className="flex items-center gap-5">
                  <div className="w-14 h-14 rounded-2xl bg-green-50 flex items-center justify-center text-[#3B6D11] group-hover:bg-[#3B6D11] group-hover:text-white transition-colors">
                    <User className="w-7 h-7" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-gray-900 mb-1">Customer Entry</h3>
                    <p className="text-sm text-gray-500">Log waste & track eco-impact</p>
                  </div>
                  <ChevronRight className="w-6 h-6 text-gray-300 group-hover:text-[#639922] transition-colors" />
                </div>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.02, y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setRole('processor')}
                className="group relative bg-white p-6 rounded-[24px] shadow-lg shadow-black/5 border-2 border-transparent hover:border-[#3B6D11] transition-all text-left overflow-hidden"
              >
                <div className="flex items-center gap-5">
                  <div className="w-14 h-14 rounded-2xl bg-blue-50 flex items-center justify-center text-[#3B6D11] group-hover:bg-[#3B6D11] group-hover:text-white transition-colors">
                    <Factory className="w-7 h-7" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-gray-900 mb-1">Processing Hub</h3>
                    <p className="text-sm text-gray-500">Verify & manage collections</p>
                  </div>
                  <ChevronRight className="w-6 h-6 text-gray-300 group-hover:text-[#3B6D11] transition-colors" />
                </div>
              </motion.button>
            </div>

            <p className="text-center text-xs text-muted-foreground mt-8">
              Join 5,000+ eco-warriors tracking waste daily
            </p>
          </div>
        ) : (
          /* Auth Form View */
          <>
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => setRole(null)}
              className="absolute -top-12 left-0 w-10 h-10 rounded-full bg-white shadow-md flex items-center justify-center text-gray-500"
            >
              <ArrowLeft className="w-5 h-5" />
            </motion.button>

            {/* Logo and Branding (Compact) */}
            <div className="text-center mb-8">
              <h1 className="text-2xl font-bold tracking-tight mb-1" style={{ color: '#3B6D11' }}>
                {role === 'customer' ? 'Customer Login' : 'Processing Unit'}
              </h1>
              <p className="text-muted-foreground text-sm">
                {isSignUp ? 'Create your new profile' : 'Sign in to your account'}
              </p>
            </div>

            {/* Login Form */}
            <motion.div
              layoutId="authCard"
              className="bg-white rounded-[24px] p-8 shadow-xl shadow-black/5 border border-gray-100"
            >
              <div className="space-y-4 mb-6">
                <div>
                  <label htmlFor="email" className="block mb-2 text-xs font-bold uppercase tracking-wider text-gray-400">
                    Email Address
                  </label>
                  <input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-3.5 rounded-xl border border-gray-100 bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6D11]/20 transition-all"
                  />
                </div>

                <div>
                  <label htmlFor="password" className="block mb-2 text-xs font-bold uppercase tracking-wider text-gray-400">
                    Password
                  </label>
                  <input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-3.5 rounded-xl border border-gray-100 bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6D11]/20 transition-all"
                  />
                </div>
              </div>

              {/* Action Button */}
              <div className="space-y-4">
                <motion.button
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  disabled={isLoading}
                  onClick={handleAuth}
                  className="w-full py-4 rounded-xl text-white transition-all shadow-lg shadow-green-900/10 flex items-center justify-center disabled:opacity-70 font-bold text-lg"
                  style={{ background: 'linear-gradient(135deg, #3B6D11 0%, #4a8616 100%)' }}
                >
                  {isLoading ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : null}
                  {isSignUp ? 'Get Started' : 'Access Account'}
                </motion.button>

                {/* Google Sign-In */}
                <div className="relative py-2">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-gray-100"></span>
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-white px-3 text-gray-400 font-medium tracking-tight">Social Connect</span>
                  </div>
                </div>

                <motion.button
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  disabled={isLoading}
                  onClick={handleGoogleLogin}
                  className="w-full py-3.5 rounded-xl border border-gray-100 flex items-center justify-center gap-3 hover:bg-gray-50 transition-all"
                >
                  <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-5 h-5" />
                  <span className="text-sm font-semibold text-gray-600">Google Account</span>
                </motion.button>
              </div>

              <div className="text-center mt-6">
                <a href="#" className="text-sm font-medium text-gray-400 hover:text-[#3B6D11] transition-colors">
                  Forgot password?
                </a>
              </div>
            </motion.div>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="text-center mt-8 text-sm text-gray-500"
            >
              {isSignUp ? 'Already on PackWise?' : "New to the platform?"}{' '}
              <button 
                onClick={() => setIsSignUp(!isSignUp)}
                className="font-bold underline underline-offset-4"
                style={{ color: '#3B6D11' }}
              >
                {isSignUp ? 'Sign In' : 'Create Account'}
              </button>
            </motion.p>
          </>
        )}
      </motion.div>
    </div>
  );
}

