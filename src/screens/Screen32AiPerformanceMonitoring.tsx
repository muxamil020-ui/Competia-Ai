import React from 'react';
import {
  Cpu,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Users,
  Eye,
  ArrowRight,
  ArrowLeft,
  RotateCcw,
  Sparkles,
  HelpCircle,
  FileCheck,
} from 'lucide-react';
import { ScreenId, EscalatedCaseRecord } from '../types';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  escalatedCases: EscalatedCaseRecord[];
  onResolveCase: (id: string, action: 'Approved' | 'Interview Requested') => Promise<void> | void;
}

export const Screen32AiPerformanceMonitoring: React.FC<ScreenProps> = ({
  onNavigate,
  escalatedCases: flaggedCases,
  onResolveCase,
}) => {
  const pendingCount = flaggedCases.filter((c) => c.status === 'Review Required').length;

  const handleResolve = (id: string, action: 'Approved' | 'Interview Requested') => {
    void onResolveCase(id, action);
  };

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col @xl:flex-row @xl:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
              Ethical AI Auditing &amp; Safety Governance
            </span>
            <span className="text-xs text-slate-500">· Human-in-the-Loop Queue</span>
          </div>
          <h2 className="text-xl @xl:text-3xl font-extrabold text-slate-900 tracking-tight">
            AI Performance &amp; Bias Safeguards
          </h2>
          <p className="text-xs @xl:text-sm text-slate-500 mt-1">
            Real-time monitoring of AI rubric scoring fidelity, model calibration, and human review escalations.
          </p>
        </div>

        <button
          onClick={() => onNavigate(31)}
          className="px-4 py-2.5 bg-[#0F1E36] hover:bg-blue-950 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-2 self-start @xl:self-auto"
        >
          <Sparkles className="w-4 h-4 text-emerald-400" />
          <span>Manage Rubric Rules</span>
        </button>
      </div>

      {/* Safety Protocol Banner: Human Stays in Control */}
      <div className="p-4 bg-rose-50/70 border border-rose-200 rounded-xl flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
        <div className="text-xs text-rose-950 leading-relaxed">
          <strong className="block font-bold mb-0.5">
            Core Safety Principle: Human Review Stays in Control
          </strong>
          Competia AI strictly enforces an <strong>anti-auto-rejection policy</strong>. When unusual timing patterns or conflicting evidence arise, candidates are never automatically disqualified. Cases route directly to this human moderator queue for holistic review.
        </div>
      </div>

      {/* Top 4 Key Performance Indicators */}
      <div className="grid grid-cols-1 @xs:grid-cols-2 @3xl:grid-cols-4 gap-3 @xl:gap-4">
        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-xs text-slate-500 block mb-1">AI Evaluation Accuracy</span>
          <div className="text-2xl font-black text-slate-900 font-mono">94.6%</div>
          <span className="text-[11px] text-emerald-600 font-semibold mt-1 block">
            Correlated with senior engineer benchmarks
          </span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-xs text-slate-500 block mb-1">Skill Verification Rate</span>
          <div className="text-2xl font-black text-slate-900 font-mono">89.2%</div>
          <span className="text-[11px] text-blue-600 font-semibold mt-1 block">
            Practical code challenges verified
          </span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-xs text-slate-500 block mb-1">AI Match Quality</span>
          <div className="text-2xl font-black text-slate-900 font-mono">92.0%</div>
          <span className="text-[11px] text-indigo-600 font-semibold mt-1 block">
            Job requirement relevance alignment
          </span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-rose-200 bg-rose-50/30 shadow-2xs">
          <span className="text-xs text-rose-700 font-semibold block mb-1">
            Human Review Queue
          </span>
          <div className="text-2xl font-black text-rose-700 font-mono">{pendingCount} Cases</div>
          <span className="text-[11px] text-rose-600 font-medium mt-1 block">
            Action required by moderator
          </span>
        </div>
      </div>

      {/* Flagged Cases / Human Review Escalation Table */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 @xl:p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Escalated Cases Requiring Human Evaluation (Zero Auto-Rejection)
            </h3>
            <p className="text-xs text-slate-500">
              Review flagged submissions to ensure candidate fairness and prevent false positives
            </p>
          </div>
          <span className="text-xs font-mono font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200 shrink-0">
            {pendingCount} Pending
          </span>
        </div>

        {/* Responsive Review Cases: Mobile Cards (< @3xl) & Desktop Table (>= @3xl) */}

        {/* 1. Mobile Review Cases (< @3xl) */}
        <div className="@3xl:hidden space-y-3">
          {flaggedCases.map((item) => (
            <div
              key={item.id}
              className="p-4 bg-slate-50/80 rounded-xl border border-slate-200 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[10px] text-slate-400 font-bold block">
                    #{item.id}
                  </span>
                  <h4 className="font-bold text-slate-900 text-sm">{item.candidateName}</h4>
                  <p className="text-xs text-indigo-700 font-medium">{item.assessmentTitle}</p>
                </div>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                    item.status === 'Review Required'
                      ? 'bg-amber-100 text-amber-800 border border-amber-200'
                      : item.status === 'Approved'
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      : 'bg-blue-100 text-blue-800 border border-blue-200'
                  }`}
                >
                  {item.status}
                </span>
              </div>

              <div className="p-2.5 bg-white rounded-lg border border-slate-200/80 text-xs">
                <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                  Escalation Rationale:
                </span>
                <p className="text-slate-700 text-xs leading-relaxed">{item.flagReason}</p>
              </div>

              <div className="flex items-center justify-between text-xs py-1">
                <span className="text-slate-500">AI Confidence:</span>
                <span className="font-mono font-bold text-slate-800">{item.aiConfidence}%</span>
              </div>

              {item.status === 'Review Required' ? (
                <div className="grid grid-cols-1 @xs:grid-cols-2 gap-2 pt-1">
                  <button
                    onClick={() => handleResolve(item.id, 'Approved')}
                    className="py-2.5 px-2 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200 text-center transition-colors min-h-[44px] flex items-center justify-center"
                  >
                    Approve Case
                  </button>
                  <button
                    onClick={() => handleResolve(item.id, 'Interview Requested')}
                    className="py-2.5 px-2 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200 text-center transition-colors min-h-[44px] flex items-center justify-center"
                  >
                    Code Interview
                  </button>
                </div>
              ) : (
                <div className="p-2 bg-emerald-50 text-emerald-800 rounded-lg text-xs font-bold text-center border border-emerald-200">
                  Resolved by Moderator ✓
                </div>
              )}
            </div>
          ))}
        </div>

        {/* 2. Desktop Full Table View (>= @3xl) */}
        <div className="hidden @3xl:block overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="bg-slate-50 uppercase text-[11px] text-slate-500 font-semibold tracking-wider">
              <tr>
                <th className="py-3 px-3">Audit ID &amp; Candidate</th>
                <th className="py-3 px-3">Assessment Target</th>
                <th className="py-3 px-3">Escalation Rationale</th>
                <th className="py-3 px-3">AI Confidence</th>
                <th className="py-3 px-3">Current Status</th>
                <th className="py-3 px-3 text-right">Moderator Decision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {flaggedCases.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-3">
                    <span className="font-mono text-[10px] text-slate-400 font-bold block">
                      #{item.id}
                    </span>
                    <span className="font-bold text-slate-900 text-sm">{item.candidateName}</span>
                  </td>

                  <td className="py-3.5 px-3 font-medium text-slate-800">
                    {item.assessmentTitle}
                  </td>

                  <td className="py-3.5 px-3 max-w-xs text-slate-600 leading-relaxed">
                    {item.flagReason}
                  </td>

                  <td className="py-3.5 px-3 font-mono font-bold text-slate-800">
                    {item.aiConfidence}%
                  </td>

                  <td className="py-3.5 px-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        item.status === 'Review Required'
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : item.status === 'Approved'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : 'bg-blue-100 text-blue-800 border border-blue-200'
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>

                  <td className="py-3.5 px-3 text-right">
                    {item.status === 'Review Required' ? (
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleResolve(item.id, 'Approved')}
                          className="px-2.5 py-1 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded border border-emerald-200"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleResolve(item.id, 'Interview Requested')}
                          className="px-2.5 py-1 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded border border-blue-200"
                        >
                          Code Interview
                        </button>
                      </div>
                    ) : (
                      <span className="text-[11px] text-slate-400 font-semibold">
                        Resolved by Moderator ✓
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Footer Navigation */}
      <div className="flex flex-col-reverse @xl:flex-row items-stretch @xl:items-center justify-between gap-3 pt-4 border-t border-slate-200">
        <button
          onClick={() => onNavigate(31)}
          className="text-xs text-slate-600 hover:text-slate-900 font-medium text-center @xl:text-left py-2 @xl:py-0"
        >
          ← Back to Assessment Rules &amp; Categories
        </button>

        <button
          onClick={() => onNavigate(29)}
          className="w-full @xl:w-auto px-5 py-2.5 bg-[#0F1E36] hover:bg-blue-950 text-white font-semibold text-xs rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 group"
        >
          <span>Return to Admin Overview</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
