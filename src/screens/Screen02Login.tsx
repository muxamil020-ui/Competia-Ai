import React, { useState } from 'react';
import {
  CheckCircle2,
  Lock,
  Mail,
  Eye,
  EyeOff,
  ShieldCheck,
  ArrowRight,
  AlertCircle,
  Loader2,
  User,
  Briefcase,
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { ScreenId } from '../types';
import { formatFirebaseAuthError, GOOGLE_REDIRECT_INITIATED } from '../services/competiaService';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  onRoleChange: (role: 'candidate' | 'employer' | 'admin') => void;
  onSignInGoogle: (role: 'candidate' | 'employer') => Promise<{
    user: FirebaseUser;
    resolvedRole: 'candidate' | 'employer' | 'admin';
  }>;
  onSignInEmailPassword: (email: string, password: string) => Promise<{
    user: FirebaseUser;
    resolvedRole: 'candidate' | 'employer' | 'admin';
  }>;
  onCompleteSignIn: (
    user: FirebaseUser,
    role: 'candidate' | 'employer' | 'admin',
    targetScreen?: ScreenId
  ) => Promise<void>;
}

export const Screen02Login: React.FC<ScreenProps> = ({
  onNavigate,
  onRoleChange,
  onSignInGoogle,
  onSignInEmailPassword,
  onCompleteSignIn,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginPortalMode, setLoginPortalMode] = useState<'candidate' | 'employer'>('candidate');
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setIsLoading(true);
    try {
      const { user, resolvedRole } = await onSignInEmailPassword(email, password);
      onRoleChange(resolvedRole);
      await onCompleteSignIn(user, resolvedRole);
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setIsGoogleLoading(true);
    let redirecting = false;
    try {
      const { user, resolvedRole } = await onSignInGoogle(loginPortalMode);
      onRoleChange(resolvedRole);
      await onCompleteSignIn(user, resolvedRole);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes(GOOGLE_REDIRECT_INITIATED)) {
        redirecting = true;
      } else {
        setAuthError(formatFirebaseAuthError(err));
      }
    } finally {
      if (!redirecting) {
        setIsGoogleLoading(false);
      }
    }
  };

  return (
    <div className="flex-1 flex flex-col w-full py-3 @xl:py-8 px-2 @xl:px-4">
      <div className="w-full max-w-md m-auto bg-white rounded-2xl border border-slate-200 shadow-xl p-5 @lg:p-8">
        <div className="text-center mb-5">
          <div className="inline-flex w-12 h-12 rounded-xl bg-[#0F1E36] items-center justify-center text-white shadow-md mb-3">
            <CheckCircle2 className="w-7 h-7 text-emerald-400" />
          </div>
          <h2 className="text-xl @lg:text-2xl font-bold text-slate-900 tracking-tight">
            Sign in to Competia AI
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Sign in with your account credentials or Google to open your workspace.
          </p>
        </div>

        {/* Portal Role Selector */}
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl mb-4 text-xs font-bold">
          <button
            type="button"
            onClick={() => setLoginPortalMode('candidate')}
            className={`py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
              loginPortalMode === 'candidate'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <User className="w-3.5 h-3.5 text-blue-600" />
            <span>Candidate / Admin</span>
          </button>
          <button
            type="button"
            onClick={() => setLoginPortalMode('employer')}
            className={`py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
              loginPortalMode === 'employer'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5 text-indigo-600" />
            <span>Employer / Company</span>
          </button>
        </div>

        {authError && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{authError}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={isGoogleLoading || isLoading}
          className="w-full py-2.5 px-4 border-2 border-slate-300 hover:border-blue-500 hover:bg-blue-50/40 text-slate-800 font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-2 mb-5 disabled:opacity-60 shadow-2xs"
        >
          {isGoogleLoading ? (
            <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
          ) : (
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
            </svg>
          )}
          <span>
            {isGoogleLoading
              ? 'Connecting Account...'
              : loginPortalMode === 'employer'
              ? 'Continue with Google (Employer)'
              : 'Continue with Google'}
          </span>
        </button>

        <div className="relative my-4">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200"></div>
          </div>
          <div className="relative flex justify-center text-[10px] uppercase">
            <span className="bg-white px-2 text-slate-400 font-semibold">Or Email &amp; Password</span>
          </div>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Mail className="w-4 h-4" />
              </div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="name@company.com"
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-sans"
              />
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-1 mb-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Password
              </label>
              <button
                type="button"
                onClick={() => onNavigate(4)}
                className="text-xs text-blue-600 hover:text-blue-800 font-medium"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="Enter your password"
                className="w-full pl-9 pr-10 py-2 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-mono"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading || isGoogleLoading}
            className="w-full py-2.5 px-4 bg-[#0F1E36] hover:bg-blue-950 text-white font-semibold text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 group disabled:opacity-60"
          >
            {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{isLoading ? 'Signing In...' : 'Sign In'}</span>
            {!isLoading && <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />}
          </button>
        </form>

        <div className="mt-6 text-center text-xs text-slate-500">
          <span>Don&apos;t have an account? </span>
          <button
            onClick={() => onNavigate(3)}
            className="text-blue-600 hover:underline font-semibold"
          >
            Create account
          </button>
        </div>

        <div className="mt-5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 leading-relaxed space-y-1">
          <div className="font-bold text-slate-800">Role-Based &amp; Admin Access</div>
          <p>
            Candidates, Employers, and Administrators sign in directly with Email &amp; Password or Google. Use <span className="font-semibold text-slate-700">Forgot password?</span> above to receive an email OTP for password reset.
          </p>
          <p className="text-slate-500">
            Admin portal access is pre-assigned to{' '}
            <span className="font-mono font-semibold text-slate-700">muxamil020@gmail.com</span>. Once signed in, you can create dedicated Email/Password Admin credentials under{' '}
            <span className="font-semibold text-slate-700">Admin &rarr; Access Control</span>.
          </p>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
          <span>Firebase Authentication &amp; OTP Password Recovery</span>
        </div>
      </div>
    </div>
  );
};
