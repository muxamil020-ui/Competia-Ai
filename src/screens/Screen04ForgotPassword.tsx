import React, { useState, useEffect } from 'react';
import {
  Mail,
  ArrowRight,
  Check,
  KeyRound,
  ArrowLeft,
  AlertCircle,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { ScreenId } from '../types';
import {
  sendOtpChallenge,
  verifyOtpChallenge,
  sendPasswordResetViaFirebase,
  formatFirebaseAuthError,
  OtpDispatchResponse,
} from '../services/competiaService';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
}

export const Screen04ForgotPassword: React.FC<ScreenProps> = ({ onNavigate }) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [email, setEmail] = useState('');
  const [otpChallenge, setOtpChallenge] = useState<OtpDispatchResponse | null>(null);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [cooldown, setCooldown] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleSendResetOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsLoading(true);
    try {
      const challenge = await sendOtpChallenge({
        email: email.trim(),
        purpose: 'reset',
        isResend: false,
      });
      setOtpChallenge(challenge);
      setOtp(['', '', '', '', '', '']);
      setCooldown(challenge.cooldownSeconds || 60);
      setStep(2);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to initiate password reset.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyAndDispatchFirebaseReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpChallenge) return;
    const code = otp.join('');
    if (!/^\d{6}$/.test(code)) {
      setErrorMsg('Enter all 6 digits of your verification code.');
      return;
    }
    setErrorMsg(null);
    setIsLoading(true);
    try {
      await verifyOtpChallenge({
        challengeId: otpChallenge.challengeId,
        email: email.trim(),
        code,
      });
      await sendPasswordResetViaFirebase(email.trim());
      setStep(3);
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    setErrorMsg(null);
    try {
      const challenge = await sendOtpChallenge({
        email: email.trim(),
        purpose: 'reset',
        isResend: true,
      });
      setOtpChallenge(challenge);
      setOtp(['', '', '', '', '', '']);
      setCooldown(challenge.cooldownSeconds || 60);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to resend code.');
    }
  };

  const handleOtpDigitChange = (idx: number, val: string) => {
    const clean = val.replace(/\D/g, '').slice(-1);
    const next = [...otp];
    next[idx] = clean;
    setOtp(next);
    if (clean && idx < 5) {
      document.getElementById(`reset-otp-${idx + 1}`)?.focus();
    }
  };

  return (
    <div className="flex-1 flex flex-col w-full py-3 @xl:py-8 px-2 @xl:px-4">
      <div className="w-full max-w-md m-auto bg-white rounded-2xl border border-slate-200 shadow-xl p-5 @lg:p-8">
        <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-800">Password Recovery</div>
              <div className="text-[11px] text-slate-500">Step {step} of 3</div>
            </div>
          </div>
          {step === 2 && (
            <button
              onClick={() => setStep(1)}
              className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
          )}
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {step === 1 && (
          <div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">Reset your password</h3>
            <p className="text-xs text-slate-500 mb-6 leading-relaxed">
              Enter your registered email address. We will issue a 6-digit OTP before sending a Firebase password recovery link.
            </p>

            <form onSubmit={handleSendResetOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Registered Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                    placeholder="name@company.com"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 px-4 bg-[#0F1E36] hover:bg-blue-950 text-white font-semibold text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{isLoading ? 'Sending OTP...' : 'Send Verification OTP'}</span>
                {!isLoading && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>
          </div>
        )}

        {step === 2 && otpChallenge && (
          <div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">Enter Verification Code</h3>
            <p className="text-xs text-slate-500 mb-4 break-words">
              If an account exists for <span className="font-semibold text-slate-800">{otpChallenge.maskedTarget}</span>, a 6-digit OTP has been issued.
            </p>

            {!otpChallenge.emailSent && otpChallenge.relayCode && (
              <div className="mb-4 p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 space-y-1">
                <div className="font-bold">Built-In 2FA Verification Code</div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] font-semibold">Verification Code:</span>
                  <button
                    type="button"
                    onClick={() => setOtp(otpChallenge.relayCode!.split(''))}
                    className="font-mono font-black text-sm tracking-widest px-2.5 py-1 rounded bg-white border border-blue-300 text-blue-800 hover:bg-blue-100"
                  >
                    {otpChallenge.relayCode}
                  </button>
                </div>
              </div>
            )}

            <form onSubmit={handleVerifyAndDispatchFirebaseReset} className="space-y-6">
              <div className="grid grid-cols-6 gap-1.5 @lg:gap-2">
                {otp.map((digit, idx) => (
                  <input
                    key={idx}
                    id={`reset-otp-${idx}`}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                    className="w-full h-11 @lg:h-12 text-center text-base @lg:text-lg font-mono font-bold border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500 bg-slate-50"
                  />
                ))}
              </div>

              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>{cooldown > 0 ? `Resend in ${cooldown}s` : 'Did not receive code?'}</span>
                <button
                  type="button"
                  disabled={cooldown > 0}
                  onClick={() => void handleResend()}
                  className="text-blue-600 font-semibold hover:underline disabled:text-slate-400 inline-flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Resend OTP</span>
                </button>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{isLoading ? 'Sending Reset Link...' : 'Verify OTP & Send Reset Link'}</span>
              </button>
            </form>
          </div>
        )}

        {step === 3 && (
          <div className="text-center py-4">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4">
              <Check className="w-7 h-7 stroke-[3]" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">Password Reset Link Sent</h3>
            <p className="text-xs text-slate-500 mb-6 leading-relaxed">
              We have sent a secure Firebase password recovery email to <span className="font-semibold text-slate-800">{email}</span>. Open the link in your inbox to set your new password, then sign in.
            </p>

            <button
              onClick={() => onNavigate(2)}
              className="w-full py-2.5 px-4 bg-[#0F1E36] hover:bg-blue-950 text-white font-semibold text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2"
            >
              <span>Return to Sign In</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {step !== 3 && (
          <div className="mt-6 text-center text-xs text-slate-500 pt-4 border-t border-slate-100">
            <span>Remember your password? </span>
            <button
              onClick={() => onNavigate(2)}
              className="text-blue-600 hover:underline font-semibold"
            >
              Return to Sign In
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
