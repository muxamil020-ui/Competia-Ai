import React, { useState } from 'react';
import {
  GraduationCap,
  ArrowRight,
  Camera,
  Plus,
  X,
} from 'lucide-react';
import { ScreenId, CandidateProfile } from '../types';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  candidateProfile: CandidateProfile;
  setCandidateProfile: React.Dispatch<React.SetStateAction<CandidateProfile>>;
  onSaveProfile?: (profile: CandidateProfile) => Promise<void> | void;
}

export const Screen05CandidateProfileSetup: React.FC<ScreenProps> = ({
  onNavigate,
  candidateProfile,
  setCandidateProfile,
  onSaveProfile,
}) => {
  const [newSkill, setNewSkill] = useState('');
  const [saving, setSaving] = useState(false);

  const initials = (candidateProfile.fullName || 'MA')
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleAddSkill = () => {
    if (newSkill.trim() && !candidateProfile.technicalSkills.includes(newSkill.trim())) {
      setCandidateProfile((prev) => ({
        ...prev,
        technicalSkills: [...prev.technicalSkills, newSkill.trim()],
      }));
      setNewSkill('');
    }
  };

  const handleRemoveSkill = (skill: string) => {
    setCandidateProfile((prev) => ({
      ...prev,
      technicalSkills: prev.technicalSkills.filter((s) => s !== skill),
    }));
  };

  const handleContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveProfile?.(candidateProfile);
    } finally {
      setSaving(false);
    }
    onNavigate(6);
  };

  return (
    <div className="max-w-4xl mx-auto py-4 @xl:py-8 px-2 @xl:px-6">
      {/* Step Progress Header */}
      <div className="mb-6 @xl:mb-8">
        <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-semibold text-slate-500 mb-2">
          <span>Candidate Onboarding</span>
          <span className="text-blue-600 font-bold">Step 1 of 3: Profile Information</span>
        </div>
        <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
          <div className="h-full bg-blue-600 w-1/3 transition-all duration-300"></div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 @xl:p-8">
        <div className="border-b border-slate-100 pb-5 @xl:pb-6 mb-5 @xl:mb-6">
          <h2 className="text-xl @xl:text-2xl font-bold text-slate-900 tracking-tight">Candidate Profile Setup</h2>
          <p className="text-xs text-slate-500 mt-1">
            Build your baseline candidate record. In the next step, our AI engine parses your CV to extract evidence.
          </p>
        </div>

        <form onSubmit={handleContinue} className="space-y-6">
          {/* Avatar & Basic Info */}
          <div className="flex flex-col @xl:flex-row items-start @xl:items-center gap-4 @xl:gap-6 pb-6 border-b border-slate-100">
            <div className="relative shrink-0">
              <div className="w-16 h-16 @xl:w-20 @xl:h-20 rounded-2xl bg-slate-900 text-white flex items-center justify-center font-bold text-xl shadow-md border-2 border-white ring-2 ring-slate-100">
                {initials}
              </div>
              <button
                type="button"
                className="absolute -bottom-1 -right-1 p-1.5 bg-blue-600 text-white rounded-full border-2 border-white shadow-xs hover:bg-blue-700"
                title="Profile Avatar"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-base font-bold text-slate-900">{candidateProfile.fullName || 'Candidate Name'}</h3>
              <p className="text-xs text-slate-500">
                {candidateProfile.preferredRole} · {candidateProfile.education.university || 'University Graduate'}
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-mono text-[11px]">
                  Candidate ID: {candidateProfile.passportId || 'CP-PK-2026-904-8821'}
                </span>
                <span>·</span>
                <span>Active Seeker</span>
              </div>
            </div>
          </div>

          {/* Contact Fields */}
          <div className="grid grid-cols-1 @2xl:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                value={candidateProfile.fullName}
                onChange={(e) =>
                  setCandidateProfile({ ...candidateProfile, fullName: e.target.value })
                }
                required
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={candidateProfile.email}
                onChange={(e) =>
                  setCandidateProfile({ ...candidateProfile, email: e.target.value })
                }
                required
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone (Pakistan)</label>
              <input
                type="tel"
                value={candidateProfile.phone}
                onChange={(e) =>
                  setCandidateProfile({ ...candidateProfile, phone: e.target.value })
                }
                required
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-mono text-xs"
              />
            </div>
          </div>

          {/* Academic Background */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4 text-blue-600" />
              Higher Education (Pakistan Universities)
            </h4>
            <div className="grid grid-cols-1 @lg:grid-cols-2 @2xl:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="@lg:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">University / Institute</label>
                <input
                  type="text"
                  value={candidateProfile.education.university}
                  onChange={(e) =>
                    setCandidateProfile({
                      ...candidateProfile,
                      education: { ...candidateProfile.education, university: e.target.value },
                    })
                  }
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  placeholder="e.g. FAST-NUCES Islamabad, NUST, GIKI"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Degree Program</label>
                <input
                  type="text"
                  value={candidateProfile.education.degree}
                  onChange={(e) =>
                    setCandidateProfile({
                      ...candidateProfile,
                      education: { ...candidateProfile.education, degree: e.target.value },
                    })
                  }
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Graduation Year</label>
                <input
                  type="text"
                  value={candidateProfile.education.graduationYear}
                  onChange={(e) =>
                    setCandidateProfile({
                      ...candidateProfile,
                      education: { ...candidateProfile.education, graduationYear: e.target.value },
                    })
                  }
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white font-mono"
                />
              </div>
            </div>
          </div>

          {/* Experience & Target Role */}
          <div className="grid grid-cols-1 @lg:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Current Experience</label>
              <input
                type="text"
                value={candidateProfile.experience}
                onChange={(e) =>
                  setCandidateProfile({ ...candidateProfile, experience: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                placeholder="e.g. 1.5 Years (Junior Backend Engineer)"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Preferred Job Role</label>
              <input
                type="text"
                value={candidateProfile.preferredRole}
                onChange={(e) =>
                  setCandidateProfile({ ...candidateProfile, preferredRole: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                placeholder="e.g. Full Stack / Python Developer"
              />
            </div>
          </div>

          {/* Self-Reported Technical Skills */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <label className="block text-xs font-semibold text-slate-700">
                Self-Reported Technical Skills (To Be Tested &amp; Verified)
              </label>
              <span className="text-[11px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                Claimed Status Until Assessed
              </span>
            </div>
            <div className="flex flex-wrap gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl mb-3">
              {candidateProfile.technicalSkills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-xs font-medium text-slate-800 shadow-2xs"
                >
                  <span>{skill}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveSkill(skill)}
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
                placeholder="Type additional skill (e.g. FastAPI, PostgreSQL, Kubernetes)"
                className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg"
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

          {/* Submit Button */}
          <div className="pt-4 border-t border-slate-100 flex flex-col-reverse @xl:flex-row items-stretch @xl:items-center justify-between gap-3">
            <span className="text-xs text-slate-400 text-center @xl:text-left">
              Next: Competia AI CV Parser &amp; Skill Extraction Engine
            </span>
            <button
              type="submit"
              disabled={saving}
              className="w-full @xl:w-auto px-6 py-2.5 bg-[#0F1E36] hover:bg-blue-950 text-white font-semibold text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 group disabled:opacity-60"
            >
              <span>{saving ? 'Saving Profile...' : 'Save & Continue to CV Upload'}</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
