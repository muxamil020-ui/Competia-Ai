import React, { useState } from 'react';
import {
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Plus,
  X,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { ScreenId, DraftJobVacancy } from '../types';
import { analyzeJobWithAi } from '../services/competiaService';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  draftJob: DraftJobVacancy;
  setDraftJob: React.Dispatch<React.SetStateAction<DraftJobVacancy>>;
}

export const Screen22CreateJobVacancy: React.FC<ScreenProps> = ({
  onNavigate,
  draftJob,
  setDraftJob,
}) => {
  const [newSkill, setNewSkill] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisSuccess, setAnalysisSuccess] = useState<string | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const handleAddSkill = () => {
    const trimmed = newSkill.trim();
    if (
      trimmed &&
      !draftJob.analyzedSkills.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())
    ) {
      setDraftJob((prev) => ({
        ...prev,
        analyzedSkills: [
          ...prev.analyzedSkills,
          {
            id: `sk-${Date.now()}`,
            name: trimmed,
            importance: 'High',
            rationale: 'Added manually by HR recruiter in Job Vacancy wizard.',
          },
        ],
      }));
      setNewSkill('');
    }
  };

  const handleRemoveSkill = (name: string) => {
    setDraftJob((prev) => ({
      ...prev,
      analyzedSkills: prev.analyzedSkills.filter((s) => s.name !== name),
    }));
  };

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    setAnalysisError(null);
    setAnalysisSuccess(null);
    try {
      const res = await analyzeJobWithAi({
        jobTitle: draftJob.title,
        department: draftJob.department,
        description: draftJob.description,
      });
      setDraftJob((prev) => ({
        ...prev,
        analyzedSkills: res.skills.map((s, idx) => ({
          id: `ai-sk-${Date.now()}-${idx}`,
          name: s.name,
          importance: s.importance,
          rationale: s.rationale,
        })),
        responsibilities: res.responsibilities.length ? res.responsibilities : prev.responsibilities,
        qualifications: res.qualifications.length ? res.qualifications : prev.qualifications,
        assessmentDurationMinutes: res.assessmentDurationMinutes || prev.assessmentDurationMinutes,
      }));
      setAnalysisSuccess(
        `Extracted ${res.skills.length} weighted competencies & configured a ${res.assessmentDurationMinutes}-minute assessment plan.`
      );
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : 'Unable to analyze job description.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-4 @xl:py-8 px-2 @xl:px-6">
      <button
        onClick={() => onNavigate(21)}
        className="text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1.5 mb-6"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to HR Dashboard
      </button>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 @xl:p-8">
        <div className="border-b border-slate-100 pb-6 mb-6">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider bg-blue-50 text-blue-700 px-2 py-0.5 rounded border border-blue-200">
              Recruiter Wizard · Step 1 of 2
            </span>
          </div>
          <h2 className="text-xl @xl:text-2xl font-bold text-slate-900 tracking-tight">
            Create Job Vacancy
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Define role parameters and let Competia AI formulate an objective practical assessment suite.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onNavigate(23);
          }}
          className="space-y-6"
        >
          {/* Job Overview */}
          <div className="grid grid-cols-1 @xl:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Job Title</label>
              <input
                type="text"
                value={draftJob.title}
                onChange={(e) => setDraftJob((prev) => ({ ...prev, title: e.target.value }))}
                required
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
              <input
                type="text"
                value={draftJob.department}
                onChange={(e) => setDraftJob((prev) => ({ ...prev, department: e.target.value }))}
                required
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Location</label>
              <input
                type="text"
                value={draftJob.location}
                onChange={(e) => setDraftJob((prev) => ({ ...prev, location: e.target.value }))}
                required
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Monthly Salary Range (PKR)
              </label>
              <input
                type="text"
                value={draftJob.salaryRange}
                onChange={(e) => setDraftJob((prev) => ({ ...prev, salaryRange: e.target.value }))}
                required
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono text-xs"
              />
            </div>
          </div>

          {/* Description & AI Extraction */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Job Description &amp; Technical Scope
              </label>
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={isAnalyzing}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg text-xs font-bold hover:bg-blue-100 transition-colors disabled:opacity-60"
              >
                {isAnalyzing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                )}
                <span>{isAnalyzing ? 'Analyzing Job Scope...' : 'AI: Analyze Job Requirements'}</span>
              </button>
            </div>
            <textarea
              rows={4}
              value={draftJob.description}
              onChange={(e) => setDraftJob((prev) => ({ ...prev, description: e.target.value }))}
              className="w-full p-3 text-xs border border-slate-300 rounded-lg leading-relaxed"
            />
            {analysisSuccess && (
              <div className="mt-2 p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{analysisSuccess}</span>
              </div>
            )}
            {analysisError && (
              <div className="mt-2 p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 flex items-center gap-2 font-medium">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{analysisError}</span>
              </div>
            )}
          </div>

          {/* Skills Section */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-1 mb-2">
              <label className="block text-xs font-semibold text-slate-700">
                Required Candidate Competencies
              </label>
              <span className="text-[11px] text-slate-400">
                These drive the automatic practical challenge formulation
              </span>
            </div>

            <div className="flex flex-wrap gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl mb-3">
              {draftJob.analyzedSkills.map((s) => (
                <span
                  key={s.id}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white border border-slate-300 text-xs font-bold text-slate-800 shadow-2xs"
                >
                  <span>{s.name}</span>
                  <span className="text-[10px] text-blue-600 font-semibold">({s.importance})</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveSkill(s.name)}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>

            <div className="flex flex-col @lg:flex-row gap-2">
              <input
                type="text"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSkill();
                  }
                }}
                placeholder="Add skill requirement (e.g. Docker, PyTest, Kubernetes)"
                className="flex-1 min-w-0 px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
              <button
                type="button"
                onClick={handleAddSkill}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg flex items-center justify-center gap-1 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Skill
              </button>
            </div>
          </div>

          {/* Education & Experience */}
          <div className="grid grid-cols-1 @xl:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Required Education
              </label>
              <input
                type="text"
                value={draftJob.education}
                onChange={(e) => setDraftJob((prev) => ({ ...prev, education: e.target.value }))}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Minimum Hands-on Experience
              </label>
              <input
                type="text"
                value={draftJob.minExperience}
                onChange={(e) => setDraftJob((prev) => ({ ...prev, minExperience: e.target.value }))}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {/* Wizard Action Footer */}
          <div className="pt-6 border-t border-slate-100 flex flex-col-reverse @xl:flex-row items-stretch @xl:items-center justify-between gap-3">
            <span className="text-xs text-slate-400 text-center @xl:text-left">
              Next: Review AI-Generated Skill Priority Matrix &amp; Publish to Live Job Board
            </span>
            <button
              type="submit"
              className="w-full @xl:w-auto px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 group"
            >
              <span>Review Requirements &amp; Generate Assessment</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

