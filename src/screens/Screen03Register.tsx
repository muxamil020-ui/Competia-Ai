import React, { useState } from 'react';
import {
  CheckCircle2,
  Lock,
  Mail,
  User,
  Phone,
  Briefcase,
  ArrowRight,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { ScreenId, CandidateProfile } from '../types';
import { formatFirebaseAuthError, GOOGLE_REDIRECT_INITIATED } from '../services/competiaService';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  onRoleChange: (role: 'candidate' | 'employer' | 'admin') => void;
  candidateProfile?: CandidateProfile;
  setCandidateProfile?: React.Dispatch<React.SetStateAction<CandidateProfile>>;
  onSignInGoogle: (role: 'candidate' | 'employer') => Promise<{
    user: FirebaseUser;
    resolvedRole: 'candidate' | 'employer' | 'admin';
  }>;
  onRegisterEmailPassword: (payload: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    role: 'candidate' | 'employer';
  }) => Promise<FirebaseUser>;
  onCompleteSignIn: (
    user: FirebaseUser,
    role: 'candidate' | 'employer' | 'admin',
    targetScreen?: ScreenId
  ) => Promise<void>;
}

export const Screen03Register: React.FC<ScreenProps> = ({
  onNavigate,
  onRoleChange,
  setCandidateProfile,
  onSignInGoogle,
  onRegisterEmailPassword,
  onCompleteSignIn,
}) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState<'candidate' | 'employer'>('candidate');
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const getPasswordStrength = (pass: string) => {
    if (pass.length === 0) return { label: 'Empty', color: 'bg-slate-200', pct: 0 };
    if (pass.length < 6) return { label: 'Weak', color: 'bg-rose-500', pct: 25 };
    if (pass.length < 10) return { label: 'Fair', color: 'bg-amber-500', pct: 50 };
    if (/[A-Z]/.test(pass) && /[0-9]/.test(pass) && /[^A-Za-z0-9]/.test(pass)) {
      return { label: 'Strong', color: 'bg-emerald-500', pct: 100 };
    }
    return { label: 'Good', color: 'bg-blue-500', pct: 75 };
  };

  const strength = getPasswordStrength(password);

  const handleGoogleContinue = async () => {
    setErrorMsg(null);
    setIsGoogleLoading(true);
    let redirecting = false;
    try {
      const { user, resolvedRole } = await onSignInGoogle(selectedRole);
      onRoleChange(resolvedRole);
      if (setCandidateProfile && resolvedRole === 'candidate') {
        setCandidateProfile((prev) => ({
          ...prev,
          fullName: user.displayName || prev.fullName,
          email: user.email || prev.email,
        }));
      }
      const nextScreen: ScreenId =
        resolvedRole === 'admin' ? 29 : resolvedRole === 'employer' ? 20 : 5;
      await onCompleteSignIn(user, resolvedRole, nextScreen);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes(GOOGLE_REDIRECT_INITIATED)) {
        redirecting = true;
      } else {
        setErrorMsg(formatFirebaseAuthError(err));
      }
    } finally {
      if (!redirecting) {
        setIsGoogleLoading(false);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    setErrorMsg(null);
    setIsLoading(true);
    try {
      const user = await onRegisterEmailPassword({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        role: selectedRole,
      });

      if (setCandidateProfile && selectedRole === 'candidate') {
        setCandidateProfile((prev) => ({
          ...prev,
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          passportId: `CP-PK-2026-${user.uid.slice(0, 6).toUpperCase()}`,
        }));
      }
      onRoleChange(selectedRole);
      const nextScreen: ScreenId = selectedRole === 'employer' ? 20 : 5;
      await onCompleteSignIn(user, selectedRole, nextScreen);
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col w-full py-3 @xl:py-8 px-2 @xl:px-4">
      <div className="w-full max-w-lg m-auto bg-white rounded-2xl border border-slate-200 shadow-xl p-5 @lg:p-8">
        <div className="text-center mb-5 @lg:mb-6">
          <div className="inline-flex w-12 h-12 rounded-xl bg-[#0F1E36] items-center justify-center text-white shadow-md mb-3">
            <CheckCircle2 className="w-7 h-7 text-emerald-400" />
          </div>
          <h2 className="text-xl @lg:text-2xl font-bold text-slate-900 tracking-tight">
            Create your account
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Register as a Candidate or Employer to unlock verified assessments and hiring tools.
          </p>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="mb-5 @lg:mb-6">
          <label className="block text-xs font-semibold text-slate-700 mb-2">Select Account Role</label>
          <div className="grid grid-cols-1 @lg:grid-cols-2 gap-2.5 @lg:gap-3">
            <button
              type="button"
              onClick={() => setSelectedRole('candidate')}
              className={`p-3 rounded-xl border text-left flex items-start gap-3 transition-all ${
                selectedRole === 'candidate'
                  ? 'border-blue-600 bg-blue-50/60 ring-2 ring-blue-600/20'
                  : 'border-slate-200 hover:border-slate-300 bg-slate-50'
              }`}
            >
              <div className={`p-2 rounded-lg shrink-0 ${selectedRole === 'candidate' ? 'bg-blue-600 text-white' : 'bg-white text-slate-500'}`}>
                <User className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900">Job Seeker / Candidate</div>
                <div className="text-[11px] text-slate-500">Take practical tasks &amp; build verified passport</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSelectedRole('employer')}
              className={`p-3 rounded-xl border text-left flex items-start gap-3 transition-all ${
                selectedRole === 'employer'
                  ? 'border-indigo-600 bg-indigo-50/60 ring-2 ring-indigo-600/20'
                  : 'border-slate-200 hover:border-slate-300 bg-slate-50'
              }`}
            >
              <div className={`p-2 rounded-lg shrink-0 ${selectedRole === 'employer' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-500'}`}>
                <Briefcase className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900">Employer / HR Recruiter</div>
                <div className="text-[11px] text-slate-500">
                  Post vacancies &amp; inspect evidence · Requires Admin login approval
                </div>
              </div>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={handleGoogleContinue}
          disabled={isGoogleLoading || isLoading}
          className="w-full py-2.5 px-4 border-2 border-slate-300 hover:border-blue-500 hover:bg-blue-50/40 text-slate-800 font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-2 mb-5 disabled:opacity-60"
        >
          {isGoogleLoading && <Loader2 className="w-4 h-4 animate-spin text-blue-600" />}
          <span>
            {isGoogleLoading
              ? 'Creating Account...'
              : `Continue with Google as ${selectedRole === 'candidate' ? 'Candidate' : 'Employer'}`}
          </span>
        </button>

        <div className="relative my-4">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200"></div>
          </div>
          <div className="relative flex justify-center text-[10px] uppercase">
            <span className="bg-white px-2 text-slate-400 font-semibold">
              Or Register with Email &amp; Password
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                placeholder="Your full legal name"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 @lg:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  placeholder="name@example.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
              <div className="relative">
                <Phone className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-mono text-xs"
                  placeholder="+92 300 0000000"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 @lg:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="Min. 6 characters"
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Confirm Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  placeholder="Re-enter password"
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-mono"
                />
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="text-slate-500">Password strength:</span>
              <span className="font-semibold text-slate-700">{strength.label}</span>
            </div>
            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full ${strength.color} transition-all duration-300`}
                style={{ width: `${strength.pct}%` }}
              ></div>
            </div>
          </div>

          <div className="flex items-start gap-2 pt-1 text-xs text-slate-600">
            <input
              type="checkbox"
              id="terms"
              checked={agreedTerms}
              onChange={(e) => setAgreedTerms(e.target.checked)}
              required
              className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <label htmlFor="terms" className="cursor-pointer">
              I agree to the <span className="text-blue-600 font-semibold">Terms of Service</span>,{' '}
              <span className="text-blue-600 font-semibold">Privacy Policy</span>, and consent-based assessment integrity rules.
            </label>
          </div>

          <button
            type="submit"
            disabled={!agreedTerms || isLoading || isGoogleLoading}
            className="w-full py-2.5 px-4 bg-[#0F1E36] hover:bg-blue-950 text-white font-semibold text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 group disabled:opacity-50"
          >
            {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{isLoading ? 'Creating Account...' : 'Create Account'}</span>
            {!isLoading && <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />}
          </button>
        </form>

        <div className="mt-6 text-center text-xs text-slate-500">
          <span>Already have an account? </span>
          <button
            onClick={() => onNavigate(2)}
            className="text-blue-600 hover:underline font-semibold"
          >
            Sign in
          </button>
        </div>
      </div>
    </div>
  );
};
