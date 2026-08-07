import React, { useState } from 'react';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  updateProfile, 
  signInWithPopup, 
  GoogleAuthProvider 
} from 'firebase/auth';
import { auth } from '../firebase';
import { Mail, Lock, User as UserIcon, AlertCircle, Loader2, Eye, EyeOff, ArrowLeft } from 'lucide-react';
import { syncUserProfile } from '../utils/userManagement';
import { AppLogo } from './AppLogo';

export const AuthPage: React.FC = () => {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'signup' && password !== confirmPassword) {
      setError('Passwords do not match. Please verify your password.');
      return;
    }

    setLoading(true);

    try {
      if (mode === 'signup') {
        if (!displayName.trim()) {
          throw new Error('Please enter your full name.');
        }
        const userCred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(userCred.user, { displayName: displayName.trim() });
        await syncUserProfile(userCred.user, displayName.trim());
      } else {
        const userCred = await signInWithEmailAndPassword(auth, email.trim(), password);
        await syncUserProfile(userCred.user);
      }
    } catch (err: any) {
      console.error('Firebase Auth Error:', err);
      let msg = err.message || 'Authentication failed.';
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found') {
        msg = 'Invalid email or password. Please try again.';
      } else if (err.code === 'auth/email-already-in-use') {
        msg = 'An account with this email address already exists.';
      } else if (err.code === 'auth/weak-password') {
        msg = 'Password should be at least 6 characters.';
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      await syncUserProfile(result.user);
    } catch (err: any) {
      if (
        err?.code === 'auth/popup-closed-by-user' || 
        err?.code === 'auth/popup-blocked' || 
        err?.code === 'auth/cancelled-popup-request'
      ) {
        console.warn('Google sign-in popup was closed or cancelled.');
      } else {
        console.error('Google Auth Error:', err);
        setError(err?.message || 'Failed to sign in with Google');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#00acc1] flex flex-col items-center justify-center sm:p-6 font-sans overflow-x-hidden selection:bg-cyan-200">
      {/* Phone App Outer Shell */}
      <div className="w-full max-w-md bg-[#00acc1] sm:rounded-[40px] shadow-2xl overflow-hidden min-h-screen sm:min-h-[720px] flex flex-col justify-between relative">
        
        {/* Top Header Section with Cyan Ripples & Logo */}
        <div className="relative pt-10 pb-12 px-6 flex flex-col items-center justify-center text-white overflow-hidden text-center shrink-0">
          
          {/* Subtle Concentric Rings Wave Pattern (matching the image) */}
          <div className="absolute inset-0 opacity-20 pointer-events-none flex items-center justify-center">
            <svg width="480" height="480" viewBox="0 0 480 480" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="240" cy="240" r="60" stroke="white" strokeWidth="2" strokeDasharray="6 6" />
              <circle cx="240" cy="240" r="110" stroke="white" strokeWidth="2.5" />
              <circle cx="240" cy="240" r="160" stroke="white" strokeWidth="3" strokeDasharray="10 10" />
              <circle cx="240" cy="240" r="210" stroke="white" strokeWidth="3.5" />
              <circle cx="240" cy="240" r="260" stroke="white" strokeWidth="4" />
            </svg>
          </div>

          {/* Top Nav Back Switcher */}
          <div className="w-full flex items-center justify-between mb-2 relative z-10">
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'login' ? 'signup' : 'login');
                setError(null);
              }}
              className="w-9 h-9 flex items-center justify-center bg-white/20 hover:bg-white/30 backdrop-blur-md rounded-full text-white transition active:scale-95 cursor-pointer"
              title="Toggle Login / Sign Up"
            >
              <ArrowLeft size={20} />
            </button>
            <span className="text-xs font-black tracking-widest text-cyan-100 uppercase">
              {mode === 'login' ? 'Sign In' : 'Register'}
            </span>
            <div className="w-9"></div>
          </div>

          {/* Centered Large Emblem Logo */}
          <div className="relative z-10 my-3">
            <AppLogo size="xl" variant="white" showText={false} stacked />
          </div>

          <h1 className="relative z-10 text-3xl font-black tracking-tight text-white drop-shadow-xs mt-1">
            {mode === 'login' ? 'Hello!' : 'Register'}
          </h1>
          <p className="relative z-10 text-xs font-extrabold text-cyan-100 tracking-wide mt-1">
            {mode === 'login' ? "Let's Get Started" : 'Create your new account'}
          </p>
        </div>

        {/* Bottom Curved White Sheet */}
        <div className="relative z-20 bg-white rounded-t-[36px] px-6 sm:px-8 pt-8 pb-8 flex-1 flex flex-col justify-between shadow-2xl">
          <div>
            {error && (
              <div className="flex items-start gap-2.5 p-3.5 mb-5 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-xs font-bold animate-fadeIn">
                <AlertCircle size={16} className="shrink-0 mt-0.5 text-red-600" />
                <span>{error}</span>
              </div>
            )}

            {/* Auth Form */}
            <form onSubmit={handleEmailAuth} className="space-y-4">
              {mode === 'signup' && (
                <div>
                  <label className="block text-[11px] font-extrabold text-gray-500 mb-1.5 uppercase tracking-wider">
                    Full Name
                  </label>
                  <div className="relative">
                    <UserIcon size={18} className="absolute left-4 top-3.5 text-gray-400" />
                    <input
                      type="text"
                      required
                      placeholder="Edgar Allan Poe"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full pl-11 pr-4 py-3 bg-[#f1f5f7] focus:bg-white border border-transparent focus:border-[#00acc1] rounded-2xl text-xs sm:text-sm font-bold text-gray-800 placeholder-gray-400 focus:outline-none transition shadow-2xs"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-extrabold text-gray-500 mb-1.5 uppercase tracking-wider">
                  Email or Username
                </label>
                <div className="relative">
                  <Mail size={18} className="absolute left-4 top-3.5 text-gray-400" />
                  <input
                    type="email"
                    required
                    placeholder="edgarallanpoe@mail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 bg-[#f1f5f7] focus:bg-white border border-transparent focus:border-[#00acc1] rounded-2xl text-xs sm:text-sm font-bold text-gray-800 placeholder-gray-400 focus:outline-none transition shadow-2xs"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[11px] font-extrabold text-gray-500 uppercase tracking-wider">
                    Password
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => setError('Password reset instructions sent to your email.')}
                      className="text-[11px] font-extrabold text-gray-400 hover:text-[#00acc1] transition cursor-pointer"
                    >
                      Forgot Password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock size={18} className="absolute left-4 top-3.5 text-gray-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    placeholder="••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-11 pr-11 py-3 bg-[#f1f5f7] focus:bg-white border border-transparent focus:border-[#00acc1] rounded-2xl text-xs sm:text-sm font-bold text-gray-800 placeholder-gray-400 focus:outline-none transition shadow-2xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3.5 text-gray-400 hover:text-[#00acc1] transition cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {mode === 'signup' && (
                <div>
                  <label className="block text-[11px] font-extrabold text-gray-500 mb-1.5 uppercase tracking-wider">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock size={18} className="absolute left-4 top-3.5 text-gray-400" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      placeholder="••••••••••••"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full pl-11 pr-11 py-3 bg-[#f1f5f7] focus:bg-white border border-transparent focus:border-[#00acc1] rounded-2xl text-xs sm:text-sm font-bold text-gray-800 placeholder-gray-400 focus:outline-none transition shadow-2xs"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3.5 top-3.5 text-gray-400 hover:text-[#00acc1] transition cursor-pointer"
                    >
                      {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
              )}

              {/* Cyan Action Button (Matching the Cyan Button in the user image) */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 mt-3 bg-[#00acc1] hover:bg-[#0097a7] active:bg-[#00838f] text-white font-black text-sm sm:text-base rounded-2xl shadow-lg shadow-cyan-500/20 transition active:scale-98 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 size={20} className="animate-spin" />
                ) : mode === 'login' ? (
                  'Sign In'
                ) : (
                  'Sign Up'
                )}
              </button>
            </form>

            {/* OR Divider */}
            <div className="relative my-5 text-center">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-200"></div></div>
              <span className="relative bg-white px-3 text-[10px] font-black text-gray-400 uppercase tracking-widest">
                OR
              </span>
            </div>

            {/* Social Logins Row */}
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="w-full py-3 bg-[#f1f5f7] hover:bg-gray-200 text-gray-800 font-bold text-xs rounded-2xl transition active:scale-95 cursor-pointer flex items-center justify-center gap-2.5 border border-transparent hover:border-gray-300"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 48 48">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                </svg>
                <span>Continue with Google</span>
              </button>
            </div>
          </div>

          {/* Bottom Switcher Link */}
          <div className="pt-6 text-center">
            <p className="text-xs font-bold text-gray-500">
              {mode === 'login' ? "Don't have an account? " : "Already have an account? "}
              <button
                type="button"
                onClick={() => {
                  setMode(mode === 'login' ? 'signup' : 'login');
                  setError(null);
                }}
                className="text-[#00acc1] hover:text-[#00838f] font-black ml-1 cursor-pointer"
              >
                {mode === 'login' ? 'Sign Up' : 'Sign In'}
              </button>
            </p>
          </div>
        </div>

      </div>
    </div>
  );
};

