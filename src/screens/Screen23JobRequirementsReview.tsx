import React, { useState } from 'react';
import {
  Sparkles,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Trash2,
  Plus,
  Loader2,
} from 'lucide-react';
import { ScreenId, DraftJobVacancy } from '../types';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  draftJob: DraftJobVacancy;
  setDraftJob: React.Dispatch<React.SetStateAction<DraftJobVacancy>>;
  onPublishJob: (draft: DraftJobVacancy) => Promise<void> | void;
}

export const Screen23JobRequirementsReview: React.FC<ScreenProps> = ({
  onNavigate,
  draftJob,
  setDraftJob,
  onPublishJob,
}) => {
  const [newSkillName, setNewSkillName] = useState('');
  const [isPublishing, setIsPublishing] = useState(false);

  const handleImportanceChange = (
    id: string,
    newImp: 'Critical' | 'High' | 'Medium' | 'Low'
  ) => {
    setDraftJob((prev) => ({
      ...prev,
      analyzedSkills: prev.analyzedSkills.map((s) =>
        s.id === id ? { ...s, importance: newImp } : s
      ),
    }));
  };

  const handleRemove = (id: string) => {
    setDraftJob((prev) => ({
      ...prev,
      analyzedSkills: prev.analyzedSkills.filter((s) => s.id !== id),
    }));
  };

  const handleAdd = () => {
    if (newSkillName.trim()) {
      setDraftJob((prev) => ({
        ...prev,
        analyzedSkills: [
          ...prev.analyzedSkills,
          {
            id: `sk-${Date.now()}`,
            name: newSkillName.trim(),
            importance: 'High',
            rationale: 'Manually designated by HR Recruiter.',
          },
        ],
      }));
      setNewSkillName('');
    }
  };

  const handleApproveAndPublish = async () => {
    setIsPublishing(true);
    try {
      await onPublishJob(draftJob);
      onNavigate(24);
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-4 @xl:py-8 px-2 @xl:px-6 space-y-6">
      <button
        onClick={() => onNavigate(22)}
        className="text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1.5"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Job Vacancy Setup
      </button>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 @xl:p-8">
        <div className="border-b border-slate-100 pb-6 mb-6">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider bg-blue-50 text-blue-700 px-2 py-0.5 rounded border border-blue-200">
              Recruiter Wizard · Step 2 of 2
            </span>
            <span className="text-xs font-semibold text-slate-500">
              · {draftJob.title} ({draftJob.department})
            </span>
          </div>
          <h2 className="text-xl @xl:text-2xl font-bold text-slate-900 tracking-tight">
            Job Requirements Review &amp; Assessment Formulation
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Review the skills extracted by Competia AI. Adjust competency priorities before publishing{' '}
            <strong>{draftJob.title}</strong> to the live job listings pool.
          </p>

          <div className="mt-4 p-3.5 bg-blue-50 border border-blue-200 rounded-xl flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-blue-600 shrink-0" />
            <div className="text-xs text-blue-900">
              <strong className="block font-bold">AI Rationale: </strong>
              These {draftJob.analyzedSkills.length} competencies and priority weights were synthesized from your job description and configured into a {draftJob.assessmentDurationMinutes}-minute practical assessment.
            </div>
          </div>
        </div>

        {/* Skill Importance Matrix */}
        <div className="space-y-3 mb-6">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider pb-1">
            <span>Competency Name &amp; Rationale</span>
            <span>Priority Level</span>
          </div>

          {draftJob.analyzedSkills.map((sk) => (
            <div
              key={sk.id}
              className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-col @xl:flex-row @xl:items-center justify-between gap-3 hover:bg-slate-100/70 transition-colors"
            >
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-slate-900">{sk.name}</span>
                  <span
                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                      sk.importance === 'Critical'
                        ? 'bg-rose-100 text-rose-800'
                        : sk.importance === 'High'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {sk.importance}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">{sk.rationale}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <select
                  value={sk.importance}
                  onChange={(e) =>
                    handleImportanceChange(
                      sk.id,
                      e.target.value as 'Critical' | 'High' | 'Medium' | 'Low'
                    )
                  }
                  className="px-2.5 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white text-slate-700"
                >
                  <option value="Critical">Critical Priority</option>
                  <option value="High">High Priority</option>
                  <option value="Medium">Medium Priority</option>
                  <option value="Low">Low Priority</option>
                </select>

                <button
                  type="button"
                  onClick={() => handleRemove(sk.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                  title="Remove Skill"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Add Skill Row */}
        <div className="flex flex-col @lg:flex-row gap-2 mb-8">
          <input
            type="text"
            value={newSkillName}
            onChange={(e) => setNewSkillName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAdd();
              }
            }}
            placeholder="Add custom required skill (e.g. AWS Lambda, Docker)..."
            className="flex-1 min-w-0 px-3 py-2 text-xs border border-slate-300 rounded-lg"
          />
          <button
            type="button"
            onClick={handleAdd}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" /> Add Requirement
          </button>
        </div>

        {/* Generated Assessment Preview */}
        <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl mb-6">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-950 mb-1">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Targeted Practical Assessment Spec Ready ({draftJob.assessmentDurationMinutes} mins)</span>
          </div>
          <p className="text-xs text-emerald-800">
            Based on the Critical &amp; High priority skills selected for <strong>{draftJob.title}</strong>:
          </p>
          <div className="mt-2 text-xs text-emerald-900 font-mono space-y-1">
            {draftJob.analyzedSkills.slice(0, 3).map((sk, idx) => (
              <div key={sk.id}>
                • Task {idx + 1}: {sk.name} Practical Evaluation ({Math.max(10, Math.round(draftJob.assessmentDurationMinutes / 3))} mins)
              </div>
            ))}
          </div>
        </div>

        {/* Footer CTAs */}
        <div className="pt-6 border-t border-slate-100 flex flex-col-reverse @xl:flex-row items-stretch @xl:items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate(22)}
            className="text-xs text-slate-600 hover:text-slate-900 font-medium text-center @xl:text-left py-2 @xl:py-0"
          >
            ← Modify Job Description
          </button>
          <button
            type="button"
            onClick={handleApproveAndPublish}
            disabled={isPublishing}
            className="w-full @xl:w-auto px-6 py-2.5 bg-[#0F1E36] hover:bg-blue-950 text-white font-semibold text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 group disabled:opacity-60"
          >
            {isPublishing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Publishing Vacancy &amp; Syncing...</span>
              </>
            ) : (
              <>
                <span>Publish Job &amp; View Applicants Pool</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

