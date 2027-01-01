import React, { useState } from 'react';
import {
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  Check,
  Download,
  Loader2,
} from 'lucide-react';
import {
  ScreenId,
  CandidateProfile,
  ConfidenceBreakdown,
  AssessmentEvaluationResult,
} from '../types';
import { exportCandidateAnalyticsPdf, buildCandidatePdfData } from '../utils/pdfReport';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  candidateProfile: CandidateProfile;
  confidenceBreakdown: ConfidenceBreakdown;
  latestEvaluation?: AssessmentEvaluationResult | null;
}

export const Screen16CandidateConfidenceScore: React.FC<ScreenProps> = ({
  onNavigate,
  candidateProfile,
  confidenceBreakdown,
  latestEvaluation,
}) => {
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportMessage, setExportMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const score = Math.max(0, Math.min(100, candidateProfile.confidenceScore));
  const strokeDashoffset = (251.2 * (1 - score / 100)).toFixed(1);

  const employabilityLabel =
    score >= 80
      ? 'High Employability Confidence'
      : score >= 65
      ? 'Moderate Employability Confidence'
      : 'Developing Competency Index';

  const skillAssessmentPct = Math.round((confidenceBreakdown.skillAssessment / 30) * 100);
  const problemSolvingPct = Math.round((confidenceBreakdown.problemSolving / 25) * 100);
  const practicalAppPct = Math.round((confidenceBreakdown.practicalApplication / 20) * 100);
  const cvEvidencePct = Math.round((confidenceBreakdown.cvEvidence / 15) * 100);
  const consistencyPct = Math.round((confidenceBreakdown.skillConsistency / 10) * 100);

  const handleExportPdf = () => {
    setExportingPdf(true);
    setExportMessage(null);
    try {
      const data = buildCandidatePdfData({
        candidateProfile,
        confidenceBreakdown,
        latestEvaluation,
      });
      const fileName = exportCandidateAnalyticsPdf(data);
      setExportMessage({ type: 'ok', text: `Saved ${fileName}` });
      setTimeout(() => setExportMessage(null), 4000);
    } catch (err) {
      setExportMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to generate PDF report.',
      });
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-4 @xl:py-8 px-2 @xl:px-6 space-y-6 @xl:space-y-8">
      {/* Header */}
      <div className="flex flex-col @2xl:flex-row @2xl:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
              Core Verified Innovation
            </span>
            <span className="text-xs text-slate-500">· Transparent Weighted Formula</span>
          </div>
          <h2 className="text-xl @xl:text-3xl font-extrabold text-slate-900 tracking-tight">
            Candidate Confidence Score
          </h2>
          <p className="text-xs @xl:text-sm text-slate-500 mt-1">
            An explainable competency index synthesized from multi-modal assessment evidence and CV provenance.
          </p>
        </div>

        <div className="flex flex-col items-start @2xl:items-end gap-1.5 self-start @2xl:self-auto">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={exportingPdf}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-2"
            >
              {exportingPdf ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>{exportingPdf ? 'Generating...' : 'Export PDF Report'}</span>
            </button>
            <button
              onClick={() => onNavigate(17)}
              className="px-5 py-2.5 bg-[#0F1E36] hover:bg-blue-950 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center gap-2"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Generate Competia Passport</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {exportMessage && (
            <span
              className={`text-[11px] font-semibold ${
                exportMessage.type === 'ok' ? 'text-emerald-700' : 'text-rose-600'
              }`}
            >
              {exportMessage.text}
            </span>
          )}
        </div>
      </div>

      {/* Main Score Showcase Hero Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 @xl:p-8 shadow-sm">
        <div className="grid grid-cols-1 @3xl:grid-cols-12 gap-6 @xl:gap-8 items-center">
          {/* Left Column: Big Radial Donut / Score (5 cols) */}
          <div className="@3xl:col-span-5 flex flex-col items-center justify-center text-center p-5 @xl:p-6 bg-slate-50/80 rounded-2xl border border-slate-200 relative">
            <div className="relative w-36 h-36 @xl:w-44 @xl:h-44 flex items-center justify-center">
              {/* Circular SVG Ring */}
              <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  className="text-slate-200 stroke-current"
                  strokeWidth="8"
                  fill="transparent"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  className="text-blue-600 stroke-current transition-all duration-500"
                  strokeWidth="8"
                  strokeDasharray="251.2"
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  fill="transparent"
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-5xl font-black text-slate-900 tracking-tight font-mono">
                  {score}
                </span>
                <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
                  out of 100
                </span>
              </div>
            </div>

            <div className="mt-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5" /> {employabilityLabel}
              </span>
              <p className="text-[11px] text-slate-500 mt-2 max-w-xs">
                Candidate: <strong>{candidateProfile.fullName}</strong> · {candidateProfile.preferredRole}
              </p>
            </div>
          </div>

          {/* Right Column: 5 Weighted Components Breakdown (7 cols) */}
          <div className="@3xl:col-span-7 space-y-4">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 mb-1">
                Explainable Multi-Factor Formula
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Weights are locked to prevent arbitrary bias. Each category maps to tangible artifacts.
              </p>
            </div>

            {/* 1. Skill Assessment (30%) */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="flex justify-between items-center text-xs font-bold mb-1">
                <span className="text-slate-800">1. Skill Assessment (30% weight)</span>
                <span className="font-mono text-blue-600 text-sm">
                  {confidenceBreakdown.skillAssessment} / 30 pts
                </span>
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div className="h-full bg-blue-600 transition-all" style={{ width: `${skillAssessmentPct}%` }}></div>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                {latestEvaluation
                  ? `Latest ${latestEvaluation.skillTested} assessment (${latestEvaluation.taskTitle}) scored ${latestEvaluation.overallScore}%.`
                  : score > 0
                  ? 'Weighted practical code evaluation recorded in candidate workspace.'
                  : 'Complete a practical sandbox challenge to earn skill assessment points.'}
              </p>
            </div>

            {/* 2. Problem Solving (25%) */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="flex justify-between items-center text-xs font-bold mb-1">
                <span className="text-slate-800">2. Problem Solving (25% weight)</span>
                <span className="font-mono text-blue-600 text-sm">
                  {confidenceBreakdown.problemSolving} / 25 pts
                </span>
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div className="h-full bg-blue-600 transition-all" style={{ width: `${problemSolvingPct}%` }}></div>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Time-space complexity efficiency and algorithmic problem decomposition.
              </p>
            </div>

            {/* 3. Practical Application (20%) */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="flex justify-between items-center text-xs font-bold mb-1">
                <span className="text-slate-800">3. Practical Application (20% weight)</span>
                <span className="font-mono text-blue-600 text-sm">
                  {confidenceBreakdown.practicalApplication} / 20 pts
                </span>
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div className="h-full bg-blue-600 transition-all" style={{ width: `${practicalAppPct}%` }}></div>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Real-world input normalization and maintainable domain structures.
              </p>
            </div>

            {/* 4. CV Evidence (15%) */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="flex justify-between items-center text-xs font-bold mb-1">
                <span className="text-slate-800">4. CV Evidence (15% weight)</span>
                <span className="font-mono text-blue-600 text-sm">
                  {confidenceBreakdown.cvEvidence} / 15 pts
                </span>
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div className="h-full bg-blue-600 transition-all" style={{ width: `${cvEvidencePct}%` }}></div>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Corroborated from {candidateProfile.education.university || 'academic profile'} &amp; {candidateProfile.cvFileName || 'CV artifacts'}.
              </p>
            </div>

            {/* 5. Skill Consistency (10%) */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="flex justify-between items-center text-xs font-bold mb-1">
                <span className="text-slate-800">5. Skill Consistency (10% weight)</span>
                <span className="font-mono text-blue-600 text-sm">
                  {confidenceBreakdown.skillConsistency} / 10 pts
                </span>
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div className="h-full bg-blue-600 transition-all" style={{ width: `${consistencyPct}%` }}></div>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Alignment across boundary edge cases, error guards, and submitted modules.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* "Why this score?" Deep Evidence Audit Cards */}
      <div className="space-y-4">
        <h3 className="text-base font-bold text-slate-900">
          Why this score? (Explainable Evidence Breakdown)
        </h3>

        <div className="grid grid-cols-1 @xl:grid-cols-2 gap-4 text-xs">
          <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs">
            <div className="flex items-center gap-2 text-emerald-700 font-bold mb-2">
              <Check className="w-4 h-4 stroke-[3]" />
              <span>
                ✓ {latestEvaluation ? `${latestEvaluation.skillTested} Assessment (Verified)` : 'Practical Assessment Evidence'}
              </span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              {latestEvaluation
                ? latestEvaluation.evaluationSummary
                : score > 0
                ? 'Assessment scores reflect verified practical sandbox evaluations recorded to your profile.'
                : 'No practical coding challenge submitted yet. Complete an assessment to populate live evidence.'}
            </p>
          </div>

          <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs">
            <div className="flex items-center gap-2 text-emerald-700 font-bold mb-2">
              <Check className="w-4 h-4 stroke-[3]" />
              <span>✓ CV Project Provenance Corroborated</span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              {candidateProfile.cvFileName
                ? `Extracted competencies from ${candidateProfile.cvFileName} (${candidateProfile.experience || 'Candidate Profile'}) linked to your record.`
                : 'Upload your CV on the profile onboarding step to corroborate project provenance.'}
            </p>
          </div>

          <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs">
            <div className="flex items-center gap-2 text-emerald-700 font-bold mb-2">
              <Check className="w-4 h-4 stroke-[3]" />
              <span>✓ Problem Solving &amp; Algorithmic Soundness</span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              {latestEvaluation && latestEvaluation.strengths.length > 0
                ? latestEvaluation.strengths[0]
                : score > 0
                ? 'Evaluated on algorithmic correctness, edge-case handling, and clean structure.'
                : 'Pending completion of your first practical problem-solving challenge.'}
            </p>
          </div>

          <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs">
            <div className="flex items-center gap-2 text-emerald-700 font-bold mb-2">
              <Check className="w-4 h-4 stroke-[3]" />
              <span>✓ Session Integrity Confirmed</span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              Transparent rubric weights applied with zero automated disqualifications or opaque black-box deductions.
            </p>
          </div>
        </div>
      </div>

      {/* Governance Callout: Human in the Loop */}
      <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-900">
          <strong className="block font-bold mb-0.5">Ethical AI Principle &amp; HR Decision Authority:</strong>
          The {score}/100 Candidate Confidence Score is an explainable evaluation tool to assist human recruiters. It is <strong>NOT an automated hiring or rejection decree</strong>. The final hiring decision remains solely with human HR managers.
        </div>
      </div>

      {/* Footer Navigation */}
      <div className="flex flex-col-reverse @xl:flex-row items-stretch @xl:items-center justify-between gap-3 pt-4 border-t border-slate-200">
        <button
          onClick={() => onNavigate(15)}
          className="text-xs text-slate-600 hover:text-slate-900 font-medium text-center @xl:text-left py-2 @xl:py-0"
        >
          ← Back to Verification Summary
        </button>
        <button
          onClick={() => onNavigate(17)}
          className="w-full @xl:w-auto px-6 py-2.5 bg-[#0F1E36] hover:bg-blue-950 text-white font-semibold text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 group"
        >
          <span>View Competia Digital Passport</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>
    </div>
  );
};

