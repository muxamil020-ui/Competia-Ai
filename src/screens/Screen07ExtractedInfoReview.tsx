import React, { useState } from 'react';
import {
  Trash2,
  Plus,
  ArrowRight,
  Sparkles,
  GraduationCap,
  Briefcase,
  FolderGit2,
} from 'lucide-react';
import { ScreenId, SkillItem, SkillProficiency, CandidateProfile } from '../types';

const PROFICIENCY_LEVELS: SkillProficiency[] = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  candidateProfile: CandidateProfile;
  skills: SkillItem[];
  setSkills: React.Dispatch<React.SetStateAction<SkillItem[]>>;
  onConfirmReview?: () => Promise<void> | void;
}

export const Screen07ExtractedInfoReview: React.FC<ScreenProps> = ({
  onNavigate,
  candidateProfile,
  skills,
  setSkills,
  onConfirmReview,
}) => {
  const [newSkillName, setNewSkillName] = useState('');
  const [newProficiency, setNewProficiency] = useState<SkillProficiency>('Intermediate');
  const [newDuration, setNewDuration] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const handleRemove = (id: string) => {
    setSkills(skills.filter((s) => s.id !== id));
  };

  const handleUpdateSkill = (id: string, patch: Partial<SkillItem>) => {
    setSkills(skills.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const handleAdd = () => {
    if (newSkillName.trim()) {
      const newSkill: SkillItem = {
        id: `sk-${Date.now()}`,
        name: newSkillName.trim(),
        category: 'general',
        status: 'CLAIMED',
        confidence: 'Low',
        proficiency: newProficiency,
        ...(newDuration.trim() ? { experienceDuration: newDuration.trim() } : {}),
        ...(newDescription.trim() ? { description: newDescription.trim() } : {}),
        extractionConfidence: 85,
        sourceFromCv: 'Manually added by candidate during review',
      };
      setSkills([...skills, newSkill]);
      setNewSkillName('');
      setNewDuration('');
      setNewDescription('');
    }
  };

  const handleConfirm = async () => {
    setSaving(true);
    try {
      await onConfirmReview?.();
    } finally {
      setSaving(false);
    }
    onNavigate(8);
  };

  const projects =
    candidateProfile.extractedProjects && candidateProfile.extractedProjects.length > 0
      ? candidateProfile.extractedProjects
      : [
          {
            title: 'E-Commerce Customer & Inventory Ledger',
            summary:
              'Built Python microservice with PostgreSQL transactions, handling 50k customer records with deduplication logic.',
          },
          {
            title: 'Distributed Token-Bucket API Gateway',
            summary:
              'Implemented rate-limiting middleware in FastAPI with Redis caching layer and JWT security.',
          },
        ];

  return (
    <div className="max-w-4xl mx-auto py-4 @xl:py-8 px-2 @xl:px-6">
      {/* Step Progress Header */}
      <div className="mb-6 @xl:mb-8">
        <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-semibold text-slate-500 mb-2">
          <span>Candidate Onboarding</span>
          <span className="text-blue-600 font-bold">Step 3 of 3: Extracted Info Review</span>
        </div>
        <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
          <div className="h-full bg-emerald-600 w-full transition-all duration-300"></div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 @xl:p-8">
        <div className="border-b border-slate-100 pb-5 @xl:pb-6 mb-5 @xl:mb-6">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded border border-emerald-200">
              Human-in-the-Loop Review
            </span>
          </div>
          <h2 className="text-xl @xl:text-2xl font-bold text-slate-900 tracking-tight">Review AI Extracted Information</h2>
          <p className="text-xs text-slate-500 mt-1">
            Structured academic credentials, experience, and skills extracted for <strong>{candidateProfile.fullName}</strong>.
          </p>

          <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-xl flex items-start @xl:items-center gap-3">
            <Sparkles className="w-5 h-5 text-blue-600 shrink-0 mt-0.5 @xl:mt-0" />
            <div className="text-xs text-blue-900">
              <span className="font-bold">Important Principle: </span>
              AI suggestions are reviewed and confirmed by you. You have full control over which claimed skills proceed to the verification engine.
            </div>
          </div>
        </div>

        {/* Section 1: Personal Info & Education */}
        <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4 mb-6">
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700 mb-2">
              <GraduationCap className="w-4 h-4 text-blue-600" />
              <span>Extracted Education</span>
            </div>
            <div className="text-sm font-bold text-slate-900">
              {candidateProfile.education.university || 'University'}
            </div>
            <div className="text-xs text-slate-600 mt-0.5">
              {candidateProfile.education.degree || 'Bachelor of Science in Computer Science'}
            </div>
            <div className="text-[11px] text-slate-500 mt-1 font-mono">
              Graduation: {candidateProfile.education.graduationYear || '2024'}
              {candidateProfile.education.gpa ? ` · CGPA: ${candidateProfile.education.gpa}` : ''}
            </div>
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700 mb-2">
              <Briefcase className="w-4 h-4 text-blue-600" />
              <span>Extracted Experience &amp; Role</span>
            </div>
            <div className="text-sm font-bold text-slate-900">
              {candidateProfile.preferredRole || 'Software Developer'}
            </div>
            <div className="text-xs text-slate-600 mt-0.5">
              {candidateProfile.city || 'Islamabad, Pakistan'}
            </div>
            <div className="text-[11px] text-slate-500 mt-1 font-mono">
              {candidateProfile.experience || '1+ Years Software Engineering'}
            </div>
          </div>
        </div>

        {/* Section 2: AI-Extracted Skills Table with Confidence */}
        <div className="mb-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Extracted Skills &amp; AI Extraction Confidence</h3>
              <p className="text-[11px] text-slate-500">
                Skills extracted from your CV text with provenance tracking.
              </p>
            </div>
            <span className="text-xs font-bold text-slate-600">
              {skills.length} Skills Extracted
            </span>
          </div>

          <div className="space-y-2.5">
            {skills.map((skill) => (
              <div
                key={skill.id}
                className="p-3.5 bg-slate-50 hover:bg-slate-100/70 border border-slate-200 rounded-xl flex flex-col @xl:flex-row @xl:items-center justify-between gap-3 transition-colors"
              >
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5 @xl:gap-2">
                    <span className="text-sm font-bold text-slate-900">{skill.name}</span>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-blue-100 text-blue-800">
                      AI Confidence: {skill.extractionConfidence || 90}%
                    </span>
                    <span className="text-[10px] font-semibold text-slate-500 bg-white border border-slate-200 px-1.5 py-0.5 rounded">
                      Status: {skill.status}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <label className="text-[11px] font-semibold text-slate-600">Proficiency:</label>
                    <select
                      aria-label={`${skill.name} proficiency level`}
                      value={skill.proficiency || 'Intermediate'}
                      onChange={(e) =>
                        handleUpdateSkill(skill.id, {
                          proficiency: e.target.value as SkillProficiency,
                        })
                      }
                      className="px-2 py-1 text-[11px] font-bold border border-slate-300 rounded-md bg-white text-slate-800"
                    >
                      {PROFICIENCY_LEVELS.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {lvl}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={skill.experienceDuration || ''}
                      onChange={(e) =>
                        handleUpdateSkill(skill.id, { experienceDuration: e.target.value })
                      }
                      placeholder="Duration (e.g. 2 yrs)"
                      className="w-32 px-2 py-1 text-[11px] border border-slate-300 rounded-md bg-white"
                    />
                    <input
                      type="text"
                      value={skill.description || ''}
                      onChange={(e) =>
                        handleUpdateSkill(skill.id, { description: e.target.value })
                      }
                      placeholder="Brief skill notes (optional)"
                      className="flex-1 min-w-[140px] px-2 py-1 text-[11px] border border-slate-300 rounded-md bg-white"
                    />
                  </div>
                  <div className="text-xs text-slate-500">
                    <span className="font-semibold text-slate-600">Source: </span>
                    {skill.sourceFromCv || 'CV Text Parser & Project Description'}
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end @xl:self-center">
                  <button
                    type="button"
                    onClick={() => handleRemove(skill.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    title="Remove Skill"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Add skill input */}
          <div className="grid grid-cols-1 @lg:grid-cols-12 gap-2 mt-3">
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
              placeholder="Add skill (e.g. SQL, Excel, Team Management)"
              className="@lg:col-span-4 px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
            <select
              value={newProficiency}
              onChange={(e) => setNewProficiency(e.target.value as SkillProficiency)}
              className="@lg:col-span-2 px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white font-semibold text-slate-700"
            >
              {PROFICIENCY_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={newDuration}
              onChange={(e) => setNewDuration(e.target.value)}
              placeholder="Duration (optional)"
              className="@lg:col-span-2 px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="Description (optional)"
              className="@lg:col-span-2 px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
            <button
              type="button"
              onClick={handleAdd}
              className="@lg:col-span-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Skill
            </button>
          </div>
        </div>

        {/* Section 3: Extracted Projects & Certifications */}
        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 mb-6 @xl:mb-8">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700 mb-2">
            <FolderGit2 className="w-4 h-4 text-blue-600" />
            <span>Extracted Projects Evidence</span>
          </div>
          <div className="space-y-2 text-xs">
            {projects.map((proj, idx) => (
              <div key={idx} className="bg-white p-2.5 rounded-lg border border-slate-200">
                <span className="font-bold text-slate-900">{proj.title}: </span>
                <span className="text-slate-600">{proj.summary}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Confirmation CTAs */}
        <div className="flex flex-col-reverse @xl:flex-row items-stretch @xl:items-center justify-between gap-3 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={() => onNavigate(6)}
            className="text-xs text-slate-600 hover:text-slate-900 font-medium text-center @xl:text-left"
          >
            ← Back to CV Upload
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleConfirm}
            className="w-full @xl:w-auto px-5 py-2.5 bg-[#0F1E36] hover:bg-blue-950 text-white font-semibold text-xs @xl:text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 group disabled:opacity-60"
          >
            <span>{saving ? 'Syncing Profile...' : 'Confirm Profile & Go to Dashboard'}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
};
