import React, { useState, useEffect, useRef, useCallback } from 'react';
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
  KeyRound,
  RefreshCw,
  User,
  Briefcase,
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { ScreenId } from '../types';
import {
  formatFirebaseAuthError,
  sendOtpChallenge,
  verifyOtpChallenge,
  OtpDispatchResponse,
} from '../services/competiaService';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  onRoleChange: (role: 'candidate' | 'employer' | 'admin') => void;
  firebaseUser?: FirebaseUser | null;
  otpVerified?: boolean;
  activeRole?: 'candidate' | 'employer' | 'admin';
  onSignInGoogle: (role: 'candidate' | 'employer') => Promise<{
    user: FirebaseUser;
    resolvedRole: 'candidate' | 'employer' | 'admin';
  }>;
  onSignInEmailPassword: (email: string, password: string) => Promise<{
    user: FirebaseUser;
    resolvedRole: 'candidate' | 'employer' | 'admin';
  }>;
  onCompleteOtpVerification: (
    user: FirebaseUser,
    role: 'candidate' | 'employer' | 'admin',
    targetScreen?: ScreenId
  ) => Promise<void>;
  onSignOut?: () => Promise<void> | void;
}

export const Screen02Login: React.FC<ScreenProps> = ({
  onNavigate,
  onRoleChange,
  firebaseUser,
  otpVerified,
  activeRole = 'candidate',
  onSignInGoogle,
  onSignInEmailPassword,
  onCompleteOtpVerification,
  onSignOut,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginPortalMode, setLoginPortalMode] = useState<'candidate' | 'employer'>('candidate');
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Post-login 2FA OTP challenge state
  const [pendingUser, setPendingUser] = useState<FirebaseUser | null>(null);
  const [pendingRole, setPendingRole] = useState<'candidate' | 'employer' | 'admin'>('candidate');
  const [otpChallenge, setOtpChallenge] = useState<OtpDispatchResponse | null>(null);
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [cooldown, setCooldown] = useState(0);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);

  const autoDispatchedUidRef = useRef<string | null>(null);
  const inFlightDispatchRef = useRef(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const initiatePostLoginOtp = useCallback(
    async (user: FirebaseUser, role: 'candidate' | 'employer' | 'admin') => {
      const targetEmail = (user.email || email).trim();
      if (!targetEmail) {
        throw new Error('Authenticated account does not expose an email address for OTP.');
      }
      inFlightDispatchRef.current = true;
      autoDispatchedUidRef.current = user.uid;
      setPendingUser(user);
      setPendingRole(role);
      setIsSendingOtp(true);
      try {
        const challenge = await sendOtpChallenge({
          email: targetEmail,
          purpose: 'login',
          fullName: user.displayName || undefined,
          isResend: false,
        });
        setOtpChallenge(challenge);
        setOtpDigits(['', '', '', '', '', '']);
        setCooldown(challenge.cooldownSeconds || 60);
      } catch (err) {
        autoDispatchedUidRef.current = null;
        throw err;
      } finally {
        inFlightDispatchRef.current = false;
        setIsSendingOtp(false);
      }
    },
    [email]
  );

  // If Firebase session exists (e.g. reload or returning unverified employer/candidate), auto-dispatch OTP cleanly
  useEffect(() => {
    if (!firebaseUser || otpVerified || !firebaseUser.email) {
      if (!firebaseUser) {
        autoDispatchedUidRef.current = null;
      }
      return;
    }

    setPendingUser((prev) => prev || firebaseUser);
    setPendingRole(activeRole);

    if (
      !otpChallenge &&
      !inFlightDispatchRef.current &&
      autoDispatchedUidRef.current !== firebaseUser.uid
    ) {
      void initiatePostLoginOtp(firebaseUser, activeRole).catch((err) => {
        setAuthError(
          err instanceof Error ? err.message : 'Unable to send OTP verification code.'
        );
      });
    }
  }, [firebaseUser, otpVerified, activeRole, otpChallenge, initiatePostLoginOtp]);

  const handleSendPendingOtp = async () => {
    if (!pendingUser) return;
    setAuthError(null);
    try {
      await initiatePostLoginOtp(pendingUser, pendingRole);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to send OTP verification code.');
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setIsLoading(true);
    inFlightDispatchRef.current = true;
    try {
      const { user, resolvedRole } = await onSignInEmailPassword(email, password);
      onRoleChange(resolvedRole);
      await initiatePostLoginOtp(user, resolvedRole);
    } catch (err) {
      inFlightDispatchRef.current = false;
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setIsGoogleLoading(true);
    inFlightDispatchRef.current = true;
    try {
      const { user, resolvedRole } = await onSignInGoogle(loginPortalMode);
      onRoleChange(resolvedRole);
      await initiatePostLoginOtp(user, resolvedRole);
    } catch (err) {
      inFlightDispatchRef.current = false;
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleResendOtp = async () => {
    const targetEmail = (pendingUser?.email || email).trim();
    if (!targetEmail || cooldown > 0 || isSendingOtp) return;
    setAuthError(null);
    setIsSendingOtp(true);
    try {
      const challenge = await sendOtpChallenge({
        email: targetEmail,
        purpose: 'login',
        fullName: pendingUser?.displayName || undefined,
        isResend: true,
      });
      setOtpChallenge(challenge);
      setOtpDigits(['', '', '', '', '', '']);
      setCooldown(challenge.cooldownSeconds || 60);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to resend OTP code.');
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingUser || !otpChallenge) {
      setAuthError('Please request a fresh OTP code.');
      return;
    }
    const code = otpDigits.join('');
    if (!/^\d{6}$/.test(code)) {
      setAuthError('Please enter all 6 digits of your verification code.');
      return;
    }
    setAuthError(null);
    setIsVerifyingOtp(true);
    try {
      await verifyOtpChallenge({
        challengeId: otpChallenge.challengeId,
        email: pendingUser.email || email.trim(),
        code,
      });
      await onCompleteOtpVerification(pendingUser, pendingRole);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Invalid verification code.');
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const handleOtpDigitChange = (idx: number, val: string) => {
    const clean = val.replace(/\D/g, '').slice(-1);
    const next = [...otpDigits];
    next[idx] = clean;
    setOtpDigits(next);
    if (clean && idx < 5) {
      const nextInput = document.getElementById(`login-otp-${idx + 1}`);
      nextInput?.focus();
    }
  };

  // Post-Login OTP Step View
  if (pendingUser) {
    return (
      <div className="flex-1 flex flex-col w-full py-4 @xl:py-10 px-2 @xl:px-4">
        <div className="w-full max-w-md m-auto bg-white rounded-2xl border border-slate-200 shadow-xl p-5 @lg:p-8">
          <div className="text-center mb-6">
            <div className="inline-flex w-12 h-12 rounded-xl bg-blue-50 border border-blue-200 items-center justify-center text-blue-700 shadow-xs mb-3">
              <KeyRound className="w-6 h-6" />
            </div>
            <h2 className="text-xl @lg:text-2xl font-bold text-slate-900 tracking-tight">
              Verify Your Sign-In
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Two-factor security step for{' '}
              <span className="font-semibold text-slate-800">
                {otpChallenge?.maskedTarget || pendingUser.email}
              </span>
            </p>
          </div>

          {authError && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          {!otpChallenge ? (
            <div className="space-y-4">
              <p className="text-xs text-slate-600 text-center">
                Your session is signed in as <strong>{pendingUser.email}</strong>. Send a 6-digit verification code to unlock your workspace.
              </p>
              <button
                type="button"
                disabled={isSendingOtp || isLoading || isGoogleLoading}
                onClick={() => void handleSendPendingOtp()}
                className="w-full py-2.5 px-4 bg-[#0F1E36] hover:bg-blue-950 text-white font-semibold text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {(isSendingOtp || isLoading || isGoogleLoading) && (
                  <Loader2 className="w-4 h-4 animate-spin" />
                )}
                <span>
                  {isSendingOtp || isLoading || isGoogleLoading
                    ? 'Sending OTP...'
                    : 'Send 6-Digit OTP Code'}
                </span>
                {!(isSendingOtp || isLoading || isGoogleLoading) && (
                  <ArrowRight className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={async () => {
                  autoDispatchedUidRef.current = null;
                  setPendingUser(null);
                  setOtpChallenge(null);
                  setAuthError(null);
                  await onSignOut?.();
                }}
                className="w-full py-2 text-xs text-slate-500 hover:text-slate-800 font-medium"
              >
                Sign in with another account
              </button>
            </div>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-5">
              {otpChallenge.emailSent ? (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                  A 6-digit single-use verification code was dispatched to your inbox. Expires in 10 minutes.
                </div>
              ) : (
                otpChallenge.relayCode && (
                  <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 space-y-1">
                    <div className="font-bold">Built-In 2FA Verification Code</div>
                    <p className="text-[11px] text-blue-800 leading-relaxed">
                      {otpChallenge.deliveryNote ||
                        "Server issued a cryptographic single-use OTP directly via Competia's built-in relay. Click the code badge to autofill."}
                    </p>
                    <div className="pt-1 flex items-center justify-between">
                      <span className="text-[11px] font-semibold">Active Verification Code:</span>
                      <button
                        type="button"
                        onClick={() => setOtpDigits(otpChallenge.relayCode!.split(''))}
                        className="font-mono font-black text-sm tracking-widest px-2.5 py-1 rounded bg-white border border-blue-300 text-blue-800 hover:bg-blue-100"
                        title="Click to enter verification code"
                      >
                        {otpChallenge.relayCode}
                      </button>
                    </div>
                  </div>
                )
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Enter 6-Digit Verification Code
                </label>
                <div className="grid grid-cols-6 gap-1.5 @lg:gap-2">
                  {otpDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      id={`login-otp-${idx}`}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                      className="w-full h-11 @lg:h-12 text-center text-base @lg:text-lg font-mono font-bold border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500 bg-slate-50"
                    />
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>
                  {cooldown > 0 ? `Resend available in ${cooldown}s` : 'Code not received?'}
                </span>
                <button
                  type="button"
                  disabled={cooldown > 0 || isSendingOtp}
                  onClick={() => void handleResendOtp()}
                  className="text-blue-600 font-semibold hover:underline disabled:text-slate-400 disabled:no-underline inline-flex items-center gap-1"
                >
                  <RefreshCw className={`w-3 h-3 ${isSendingOtp ? 'animate-spin' : ''}`} />
                  <span>{isSendingOtp ? 'Sending...' : 'Resend OTP'}</span>
                </button>
              </div>

              <button
                type="submit"
                disabled={isVerifyingOtp}
                className="w-full py-2.5 px-4 bg-[#0F1E36] hover:bg-blue-950 text-white font-semibold text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {isVerifyingOtp && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{isVerifyingOtp ? 'Verifying OTP...' : 'Verify & Open Workspace'}</span>
              </button>

              <button
                type="button"
                onClick={async () => {
                  autoDispatchedUidRef.current = null;
                  setPendingUser(null);
                  setOtpChallenge(null);
                  setAuthError(null);
                  await onSignOut?.();
                }}
                className="w-full py-1.5 text-xs text-slate-500 hover:text-slate-800 font-medium"
              >
                Sign in with another account
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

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
            Authenticate with your account credentials followed by two-factor OTP verification.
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
            <span>{isLoading ? 'Authenticating...' : 'Sign In & Verify OTP'}</span>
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
            Candidates, Employers, and Administrators sign in here with Email &amp; Password or Google, followed by the same 2FA OTP step.
          </p>
          <p className="text-slate-500">
            Admin portal access is pre-assigned to{' '}
            <span className="font-mono font-semibold text-slate-700">muxamil020@gmail.com</span>. Once signed in, you can create dedicated Email/Password Admin credentials under{' '}
            <span className="font-semibold text-slate-700">Admin &rarr; Access Control</span>.
          </p>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
          <span>Firebase Authentication &amp; Server-Verified 2FA OTP</span>
        </div>
      </div>
    </div>
  );
};
