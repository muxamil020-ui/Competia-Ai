import React from 'react';
import {
  CheckCircle2,
  ArrowRight,
  Sparkles,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { ScreenId } from '../types';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  firebaseUser?: FirebaseUser | null;
  otpVerified?: boolean;
  activeRole?: 'candidate' | 'employer' | 'admin';
}

export const Screen01SplashScreen: React.FC<ScreenProps> = ({
  onNavigate,
  firebaseUser,
  otpVerified,
  activeRole = 'candidate',
}) => {
  const isReadySession = Boolean(firebaseUser && otpVerified);

  const handleOpenWorkspace = () => {
    if (activeRole === 'admin') {
      onNavigate(29);
    } else if (activeRole === 'employer') {
      onNavigate(21);
    } else {
      onNavigate(8);
    }
  };

  return (
    <div className="flex-1 flex flex-col w-full p-3 @xl:p-8 text-center">
      <div className="max-w-3xl w-full m-auto bg-white rounded-2xl border border-slate-200 shadow-xl p-6 @xl:p-10 relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-blue-100 rounded-full blur-3xl pointer-events-none opacity-60"></div>
        <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-emerald-100 rounded-full blur-3xl pointer-events-none opacity-60"></div>

        <div className="flex justify-center mb-6">
          <div className="relative">
            <div className="w-16 h-16 @xl:w-20 @xl:h-20 rounded-2xl bg-[#0F1E36] flex items-center justify-center shadow-lg border-2 border-slate-700/50">
              <CheckCircle2 className="w-9 h-9 @xl:w-11 @xl:h-11 text-emerald-400" />
            </div>
            <div className="absolute -bottom-2 -right-2 bg-blue-600 text-white p-1 rounded-full border-2 border-white shadow-xs">
              <Sparkles className="w-3.5 h-3.5 @xl:w-4 @xl:h-4" />
            </div>
          </div>
        </div>

        <div className="inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 mb-4">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>AI-Powered Competency Verification &amp; Confidence Scoring</span>
        </div>

        <h1 className="text-2xl @xl:text-4xl font-extrabold text-slate-900 tracking-tight mb-3">
          COMPETIA <span className="text-blue-600 font-black">AI</span>
        </h1>

        <p className="text-base @xl:text-lg font-semibold text-slate-800 mb-2">
          &ldquo;From Claimed Skills to Verified Evidence&rdquo;
        </p>
        <p className="text-xs @xl:text-sm text-slate-500 max-w-lg mx-auto mb-8 leading-relaxed">
          Evaluate candidates with practical real-world challenges, rubric-grounded AI analysis, cryptographic Competia Passports, and transparent confidence scoring.
        </p>

        {/* 4 Pillars */}
        <div className="grid grid-cols-2 @2xl:grid-cols-4 gap-2.5 mb-8 text-left">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <div className="text-[10px] font-bold text-slate-400 uppercase">01 · Profile</div>
            <div className="text-xs font-bold text-slate-800 mt-0.5">CV Extraction</div>
            <div className="text-[11px] text-slate-500 mt-1">Structured skill claims</div>
          </div>
          <div className="p-3 bg-blue-50 rounded-xl border border-blue-200">
            <div className="text-[10px] font-bold text-blue-600 uppercase">02 · Match</div>
            <div className="text-xs font-bold text-blue-900 mt-0.5">Role Assessments</div>
            <div className="text-[11px] text-blue-700 mt-1">Timed practical labs</div>
          </div>
          <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
            <div className="text-[10px] font-bold text-emerald-600 uppercase">03 · Verify</div>
            <div className="text-xs font-bold text-emerald-900 mt-0.5">Code Evidence</div>
            <div className="text-[11px] text-emerald-700 mt-1">Rubric-grounded proof</div>
          </div>
          <div className="p-3 bg-indigo-50 rounded-xl border border-indigo-200">
            <div className="text-[10px] font-bold text-indigo-600 uppercase">04 · Hire</div>
            <div className="text-xs font-bold text-indigo-900 mt-0.5">Competia Passport</div>
            <div className="text-[11px] text-indigo-700 mt-1">SHA-256 verifiable QR</div>
          </div>
        </div>

        {/* Actions */}
        {isReadySession ? (
          <div className="flex flex-col @xl:flex-row items-center justify-center gap-3">
            <button
              onClick={handleOpenWorkspace}
              className="w-full @xl:w-auto px-6 py-3 bg-[#0F1E36] hover:bg-blue-950 text-white font-semibold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 group"
            >
              <span>Continue to Workspace</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform shrink-0" />
            </button>
            <button
              onClick={() => onNavigate(27)}
              className="w-full @xl:w-auto px-5 py-3 border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold text-sm rounded-xl transition-all flex items-center justify-center gap-2"
            >
              <QrCode className="w-4 h-4 text-emerald-600" />
              <span>Verify a Passport</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col @xl:flex-row items-center justify-center gap-3">
            <button
              onClick={() => onNavigate(2)}
              className="w-full @xl:w-auto px-6 py-3 bg-[#0F1E36] hover:bg-blue-950 text-white font-semibold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 group"
            >
              <span>Sign In to Account</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform shrink-0" />
            </button>
            <button
              onClick={() => onNavigate(3)}
              className="w-full @xl:w-auto px-6 py-3 border border-slate-300 hover:bg-slate-50 text-slate-800 font-semibold text-sm rounded-xl transition-all"
            >
              Create Account
            </button>
            <button
              onClick={() => onNavigate(27)}
              className="w-full @xl:w-auto px-5 py-3 border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-sm rounded-xl transition-all flex items-center justify-center gap-2"
            >
              <QrCode className="w-4 h-4 text-emerald-600" />
              <span>Verify Passport</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
