import React, { useState } from 'react';
import {
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Check,
  AlertCircle,
  Info,
  Lightbulb,
  Download,
  Loader2,
} from 'lucide-react';
import {
  ScreenId,
  AssessmentEvaluationResult,
  CandidateProfile,
  ConfidenceBreakdown,
} from '../types';
import { exportCandidateAnalyticsPdf, buildCandidatePdfData } from '../utils/pdfReport';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  latestEvaluation?: AssessmentEvaluationResult | null;
  candidateProfile?: CandidateProfile | null;
  confidenceBreakdown?: ConfidenceBreakdown | null;
}

export const Screen14AssessmentResult: React.FC<ScreenProps> = ({
  onNavigate,
  latestEvaluation,
  candidateProfile,
  confidenceBreakdown,
}) => {
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportMessage, setExportMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  if (!latestEvaluation) {
    return (
      <div className="max-w-2xl mx-auto py-12 px-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-4 shadow-sm">
          <AlertCircle className="w-8 h-8 text-slate-400 mx-auto" />
          <h2 className="text-xl font-extrabold text-slate-900">No Assessment Result Yet</h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Complete a personalized workplace assessment to receive your competency-weighted Gemini rubric evaluation.
          </p>
          <button
            onClick={() => onNavigate(19)}
            className="px-5 py-2.5 bg-[#0F1E36] hover:bg-blue-950 text-white text-xs font-bold rounded-lg"
          >
            Go to My Applications
          </button>
        </div>
      </div>
    );
  }

  const evalData = latestEvaluation;
  const percentileLabel =
    evalData.overallScore >= 85
      ? `Strong Verified Competency (${evalData.skillTested})`
      : evalData.overallScore >= 70
      ? `Passed Practical Benchmark (${evalData.skillTested})`
      : `Needs Further Evidence (${evalData.skillTested})`;

  const handleExportPdf = () => {
    setExportingPdf(true);
    setExportMessage(null);
    try {
      const data = buildCandidatePdfData({
        candidateProfile,
        confidenceBreakdown,
        latestEvaluation: evalData,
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
    <div className="max-w-4xl mx-auto py-4 @xl:py-8 px-2 @xl:px-6 space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 @xl:p-8 text-center">
        <div
          className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${
            evalData.passed
              ? 'bg-emerald-100 text-emerald-600'
              : 'bg-amber-100 text-amber-600'
          }`}
        >
          <CheckCircle2 className="w-9 h-9" />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 mb-2">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
              evalData.passed
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}
          >
            {evalData.passed
              ? 'Assessment Passed & Evaluated'
              : 'Assessment Evaluated · Review Recommended'}
          </span>
          {evalData.evaluationSource && (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
              Source: {evalData.evaluationSource.toUpperCase()}
              {evalData.signatureVerified ? ' · Signed ✓' : ''}
            </span>
          )}
          {evalData.employerNotified && (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
              Employer Notified ✓
            </span>
          )}
        </div>

        <h2 className="text-xl @xl:text-3xl font-extrabold text-slate-900 tracking-tight">
          Practical Assessment Result
        </h2>
        <p className="text-xs @xl:text-sm text-slate-500 max-w-lg mx-auto mt-1">
          Assessment: <strong className="text-slate-700">{evalData.taskTitle}</strong>
        </p>

        {/* Big Score Card */}
        <div className="my-6 @xl:my-8 max-w-sm mx-auto p-5 @xl:p-6 bg-slate-50 border border-slate-200 rounded-2xl">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
            Overall Weighted Score
          </div>
          <div className="text-5xl @xl:text-6xl font-black text-slate-900 font-mono tracking-tight">
            {evalData.overallScore}
            <span className="text-2xl font-sans text-slate-400">%</span>
          </div>
          <div className="text-xs text-emerald-700 font-semibold mt-2">
            {percentileLabel}
          </div>
        </div>

        {/* Honest Code Execution Notice */}
        {evalData.executionNote && (
          <div className="p-3.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-700 max-w-2xl mx-auto mb-6 flex items-start gap-2.5 text-left">
            <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <span>
              <strong>Code Execution Status:</strong> {evalData.executionNote}
            </span>
          </div>
        )}

        {/* Competency Scores Breakdown */}
        {evalData.competencyScores && evalData.competencyScores.length > 0 && (
          <div className="text-left max-w-2xl mx-auto mb-6 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Competency Rubric Breakdown
            </h3>
            {evalData.competencyScores.map((c, idx) => (
              <div key={idx} className="p-3.5 bg-white rounded-xl border border-slate-200 space-y-1.5">
                <div className="flex flex-wrap justify-between items-center gap-2 text-xs font-bold text-slate-800">
                  <span>
                    {c.competency}{' '}
                    <span className="font-normal text-slate-500">(Weight: {c.weight}%)</span>
                  </span>
                  <span className="font-mono text-blue-600">{c.score}%</span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      c.score >= 70 ? 'bg-emerald-500' : c.score >= 50 ? 'bg-blue-500' : 'bg-amber-500'
                    }`}
                    style={{ width: `${Math.max(0, Math.min(100, c.score))}%` }}
                  ></div>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">{c.reason}</p>
              </div>
            ))}
          </div>
        )}

        {/* 4 Score Breakdown Bars */}
        <div className="grid grid-cols-1 @xl:grid-cols-2 gap-4 text-left max-w-2xl mx-auto mb-8">
          <div className="p-4 bg-white rounded-xl border border-slate-200">
            <div className="flex justify-between text-xs font-bold text-slate-800 mb-1">
              <span>Problem Solving</span>
              <span className="font-mono text-blue-600">{evalData.dimensions.problemSolving}%</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-blue-600 transition-all" style={{ width: `${evalData.dimensions.problemSolving}%` }}></div>
            </div>
          </div>

          <div className="p-4 bg-white rounded-xl border border-slate-200">
            <div className="flex justify-between text-xs font-bold text-slate-800 mb-1">
              <span>Role / Domain Skill</span>
              <span className="font-mono text-blue-600">{evalData.dimensions.technicalSkill}%</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-blue-600 transition-all" style={{ width: `${evalData.dimensions.technicalSkill}%` }}></div>
            </div>
          </div>

          <div className="p-4 bg-white rounded-xl border border-slate-200">
            <div className="flex justify-between text-xs font-bold text-slate-800 mb-1">
              <span>Practical Application</span>
              <span className="font-mono text-blue-600">{evalData.dimensions.practicalApplication}%</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-blue-600 transition-all" style={{ width: `${evalData.dimensions.practicalApplication}%` }}></div>
            </div>
          </div>

          <div className="p-4 bg-white rounded-xl border border-slate-200">
            <div className="flex justify-between text-xs font-bold text-slate-800 mb-1">
              <span>Consistency &amp; Edge Cases</span>
              <span className="font-mono text-blue-600">{evalData.dimensions.consistencyEdgeCases}%</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-blue-600 transition-all" style={{ width: `${evalData.dimensions.consistencyEdgeCases}%` }}></div>
            </div>
          </div>
        </div>

        {/* Strengths vs Weaknesses */}
        <div className="grid grid-cols-1 @xl:grid-cols-2 gap-4 text-left max-w-2xl mx-auto mb-6 text-xs">
          <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl">
            <div className="font-bold text-emerald-950 mb-2 flex items-center gap-1.5">
              <Check className="w-4 h-4 text-emerald-700 stroke-[3]" />
              <span>Demonstrated Strengths</span>
            </div>
            {evalData.strengths.length > 0 ? (
              <ul className="space-y-1.5 text-emerald-900 list-disc list-inside">
                {evalData.strengths.map((str, i) => (
                  <li key={i}>{str}</li>
                ))}
              </ul>
            ) : (
              <p className="text-emerald-800/70">No distinct strengths were demonstrated in this submission.</p>
            )}
          </div>

          <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-xl">
            <div className="font-bold text-amber-950 mb-2 flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-amber-700" />
              <span>Areas for Improvement</span>
            </div>
            {evalData.improvements.length > 0 ? (
              <ul className="space-y-1.5 text-amber-900 list-disc list-inside">
                {evalData.improvements.map((imp, i) => (
                  <li key={i}>{imp}</li>
                ))}
              </ul>
            ) : (
              <p className="text-amber-800/70">No major gaps flagged.</p>
            )}
          </div>
        </div>

        {/* Actionable Recommendations */}
        {evalData.recommendations && evalData.recommendations.length > 0 && (
          <div className="p-4 bg-indigo-50/70 border border-indigo-200 rounded-xl text-left max-w-2xl mx-auto mb-6 text-xs">
            <div className="font-bold text-indigo-950 mb-2 flex items-center gap-1.5">
              <Lightbulb className="w-4 h-4 text-indigo-700" />
              <span>Recommended Next Steps</span>
            </div>
            <ul className="space-y-1.5 text-indigo-900 list-disc list-inside">
              {evalData.recommendations.map((rec, i) => (
                <li key={i}>{rec}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Evaluation Summary */}
        <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900 max-w-2xl mx-auto mb-8 flex items-start @xl:items-center gap-3">
          <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5 @xl:mt-0" />
          <div className="text-left">
            <strong>Evaluation Summary: </strong>
            {evalData.evaluationSummary}
          </div>
        </div>

        {/* Primary CTA */}
        <div className="flex flex-col @xl:flex-row flex-wrap items-stretch @xl:items-center justify-center gap-3">
          <button
            onClick={() => onNavigate(15)}
            className="w-full @xl:w-auto px-6 py-3 bg-[#0F1E36] hover:bg-blue-950 text-white font-semibold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 group"
          >
            <span>View Skill Verification Summary</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            disabled={exportingPdf}
            className="w-full @xl:w-auto px-5 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center gap-2"
          >
            {exportingPdf ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>{exportingPdf ? 'Generating PDF...' : 'Export PDF Report'}</span>
          </button>
          <button
            onClick={() => onNavigate(16)}
            className="w-full @xl:w-auto px-5 py-3 border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded-xl"
          >
            Inspect Candidate Confidence Score
          </button>
        </div>
        {exportMessage && (
          <div
            className={`mt-3 text-xs font-semibold ${
              exportMessage.type === 'ok' ? 'text-emerald-700' : 'text-rose-600'
            }`}
          >
            {exportMessage.text}
          </div>
        )}
      </div>
    </div>
  );
};
