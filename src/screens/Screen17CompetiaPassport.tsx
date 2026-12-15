import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  QrCode,
  Copy,
  ArrowRight,
  ArrowLeft,
  Check,
} from 'lucide-react';
import {
  ScreenId,
  CandidateProfile,
  SkillItem,
  AssessmentEvaluationResult,
} from '../types';
import { computeShortSha256 } from '../services/competiaService';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  candidateProfile: CandidateProfile;
  skills: SkillItem[];
  latestEvaluation?: AssessmentEvaluationResult | null;
  passportRevoked?: boolean;
  onToggleRevoke?: (revoked: boolean) => Promise<void> | void;
}

export const Screen17CompetiaPassport: React.FC<ScreenProps> = ({
  onNavigate,
  candidateProfile,
  skills,
  latestEvaluation,
  passportRevoked = false,
  onToggleRevoke,
}) => {
  const [copied, setCopied] = useState(false);
  const [verificationHash, setVerificationHash] = useState('9a7b-88e2-f401');

  const passportId = candidateProfile.passportId || 'CP-PK-2026-904-8821';
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://competia.ai';
  const shareableUrl = `${origin}/?verify=${passportId}`;

  const initials = (candidateProfile.fullName || 'MA')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const demonstratedSkills = skills.filter(
    (s) => s.status === 'VERIFIED' || s.status === 'TESTED'
  );
  const displaySkills =
    demonstratedSkills.length > 0 ? demonstratedSkills : skills.slice(0, 3);

  useEffect(() => {
    let active = true;
    const signatureSource = `${passportId}:${candidateProfile.fullName}:${candidateProfile.confidenceScore}:${displaySkills
      .map((s) => `${s.name}:${s.score ?? 80}`)
      .join(',')}`;
    computeShortSha256(signatureSource).then((digest) => {
      if (active) setVerificationHash(digest);
    });
    return () => {
      active = false;
    };
  }, [passportId, candidateProfile.fullName, candidateProfile.confidenceScore, skills]);

  const handleCopy = () => {
    navigator.clipboard?.writeText(shareableUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto py-4 @xl:py-8 px-2 @xl:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col @2xl:flex-row @2xl:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
              Portable Credential
            </span>
            <span className="text-xs text-slate-500">· Digital Competency Passport</span>
          </div>
          <h2 className="text-xl @xl:text-3xl font-extrabold text-slate-900 tracking-tight">
            Competia Digital Passport
          </h2>
          <p className="text-xs @xl:text-sm text-slate-500 mt-1">
            A verifiable, tamper-evident digital credential demonstrating tested ability to employers worldwide.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleCopy}
            className="px-3.5 py-2 text-xs font-semibold border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Verification Link Copied!' : 'Copy Link'}</span>
          </button>
          {onToggleRevoke && (
            <button
              onClick={() => void onToggleRevoke(!passportRevoked)}
              className={`px-3.5 py-2 text-xs font-bold rounded-lg border transition-colors ${
                passportRevoked
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                  : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
              }`}
            >
              {passportRevoked ? 'Restore Credential' : 'Revoke Passport'}
            </button>
          )}
          <button
            onClick={() => onNavigate(27)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 transition-colors"
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>Verify Passport</span>
          </button>
        </div>
      </div>

      {/* The Passport Physical Card Container */}
      <div className="bg-gradient-to-br from-[#0F1E36] to-[#1E293B] rounded-3xl p-4 @xl:p-10 text-white shadow-2xl border-4 border-slate-800 relative overflow-hidden">
        {/* Holographic Watermark effect */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>

        {/* Passport Header */}
        <div className="flex flex-col @xl:flex-row items-start @xl:items-center justify-between gap-4 pb-6 border-b border-slate-700/60">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 @xl:w-12 @xl:h-12 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-lg border border-blue-400/30 shrink-0">
              <CheckCircle2 className="w-6 h-6 @xl:w-7 @xl:h-7 text-emerald-300" />
            </div>
            <div>
              <div className="text-[11px] @xl:text-xs uppercase tracking-widest text-slate-400 font-semibold">
                Official Digital Credential
              </div>
              <div className="text-base @xl:text-lg font-black tracking-tight text-white">
                COMPETIA VERIFIED PASSPORT
              </div>
            </div>
          </div>

          <div className="text-left @xl:text-right">
            <div className="text-[10px] font-mono text-slate-400 uppercase">Passport Identifier</div>
            <div className="text-xs font-mono font-bold text-emerald-400 bg-slate-900/80 px-2.5 py-1 rounded border border-slate-700 inline-block">
              {passportId}
            </div>
          </div>
        </div>

        {/* Passport Body */}
        <div className="grid grid-cols-1 @3xl:grid-cols-12 gap-6 @xl:gap-8 my-6 @xl:my-8 items-center">
          {/* Candidate Info (8 cols) */}
          <div className="@3xl:col-span-8 space-y-5 min-w-0">
            <div className="flex items-center gap-3.5 @xl:gap-4">
              <div className="w-14 h-14 @xl:w-16 @xl:h-16 rounded-2xl bg-slate-900 border-2 border-emerald-400 text-white flex items-center justify-center font-bold text-lg @xl:text-xl shadow-md shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <h3 className="text-lg @xl:text-xl font-extrabold text-white">
                  {candidateProfile.fullName}
                </h3>
                <p className="text-xs text-slate-300">
                  {candidateProfile.preferredRole} · {candidateProfile.education.university || 'Verified Node'}
                </p>
                <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px] text-slate-400">
                  {passportRevoked ? (
                    <span className="text-rose-400 font-bold">Status: REVOKED BY HOLDER</span>
                  ) : (
                    <span className="text-emerald-400 font-semibold">Status: VALID &amp; VERIFIED ✓</span>
                  )}
                  <span>·</span>
                  <span>Issued: {new Date().toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}</span>
                </div>
              </div>
            </div>

            {/* Verified Skills Badges */}
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                Demonstrated Practical Competencies:
              </div>
              <div className="flex flex-wrap gap-2">
                {displaySkills.length === 0 ? (
                  <span className="text-xs text-slate-400">
                    No competencies demonstrated yet — complete a practical assessment to earn verified badges.
                  </span>
                ) : (
                  displaySkills.map((sk) => (
                    <span
                      key={sk.id}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-semibold ${
                        sk.status === 'VERIFIED'
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : 'bg-blue-500/20 text-blue-200 border-blue-500/40'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{sk.name}</span>
                      {typeof sk.score === 'number' && (
                        <span className="text-[10px] font-mono opacity-80">({sk.score}%)</span>
                      )}
                    </span>
                  ))
                )}
              </div>
            </div>

            {/* Assessment History Summary */}
            <div className="p-3 bg-slate-900/70 rounded-xl border border-slate-800 text-xs space-y-1">
              <div className="text-slate-400 text-[11px] font-semibold">Assessment Evidence Trail:</div>
              {latestEvaluation ? (
                <div className="text-slate-200">
                  • <strong>{latestEvaluation.taskTitle} ({latestEvaluation.skillTested}):</strong>{' '}
                  {latestEvaluation.overallScore}% · Evaluated {latestEvaluation.evaluatedAt}
                </div>
              ) : demonstratedSkills.length === 0 ? (
                <div className="text-slate-400">
                  • No practical assessment completed yet for this account.
                </div>
              ) : null}
              {skills
                .filter((s) => s.status === 'VERIFIED' && s.score)
                .slice(0, 2)
                .map((s) => (
                  <div key={s.id} className="text-slate-300">
                    • <strong>{s.name}:</strong> {s.score}% · {s.evidenceSource || 'Verified Rubric Artifact'}
                  </div>
                ))}
            </div>
          </div>

          {/* QR Code & Confidence Score Widget (4 cols) */}
          <div className="@3xl:col-span-4 flex flex-col items-center justify-center p-5 bg-white text-slate-900 rounded-2xl shadow-xl border border-slate-200 text-center min-w-0">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
              HR Verification QR
            </div>

            {/* Stylized QR Code SVG */}
            <div className="w-32 h-32 p-2 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-center mb-2">
              <svg className="w-full h-full text-slate-900" viewBox="0 0 100 100" fill="currentColor">
                <rect x="5" y="5" width="26" height="26" rx="4" fill="#0F1E36" />
                <rect x="10" y="10" width="16" height="16" fill="white" />
                <rect x="14" y="14" width="8" height="8" fill="#0F1E36" />

                <rect x="69" y="5" width="26" height="26" rx="4" fill="#0F1E36" />
                <rect x="74" y="10" width="16" height="16" fill="white" />
                <rect x="78" y="14" width="8" height="8" fill="#0F1E36" />

                <rect x="5" y="69" width="26" height="26" rx="4" fill="#0F1E36" />
                <rect x="10" y="74" width="16" height="16" fill="white" />
                <rect x="14" y="78" width="8" height="8" fill="#0F1E36" />

                <rect x="36" y="8" width="6" height="6" />
                <rect x="48" y="14" width="6" height="6" />
                <rect x="36" y="24" width="6" height="6" />
                <rect x="48" y="24" width="6" height="6" />
                <rect x="8" y="38" width="6" height="6" />
                <rect x="18" y="46" width="6" height="6" />
                <rect x="38" y="38" width="24" height="24" rx="3" fill="#2563EB" />
                <rect x="44" y="44" width="12" height="12" fill="white" />
                <rect x="68" y="38" width="6" height="6" />
                <rect x="82" y="46" width="6" height="6" />
                <rect x="38" y="68" width="6" height="6" />
                <rect x="48" y="76" width="6" height="6" />
                <rect x="68" y="68" width="6" height="6" />
                <rect x="80" y="78" width="6" height="6" />
                <rect x="70" y="84" width="6" height="6" />
              </svg>
            </div>

            <div className="text-[11px] font-mono text-slate-500 font-semibold mb-2">
              Scan to Inspect Evidence
            </div>

            <div className="w-full pt-2 border-t border-slate-100">
              <div className="text-[10px] text-slate-400 uppercase font-bold">Confidence Score</div>
              <div className="text-2xl font-black text-slate-900 font-mono">
                {candidateProfile.confidenceScore}
                <span className="text-xs text-slate-400 font-sans">/100</span>
              </div>
            </div>
          </div>
        </div>

        {/* Passport Footer */}
        <div className="pt-4 border-t border-slate-700/60 flex flex-col @xl:flex-row items-center justify-between text-xs text-slate-400 gap-2 text-center @xl:text-left">
          <span>Competia AI Cryptographic Signature · SHA-256 Verified</span>
          <span className="text-emerald-400 font-mono text-[11px] break-all">
            VERIFICATION KEY: {verificationHash}
          </span>
        </div>
      </div>

      {/* Share / Action Buttons */}
      <div className="flex flex-col-reverse @xl:flex-row items-stretch @xl:items-center justify-between gap-3 pt-4">
        <button
          onClick={() => onNavigate(16)}
          className="text-xs text-slate-600 hover:text-slate-900 font-medium flex items-center justify-center @xl:justify-start gap-1 py-2 @xl:py-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Confidence Score
        </button>

        <button
          onClick={() => onNavigate(18)}
          className="w-full @xl:w-auto px-5 py-2.5 bg-[#0F1E36] hover:bg-blue-950 text-white font-semibold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center gap-2"
        >
          <span>View Skill History Timeline</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

