import React from 'react';
import {
  CheckCircle2,
  Clock,
  ArrowRight,
  ShieldCheck,
  Briefcase,
  ChevronRight,
} from 'lucide-react';
import { ScreenId, CandidateProfile, SkillItem, ApplicationRecord, ConfidenceBreakdown } from '../types';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  candidateProfile: CandidateProfile;
  skills: SkillItem[];
  applications: ApplicationRecord[];
  confidenceBreakdown: ConfidenceBreakdown;
}

export const Screen08CandidateDashboard: React.FC<ScreenProps> = ({
  onNavigate,
  candidateProfile,
  skills,
  applications,
  confidenceBreakdown,
}) => {
  const verifiedSkills = skills.filter((s) => s.status === 'VERIFIED');
  const testedSkills = skills.filter((s) => s.status === 'TESTED');
  const claimedSkills = skills.filter((s) => s.status === 'CLAIMED');

  const assessedSkills = skills.filter((s) => typeof s.score === 'number');
  const avgScore =
    assessedSkills.length > 0
      ? Math.round(assessedSkills.reduce((acc, s) => acc + (s.score || 0), 0) / assessedSkills.length)
      : 0;

  const filledFields = [
    candidateProfile.fullName,
    candidateProfile.email,
    candidateProfile.education.university,
    candidateProfile.preferredRole,
    candidateProfile.cvFileName,
  ].filter(Boolean).length;
  const profileCompletionPct = Math.min(100, Math.round((filledFields / 5) * 92 + (verifiedSkills.length > 0 ? 8 : 0)));

  const verifiedSkillSummary =
    verifiedSkills.length > 0
      ? `${verifiedSkills.slice(0, 3).map((s) => s.name).join(', ')} Verified`
      : 'Complete an assessment to verify skills';

  return (
    <div className="max-w-7xl mx-auto py-4 @xl:py-8 px-2 @xl:px-6 space-y-6 @xl:space-y-8">
      {/* Welcome Banner */}
      <div className="bg-[#0F1E36] rounded-2xl p-5 @xl:p-8 text-white relative overflow-hidden shadow-lg">
        <div className="relative z-10 flex flex-col @3xl:flex-row @3xl:items-center justify-between gap-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Verified Candidate Profile
              </span>
              <span className="text-xs text-slate-400">· {candidateProfile.education.university || 'Competia Candidate'}</span>
            </div>
            <h1 className="text-xl @xl:text-3xl font-extrabold tracking-tight">
              Welcome back, {candidateProfile.fullName}
            </h1>
            <p className="text-xs @xl:text-sm text-slate-300 mt-1 max-w-xl leading-relaxed">
              Your claimed skills are benchmarked with automated practical assessments. Your explainable Candidate Confidence Score is ready for employers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => onNavigate(9)}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-2"
            >
              <Briefcase className="w-4 h-4" />
              <span>Browse Job Listings</span>
            </button>
            <button
              onClick={() => onNavigate(17)}
              className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl border border-white/20 transition-all flex items-center gap-2"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Competia Passport</span>
            </button>
          </div>
        </div>
      </div>

      {/* Top 4 Metric Cards */}
      <div className="grid grid-cols-1 @xs:grid-cols-2 @4xl:grid-cols-4 gap-3 @xl:gap-4">
        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Profile Completion</span>
            <span className="font-bold text-blue-600">{profileCompletionPct}%</span>
          </div>
          <div className="text-xl font-extrabold text-slate-900">
            {profileCompletionPct >= 85 ? 'Comprehensive' : 'In Progress'}
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full mt-2 overflow-hidden">
            <div className="h-full bg-blue-600 transition-all" style={{ width: `${profileCompletionPct}%` }}></div>
          </div>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Verified Skills</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl font-extrabold text-slate-900 font-mono">
            {verifiedSkills.length} <span className="text-xs text-slate-400 font-sans">/ {skills.length} Total</span>
          </div>
          <div className="text-[11px] text-emerald-600 font-semibold mt-1 truncate">
            {verifiedSkillSummary}
          </div>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Assessments Completed</span>
            <Clock className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-xl font-extrabold text-slate-900 font-mono">{assessedSkills.length} Tasks</div>
          <div className="text-[11px] text-slate-500 mt-1">Avg Score: {avgScore}% on Practical Tasks</div>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Active Applications</span>
            <Briefcase className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-xl font-extrabold text-slate-900 font-mono">{applications.length} Applications</div>
          <div className="text-[11px] text-purple-600 font-semibold mt-1 truncate">
            {applications[0] ? `${applications[0].company} (${applications[0].status})` : 'No active applications'}
          </div>
        </div>
      </div>

      {/* Main Row: Confidence Score Breakdown & Skill Evidence Cards */}
      <div className="grid grid-cols-1 @4xl:grid-cols-3 gap-6">
        {/* Main Card: Candidate Confidence Score */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 @xl:p-6 shadow-2xs flex flex-col justify-between min-w-0">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Candidate Confidence Score</h3>
                <p className="text-xs text-slate-500">Explainable composite metric</p>
              </div>
              <button
                onClick={() => onNavigate(16)}
                className="text-xs text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-0.5"
              >
                Inspect <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Big Score Display */}
            <div className="flex items-center justify-center py-4 bg-slate-50 rounded-xl border border-slate-100 mb-6">
              <div className="text-center">
                <div className="text-5xl font-black text-slate-900 tracking-tight font-mono">
                  {candidateProfile.confidenceScore}
                  <span className="text-2xl text-slate-400 font-sans">/100</span>
                </div>
                <div className="inline-flex items-center gap-1 mt-2 text-xs font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                  <CheckCircle2 className="w-3.5 h-3.5" />{' '}
                  {candidateProfile.confidenceScore === 0
                    ? 'Pending First Assessment'
                    : candidateProfile.confidenceScore >= 75
                    ? 'High Employability Confidence'
                    : 'Moderate Employability'}
                </div>
              </div>
            </div>

            {/* 5-Component Breakdown */}
            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between font-semibold text-slate-700 mb-1">
                  <span>Skill Assessment (30% weight)</span>
                  <span className="font-mono text-blue-600">{confidenceBreakdown.skillAssessment} / 30</span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 transition-all"
                    style={{ width: `${Math.round((confidenceBreakdown.skillAssessment / 30) * 100)}%` }}
                  ></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between font-semibold text-slate-700 mb-1">
                  <span>Problem Solving (25% weight)</span>
                  <span className="font-mono text-blue-600">{confidenceBreakdown.problemSolving} / 25</span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 transition-all"
                    style={{ width: `${Math.round((confidenceBreakdown.problemSolving / 25) * 100)}%` }}
                  ></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between font-semibold text-slate-700 mb-1">
                  <span>Practical Application (20% weight)</span>
                  <span className="font-mono text-blue-600">{confidenceBreakdown.practicalApplication} / 20</span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 transition-all"
                    style={{ width: `${Math.round((confidenceBreakdown.practicalApplication / 20) * 100)}%` }}
                  ></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between font-semibold text-slate-700 mb-1">
                  <span>CV Project Evidence (15% weight)</span>
                  <span className="font-mono text-blue-600">{confidenceBreakdown.cvEvidence} / 15</span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 transition-all"
                    style={{ width: `${Math.round((confidenceBreakdown.cvEvidence / 15) * 100)}%` }}
                  ></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between font-semibold text-slate-700 mb-1">
                  <span>Skill Consistency (10% weight)</span>
                  <span className="font-mono text-blue-600">{confidenceBreakdown.skillConsistency} / 10</span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 transition-all"
                    style={{ width: `${Math.round((confidenceBreakdown.skillConsistency / 10) * 100)}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 mt-6 border-t border-slate-100">
            <button
              onClick={() => onNavigate(16)}
              className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5"
            >
              <span>View Full Explainable Model</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Skill Evidence & Verification Status Cards */}
        <div className="@4xl:col-span-2 bg-white rounded-2xl border border-slate-200 p-4 @xl:p-6 shadow-2xs flex flex-col justify-between min-w-0">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Skill Verification Status</h3>
                <p className="text-xs text-slate-500">
                  {verifiedSkills.length} Verified · {testedSkills.length} Tested · {claimedSkills.length} Claimed Only
                </p>
              </div>
              <button
                onClick={() => onNavigate(15)}
                className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1"
              >
                <span>View All Evidence</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Skill Cards Grid */}
            {skills.length === 0 ? (
              <div className="p-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-center space-y-3 mb-4">
                <div className="text-sm font-bold text-slate-800">No skills extracted or verified yet</div>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Complete your candidate profile and upload your CV or take a practical coding task to populate your verified skill portfolio.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    onClick={() => onNavigate(5)}
                    className="px-3.5 py-1.5 text-xs font-bold bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 rounded-lg"
                  >
                    Setup Profile
                  </button>
                  <button
                    onClick={() => onNavigate(6)}
                    className="px-3.5 py-1.5 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
                  >
                    Upload &amp; Parse CV
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 @xl:grid-cols-2 gap-3 mb-4">
                {skills.slice(0, 4).map((skill) => (
                  <div
                    key={skill.id}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 truncate">{skill.name}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                          {skill.category.toUpperCase()}
                        </div>
                      </div>

                      {skill.status === 'VERIFIED' && (
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1 shrink-0 whitespace-nowrap">
                          <CheckCircle2 className="w-3 h-3" /> VERIFIED {skill.score ? `(${skill.score}%)` : ''}
                        </span>
                      )}
                      {skill.status === 'TESTED' && (
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-blue-100 text-blue-800 border border-blue-200 shrink-0 whitespace-nowrap">
                          TESTED ({skill.score}%)
                        </span>
                      )}
                      {skill.status === 'CLAIMED' && (
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-200 text-slate-700 shrink-0 whitespace-nowrap">
                          CLAIMED ONLY
                        </span>
                      )}
                    </div>

                    <div className="mt-3 text-xs text-slate-600 line-clamp-2">
                      <span className="font-semibold text-slate-700">Evidence: </span>
                      {skill.evidenceSource || skill.sourceFromCv || 'No practical assessment taken yet.'}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex flex-col @xl:flex-row @xl:items-center justify-between gap-2.5">
              <div className="flex items-start @xl:items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5 @xl:mt-0" />
                <span>
                  <strong>Live Practical Sandbox:</strong> Take a Python, REST API, or SQL assessment graded by Competia AI.
                </span>
              </div>
              <button
                onClick={() => onNavigate(12)}
                className="text-[11px] font-bold text-emerald-800 bg-white px-2.5 py-1.5 rounded-md border border-emerald-300 hover:bg-emerald-50 shrink-0 self-start @xl:self-auto"
              >
                Take New Assessment
              </button>
            </div>
          </div>

          <div className="flex flex-col @xl:flex-row @xl:items-center justify-between gap-3 pt-4 mt-6 border-t border-slate-100">
            <span className="text-xs text-slate-500">
              Next in flow: Explore software vacancies in Pakistan
            </span>
            <button
              onClick={() => onNavigate(9)}
              className="w-full @xl:w-auto px-4 py-2 bg-[#0F1E36] hover:bg-blue-950 text-white text-xs font-semibold rounded-lg shadow-sm transition-all flex items-center justify-center gap-1.5"
            >
              <span>Explore Job Listings</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
