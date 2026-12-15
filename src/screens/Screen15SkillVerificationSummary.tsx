import React from 'react';
import {
  CheckCircle2,
  Clock,
  HelpCircle,
  ShieldCheck,
  ArrowRight,
  ExternalLink,
  Award,
  Layers,
  FileCheck,
} from 'lucide-react';
import { ScreenId, SkillItem } from '../types';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  skills: SkillItem[];
}

export const Screen15SkillVerificationSummary: React.FC<ScreenProps> = ({
  onNavigate,
  skills,
}) => {
  return (
    <div className="max-w-5xl mx-auto py-4 @xl:py-8 px-2 @xl:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col @2xl:flex-row @2xl:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
              Stage 03: Verification Evidence Matrix
            </span>
          </div>
          <h2 className="text-xl @xl:text-3xl font-extrabold text-slate-900 tracking-tight">
            Skill Verification Summary
          </h2>
          <p className="text-xs @xl:text-sm text-slate-500 mt-1">
            Transparent distinction between self-reported CV keywords, tested skills, and verified evidence.
          </p>
        </div>

        <button
          onClick={() => onNavigate(16)}
          className="px-4 py-2 bg-[#0F1E36] hover:bg-blue-950 text-white text-xs font-bold rounded-lg shadow-sm transition-all flex items-center gap-2 self-start @2xl:self-auto"
        >
          <span>Calculate Confidence Score</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Explanation Banner */}
      <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-start gap-3">
        <div className="p-2 bg-blue-50 text-blue-600 rounded-lg shrink-0">
          <HelpCircle className="w-5 h-5" />
        </div>
        <div className="text-xs text-slate-600">
          <span className="font-bold text-slate-900">What does &quot;Verified&quot; mean? </span>
          A skill achieves <strong>VERIFIED</strong> status when the candidate passes an objective, job-relevant practical coding challenge with authenticated test suite artifacts and cross-checked CV project provenance.
        </div>
      </div>

      {/* Status Legend Badges */}
      <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600 bg-white p-3 rounded-lg border border-slate-200">
        <span className="font-bold text-slate-800">Verification Taxonomy:</span>
        <span className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> VERIFIED (Assessment Evidence)
        </span>
        <span className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 font-semibold">
          <Clock className="w-3.5 h-3.5 text-blue-600" /> TESTED (Component / Lab Sandbox)
        </span>
        <span className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-300">
          CLAIMED (CV Self-Reported Only)
        </span>
      </div>

      {/* Responsive Skill Verification: Mobile Cards (< @3xl) & Desktop Table (>= @3xl) */}
      {skills.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3 shadow-2xs">
          <div className="text-sm font-bold text-slate-900">No verified or claimed skills recorded yet</div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Upload your CV or complete a practical assessment sandbox to build your verified evidence matrix.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              onClick={() => onNavigate(6)}
              className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-lg"
            >
              Upload &amp; Parse CV
            </button>
            <button
              onClick={() => onNavigate(12)}
              className="px-4 py-2 bg-[#0F1E36] hover:bg-blue-950 text-white text-xs font-bold rounded-lg"
            >
              Start Practical Assessment
            </button>
          </div>
        </div>
      ) : (
        <>
      {/* 1. Mobile Verification Cards (< @3xl) */}
      <div className="@3xl:hidden space-y-3">
        {skills.map((skill) => (
          <div
            key={skill.id}
            className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-bold text-slate-900 text-sm truncate">{skill.name}</h3>
                <span className="text-[10px] uppercase font-semibold text-slate-400 block truncate">
                  {skill.category}
                </span>
              </div>

              {skill.status === 'VERIFIED' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 shrink-0 whitespace-nowrap">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" /> VERIFIED
                </span>
              )}
              {skill.status === 'TESTED' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200 shrink-0 whitespace-nowrap">
                  TESTED {skill.score && `(${skill.score}%)`}
                </span>
              )}
              {skill.status === 'CLAIMED' && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-200 text-slate-700 shrink-0 whitespace-nowrap">
                  CLAIMED
                </span>
              )}
            </div>

            <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100 text-xs">
              <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">
                Supporting Evidence:
              </span>
              <p className="text-slate-800 text-xs">{skill.evidenceSource || 'No practical test submitted yet'}</p>
              {skill.verifiedNotes && (
                <p className="text-[11px] text-slate-500 mt-1 italic">{skill.verifiedNotes}</p>
              )}
            </div>

            <div className="flex items-center justify-between text-xs pt-1">
              <span className="text-slate-500">
                Confidence:{' '}
                <strong
                  className={
                    skill.confidence === 'High'
                      ? 'text-emerald-600'
                      : skill.confidence === 'Medium'
                      ? 'text-blue-600'
                      : 'text-slate-400'
                  }
                >
                  {skill.confidence}
                </strong>
              </span>

              {skill.status === 'VERIFIED' ? (
                <button
                  onClick={() => onNavigate(14)}
                  className="py-2 px-3 bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold text-xs rounded-lg transition-colors min-h-[44px] flex items-center justify-center"
                >
                  Inspect Artifact
                </button>
              ) : (
                <button
                  onClick={() => onNavigate(12)}
                  className="py-2 px-3 bg-slate-100 text-slate-700 hover:bg-slate-200 font-semibold text-xs rounded-lg transition-colors min-h-[44px] flex items-center justify-center"
                >
                  Verify Skill
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* 2. Desktop Full Table View (>= @3xl) */}
      <div className="hidden @3xl:block bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3 px-4">Skill Name</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Evidence Source</th>
                <th className="py-3 px-4">AI Confidence</th>
                <th className="py-3 px-4 text-right">Action / Audit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {skills.map((skill) => (
                <tr key={skill.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-4 font-bold text-slate-900">
                    <div className="flex items-center gap-2">
                      <span>{skill.name}</span>
                      <span className="text-[10px] text-slate-400 font-normal uppercase">
                        ({skill.category})
                      </span>
                    </div>
                  </td>

                  <td className="py-3.5 px-4">
                    {skill.status === 'VERIFIED' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3" /> VERIFIED
                      </span>
                    )}
                    {skill.status === 'TESTED' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
                        TESTED {skill.score && `(${skill.score}%)`}
                      </span>
                    )}
                    {skill.status === 'CLAIMED' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-200 text-slate-700">
                        CLAIMED
                      </span>
                    )}
                  </td>

                  <td className="py-3.5 px-4">
                    <div className="font-medium text-slate-800">
                      {skill.evidenceSource || 'No practical test submitted yet'}
                    </div>
                    {skill.verifiedNotes && (
                      <div className="text-[11px] text-slate-400 mt-0.5 truncate max-w-xs">
                        {skill.verifiedNotes}
                      </div>
                    )}
                  </td>

                  <td className="py-3.5 px-4">
                    <span
                      className={`font-semibold ${
                        skill.confidence === 'High'
                          ? 'text-emerald-600'
                          : skill.confidence === 'Medium'
                          ? 'text-blue-600'
                          : 'text-slate-400'
                      }`}
                    >
                      {skill.confidence} Confidence
                    </span>
                  </td>

                  <td className="py-3.5 px-4 text-right">
                    {skill.status === 'VERIFIED' ? (
                      <button
                        onClick={() => onNavigate(14)}
                        className="text-blue-600 hover:text-blue-800 font-bold text-xs"
                      >
                        Inspect Artifact
                      </button>
                    ) : (
                      <button
                        onClick={() => onNavigate(12)}
                        className="text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded font-semibold"
                      >
                        Verify Skill
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}

      {/* Footer Navigation */}
      <div className="flex flex-col-reverse @xl:flex-row items-stretch @xl:items-center justify-between gap-3 pt-4 border-t border-slate-200">
        <button
          onClick={() => onNavigate(14)}
          className="text-xs text-slate-600 hover:text-slate-900 font-medium text-center @xl:text-left py-2 @xl:py-0"
        >
          ← Back to Assessment Result
        </button>
        <button
          onClick={() => onNavigate(16)}
          className="w-full @xl:w-auto px-6 py-2.5 bg-[#0F1E36] hover:bg-blue-950 text-white font-semibold text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 group"
        >
          <span>View Candidate Confidence Score</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>
    </div>
  );
};
