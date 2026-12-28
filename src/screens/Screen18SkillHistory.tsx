import React from 'react';
import {
  ArrowRight,
  ArrowLeft,
  ExternalLink,
} from 'lucide-react';
import { ScreenId, SkillItem, CandidateProfile } from '../types';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  skills: SkillItem[];
  candidateProfile: CandidateProfile;
}

const CATEGORY_LABELS: Record<SkillItem['category'], string> = {
  technical: 'Core Language / Technical',
  framework: 'Framework & Architecture',
  problem_solving: 'Problem Solving & Algorithms',
  database: 'Data & Storage',
  business: 'Business & Operations',
  hospitality: 'Hospitality & Guest Services',
  security: 'Security & Compliance',
  communication: 'Communication & Stakeholder Skills',
  leadership: 'Leadership & Team Management',
  analytics: 'Analytics & Reporting',
  general: 'General Professional Skill',
};

export const Screen18SkillHistory: React.FC<ScreenProps> = ({
  onNavigate,
  skills,
  candidateProfile,
}) => {
  const historyItems = skills.map((sk) => {
    const claimedNote = sk.sourceFromCv
      ? `Extracted from CV artifact: ${sk.sourceFromCv}`
      : `Reported in ${candidateProfile.cvFileName || 'candidate CV profile'}`;
    const claimedStage = {
      label: 'Claimed',
      date: 'CV Parsed',
      note: claimedNote,
    };

    const stages = [claimedStage];
    if (sk.status === 'TESTED' || sk.status === 'VERIFIED' || sk.status === 'REVIEW_REQUIRED') {
      stages.push({
        label: 'Tested',
        date: sk.verifiedAt || 'Recent Sandbox',
        note:
          sk.status === 'TESTED'
            ? sk.verifiedNotes || `Completed practical lab evaluation (${sk.score ?? 75}%)`
            : `Passed automated test cases & code rubric checks`,
      });
    }
    if (sk.status === 'VERIFIED') {
      stages.push({
        label: 'Verified',
        date: sk.verifiedAt || 'Verified',
        note: `${sk.evidenceSource || 'Competia Practical Sandbox'} (${sk.score ?? 85}%) — ${
          sk.verifiedNotes || 'Approved for Competia Passport'
        }`,
      });
    }

    return {
      skill: sk.name,
      category: CATEGORY_LABELS[sk.category] || 'Technical Competency',
      stages,
      currentStatus: sk.status,
      finalScore: typeof sk.score === 'number' ? `${sk.score}%` : 'Pending',
    };
  });

  return (
    <div className="max-w-4xl mx-auto py-4 @xl:py-8 px-2 @xl:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col @xl:flex-row @xl:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
              Audit Trail
            </span>
            <span className="text-xs text-slate-500">· Provenance Progression ({candidateProfile.fullName})</span>
          </div>
          <h2 className="text-xl @xl:text-3xl font-extrabold text-slate-900 tracking-tight">
            Skill Development &amp; Verification History
          </h2>
          <p className="text-xs @xl:text-sm text-slate-500 mt-1">
            Chronological evidence record showing how each claimed keyword evolved into verified capability.
          </p>
        </div>

        <button
          onClick={() => onNavigate(19)}
          className="px-4 py-2 bg-[#0F1E36] hover:bg-blue-950 text-white text-xs font-bold rounded-lg shadow-sm transition-all flex items-center gap-1.5 self-start @xl:self-auto"
        >
          <span>My Applications</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Timeline Cards */}
      {historyItems.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3 shadow-2xs">
          <div className="text-sm font-bold text-slate-900">No skill provenance history yet</div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Upload your CV or complete a practical coding assessment to start building your verifiable skill progression timeline.
          </p>
          <button
            onClick={() => onNavigate(6)}
            className="px-4 py-2 bg-[#0F1E36] hover:bg-blue-950 text-white text-xs font-bold rounded-lg"
          >
            Upload CV &amp; Extract Skills
          </button>
        </div>
      ) : (
      <div className="space-y-4 @xl:space-y-6">
        {historyItems.map((item, idx) => (
          <div
            key={idx}
            className="bg-white rounded-2xl border border-slate-200 p-4 @xl:p-6 shadow-2xs"
          >
            <div className="flex flex-col @xl:flex-row @xl:items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {item.category}
                </span>
                <h3 className="text-base @xl:text-lg font-bold text-slate-900">{item.skill}</h3>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <span
                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                    item.currentStatus === 'VERIFIED'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : item.currentStatus === 'TESTED'
                      ? 'bg-blue-50 text-blue-800 border-blue-200'
                      : 'bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  {item.currentStatus} {item.finalScore !== 'Pending' && `(${item.finalScore})`}
                </span>
                <button
                  onClick={() => onNavigate(item.currentStatus === 'CLAIMED' ? 13 : 14)}
                  className="text-xs text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1"
                >
                  {item.currentStatus === 'CLAIMED' ? 'Take Assessment' : 'View Evidence'}{' '}
                  <ExternalLink className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Stages Pipeline */}
            <div className="mt-4 space-y-4 relative pl-4 border-l-2 border-slate-200 ml-2">
              {item.stages.map((stg, sIdx) => (
                <div key={sIdx} className="relative">
                  {/* Timeline dot */}
                  <div
                    className={`absolute -left-[23px] top-1 w-3.5 h-3.5 rounded-full border-2 border-white ${
                      stg.label === 'Verified'
                        ? 'bg-emerald-500'
                        : stg.label === 'Tested'
                        ? 'bg-blue-500'
                        : 'bg-slate-400'
                    }`}
                  ></div>

                  <div className="flex flex-col @xl:flex-row @xl:items-baseline justify-between gap-1 text-xs">
                    <span className="font-bold text-slate-900 text-sm">
                      Stage: {stg.label}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400 font-semibold">
                      {stg.date}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {stg.note}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      )}

      {/* Footer Navigation */}
      <div className="flex flex-col-reverse @xl:flex-row items-stretch @xl:items-center justify-between gap-3 pt-4 border-t border-slate-200">
        <button
          onClick={() => onNavigate(17)}
          className="text-xs text-slate-600 hover:text-slate-900 font-medium flex items-center justify-center @xl:justify-start gap-1 py-2 @xl:py-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Competia Passport
        </button>

        <button
          onClick={() => onNavigate(19)}
          className="w-full @xl:w-auto px-6 py-2.5 bg-[#0F1E36] hover:bg-blue-950 text-white font-semibold text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 group"
        >
          <span>View My Applications</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>
    </div>
  );
};

