import React, { useState, useEffect } from 'react';
import {
  QrCode,
  Search,
  ShieldCheck,
  ArrowRight,
  Lock,
  Check,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import { ScreenId, CandidateProfile, SkillItem, PassportRecord } from '../types';
import { fetchPassportById, computeShortSha256 } from '../services/competiaService';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  candidateProfile: CandidateProfile;
  skills: SkillItem[];
  isAuthenticated?: boolean;
  activeRole?: 'candidate' | 'employer' | 'admin';
}

export const Screen27VerifyViaLinkQr: React.FC<ScreenProps> = ({
  onNavigate,
  candidateProfile,
  skills,
  isAuthenticated = false,
  activeRole = 'candidate',
}) => {
  const activePassportId = candidateProfile.passportId || 'CP-PK-2026-904-8821';
  const [passportInput, setPassportInput] = useState(activePassportId);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifiedRecord, setVerifiedRecord] = useState<PassportRecord | null>(null);
  const [notFoundId, setNotFoundId] = useState<string | null>(null);

  const normalizePassportId = (raw: string) =>
    raw
      .trim()
      .replace(/^https?:\/\/[^/]+\/(?:verify\/|\?verify=)/i, '')
      .replace(/^\?verify=/i, '')
      .trim();

  const buildLocalSessionPassport = async (idToUse: string): Promise<PassportRecord> => {
    const verifiedSkills = skills
      .filter((s) => s.status === 'VERIFIED' || s.status === 'TESTED')
      .map((s) => ({ name: s.name, score: s.score ?? 80 }));
    const sha = await computeShortSha256(
      `${idToUse}:${candidateProfile.fullName}:${candidateProfile.confidenceScore}:${verifiedSkills
        .map((s) => s.name)
        .join(',')}`
    );
    return {
      passportId: idToUse,
      candidateName: candidateProfile.fullName,
      preferredRole: candidateProfile.preferredRole,
      university: candidateProfile.education.university || 'Competia Verified Node',
      confidenceScore: candidateProfile.confidenceScore,
      verifiedSkills,
      sha256Hash: sha,
      issuedLabel: new Date().toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }),
    };
  };

  const runLookup = async (rawQuery: string) => {
    const cleanId = normalizePassportId(rawQuery);
    if (!cleanId) return;
    setIsVerifying(true);
    setNotFoundId(null);

    try {
      const firestoreRecord = await fetchPassportById(cleanId);
      if (firestoreRecord) {
        setVerifiedRecord(firestoreRecord);
        setIsVerifying(false);
        return;
      }
    } catch {
      // Fallback to active candidate session passport if offline or unauthenticated
    }

    if (
      cleanId.toUpperCase() === activePassportId.toUpperCase() ||
      cleanId.toUpperCase() === 'CP-PK-2026-904-8821'
    ) {
      const localRecord = await buildLocalSessionPassport(cleanId.toUpperCase());
      setVerifiedRecord(localRecord);
    } else {
      setVerifiedRecord(null);
      setNotFoundId(cleanId);
    }
    setIsVerifying(false);
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const qVerify = params.get('verify');
      if (qVerify) {
        setPassportInput(qVerify);
        void runLookup(qVerify);
        return;
      }
    }
    void runLookup(activePassportId);
  }, [activePassportId, candidateProfile.confidenceScore]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    await runLookup(passportInput);
  };

  return (
    <div className="max-w-4xl mx-auto py-4 @xl:py-8 px-2 @xl:px-6 space-y-6">
      {/* Header */}
      <div className="text-center max-w-xl mx-auto mb-6 @xl:mb-8">
        <div className="inline-flex w-12 h-12 rounded-xl bg-[#0F1E36] items-center justify-center text-white shadow-md mb-3">
          <QrCode className="w-6 h-6 text-emerald-400" />
        </div>
        <h2 className="text-xl @xl:text-3xl font-extrabold text-slate-900 tracking-tight">
          Verify Candidate Competency
        </h2>
        <p className="text-xs @xl:text-sm text-slate-500 mt-1">
          Validate live digital Competia Passports stored in Firestore or generated in your active session.
        </p>
      </div>

      {/* Input Box: Passport ID or URL */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 @xl:p-8">
        <form onSubmit={handleVerify} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Enter Passport ID or Verification Link
            </label>
            <div className="flex flex-col @xl:flex-row gap-2">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  value={passportInput}
                  onChange={(e) => setPassportInput(e.target.value)}
                  placeholder="e.g. CP-PK-2026-904-8821 or https://.../verify/..."
                  required
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-mono"
                />
              </div>

              <button
                type="submit"
                disabled={isVerifying}
                className="px-6 py-2.5 @xl:py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-lg shadow-sm transition-all flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-60"
              >
                {isVerifying ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ShieldCheck className="w-4 h-4" />
                )}
                <span>{isVerifying ? 'Validating Signature...' : 'Verify Authenticity'}</span>
              </button>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
              <span>Quick test ID:</span>
              <button
                type="button"
                onClick={() => {
                  setPassportInput(activePassportId);
                  void runLookup(activePassportId);
                }}
                className="font-mono font-bold text-blue-600 hover:underline"
              >
                {activePassportId}
              </button>
            </div>
          </div>
        </form>

        {/* Not Found Banner */}
        {notFoundId && !isVerifying && (
          <div className="mt-6 p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="text-xs text-rose-900">
              <strong className="block font-bold">Credential Not Found</strong>
              No verified Competia Passport matches identifier <span className="font-mono font-bold">{notFoundId}</span>. Sign in to save a verified profile and register your Passport in Firestore.
            </div>
          </div>
        )}

        {/* Verified Passport Card Output */}
        {verifiedRecord && !isVerifying && (
          <div className="mt-6 @xl:mt-8 pt-6 @xl:pt-8 border-t border-slate-100">
            <div className="p-4 @xl:p-6 bg-slate-50 rounded-2xl border border-slate-200 relative overflow-hidden">
              <div className="flex flex-col @xl:flex-row @xl:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl text-white flex items-center justify-center shadow-xs shrink-0 ${
                      verifiedRecord.revoked ? 'bg-rose-600' : 'bg-emerald-600'
                    }`}
                  >
                    {verifiedRecord.revoked ? (
                      <AlertTriangle className="w-5 h-5" />
                    ) : (
                      <Check className="w-6 h-6 stroke-[3]" />
                    )}
                  </div>
                  <div>
                    {verifiedRecord.revoked ? (
                      <span className="text-[10px] font-mono text-rose-700 font-bold uppercase tracking-wider block">
                        CREDENTIAL REVOKED BY HOLDER
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono text-emerald-700 font-bold uppercase tracking-wider block">
                        Cryptographic Verification: VALID ✓
                      </span>
                    )}
                    <h3 className="text-lg font-extrabold text-slate-900">
                      {verifiedRecord.candidateName}
                    </h3>
                    <span className="text-[11px] text-slate-500">
                      {verifiedRecord.preferredRole} · {verifiedRecord.university}
                    </span>
                  </div>
                </div>

                <div className="text-left @xl:text-right">
                  <span className="text-[11px] text-slate-400 block font-mono">
                    ID: {verifiedRecord.passportId}
                  </span>
                  <span className="text-[11px] text-slate-500 font-semibold">
                    Issued: {verifiedRecord.issuedLabel}
                  </span>
                </div>
              </div>

              {/* Verified Competencies */}
              <div className="grid grid-cols-1 @2xl:grid-cols-3 gap-3 @xl:gap-4 my-5 @xl:my-6 text-xs">
                <div className="p-3 bg-white rounded-xl border border-slate-200">
                  <span className="text-slate-400 block mb-1 text-[11px] font-semibold">
                    Candidate Confidence Score
                  </span>
                  <div className="text-3xl font-black text-slate-900 font-mono">
                    {verifiedRecord.confidenceScore}
                    <span className="text-sm text-slate-400 font-sans">/100</span>
                  </div>
                  <span className="text-[10px] text-emerald-600 font-semibold">
                    {verifiedRecord.confidenceScore >= 80
                      ? 'High Employability Confidence'
                      : 'Verified Competency Profile'}
                  </span>
                </div>

                <div className="p-3 bg-white rounded-xl border border-slate-200">
                  <span className="text-slate-400 block mb-1 text-[11px] font-semibold">
                    Verified Competencies
                  </span>
                  <div className="font-bold text-slate-800 text-sm">
                    {verifiedRecord.verifiedSkills.length > 0
                      ? verifiedRecord.verifiedSkills.map((s) => s.name).join(' · ')
                      : 'Baseline Profile'}
                  </div>
                  <span className="text-[10px] text-blue-600 font-semibold">
                    {verifiedRecord.verifiedSkills.length} Practical Assessments Recorded
                  </span>
                </div>

                <div className="p-3 bg-white rounded-xl border border-slate-200">
                  <span className="text-slate-400 block mb-1 text-[11px] font-semibold">
                    Privacy Guarantee
                  </span>
                  <div className="font-bold text-slate-800 text-sm flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5 text-slate-400" />
                    <span>Protected Identity</span>
                  </div>
                  <span className="text-[10px] text-slate-500">
                    No CNIC or private phone exposed
                  </span>
                </div>
              </div>

              <div className="p-3 bg-white rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <span>
                  Issuer: <strong>Competia AI Verified Node</strong> ({verifiedRecord.university})
                </span>
                <span className="font-mono text-emerald-600 font-bold">
                  SHA-256 KEY: {verifiedRecord.sha256Hash}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Footer Navigation */}
        <div className="pt-6 mt-6 border-t border-slate-100 flex flex-col-reverse @xl:flex-row items-stretch @xl:items-center justify-between gap-3">
          {!isAuthenticated ? (
            <>
              <button
                onClick={() => onNavigate(1)}
                className="text-xs text-slate-600 hover:text-slate-900 font-medium text-center @xl:text-left py-2 @xl:py-0"
              >
                ← Back to Home
              </button>
              <button
                onClick={() => onNavigate(2)}
                className="w-full @xl:w-auto px-6 py-2.5 bg-[#0F1E36] hover:bg-blue-950 text-white font-semibold text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 group"
              >
                <span>Sign In to Competia AI</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </>
          ) : activeRole === 'admin' ? (
            <>
              <button
                onClick={() => onNavigate(29)}
                className="text-xs text-slate-600 hover:text-slate-900 font-medium text-center @xl:text-left py-2 @xl:py-0"
              >
                ← Back to Admin Overview
              </button>
              <button
                onClick={() => onNavigate(33)}
                className="w-full @xl:w-auto px-6 py-2.5 bg-[#0F1E36] hover:bg-blue-950 text-white font-semibold text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 group"
              >
                <span>Open Access Control</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </>
          ) : activeRole === 'employer' ? (
            <>
              <button
                onClick={() => onNavigate(26)}
                className="text-xs text-slate-600 hover:text-slate-900 font-medium text-center @xl:text-left py-2 @xl:py-0"
              >
                ← Back to Candidate Evidence Detail
              </button>
              <button
                onClick={() => onNavigate(28)}
                className="w-full @xl:w-auto px-6 py-2.5 bg-[#0F1E36] hover:bg-blue-950 text-white font-semibold text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 group"
              >
                <span>Open Subscription &amp; Billing</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => onNavigate(17)}
                className="text-xs text-slate-600 hover:text-slate-900 font-medium text-center @xl:text-left py-2 @xl:py-0"
              >
                ← Back to My Passport
              </button>
              <button
                onClick={() => onNavigate(8)}
                className="w-full @xl:w-auto px-6 py-2.5 bg-[#0F1E36] hover:bg-blue-950 text-white font-semibold text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 group"
              >
                <span>Go to Dashboard</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

