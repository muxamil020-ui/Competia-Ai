import React, { useState } from 'react';
import {
  Search,
  Filter,
  CheckCircle2,
  Layers,
  ArrowRight,
  ShieldCheck,
  Award,
  ChevronRight,
  Check,
  UserCheck,
} from 'lucide-react';
import { ScreenId, ApplicantCandidate } from '../types';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  applicants: ApplicantCandidate[];
  onSelectCandidate: (candidate: ApplicantCandidate) => void;
  onEmployerDecision: (
    candidate: ApplicantCandidate,
    decision: 'Shortlisted' | 'Interview Scheduled' | 'Hired' | 'Rejected' | 'Under HR Review',
    interviewDetails?: string
  ) => Promise<void> | void;
}

export const Screen24ApplicantsList: React.FC<ScreenProps> = ({
  onNavigate,
  applicants,
  onSelectCandidate,
  onEmployerDecision,
}) => {
  const [search, setSearch] = useState('');
  const [filterScore, setFilterScore] = useState('All');

  const handleToggleShortlist = (cand: ApplicantCandidate) => {
    const nextStatus = cand.status === 'Shortlisted' ? 'Under HR Review' : 'Shortlisted';
    void onEmployerDecision(cand, nextStatus);
  };

  const filtered = applicants.filter((a) => {
    const matchSearch =
      a.name.toLowerCase().includes(search.toLowerCase()) ||
      a.keySkills.some((s) => s.toLowerCase().includes(search.toLowerCase()));
    const matchScore =
      filterScore === 'All'
        ? true
        : filterScore === '80+'
        ? a.confidenceScore >= 80
        : a.confidenceScore >= 70;
    return matchSearch && matchScore;
  });

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col @xl:flex-row @xl:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
              Active Technical Talent Pool
            </span>
            <span className="text-xs text-slate-500">· {applicants.length} Evaluated Submissions</span>
          </div>
          <h2 className="text-xl @xl:text-3xl font-extrabold text-slate-900 tracking-tight">
            Verified Applicants Pool
          </h2>
          <p className="text-xs @xl:text-sm text-slate-500 mt-1">
            Candidates ranked by explainable Candidate Confidence Scores with direct access to code artifacts.
          </p>
        </div>

        <button
          onClick={() => onNavigate(25)}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-2 self-start @xl:self-auto"
        >
          <Layers className="w-4 h-4" />
          <span>Candidate Comparison Matrix</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-3.5 @xl:p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col @xl:flex-row gap-3 items-stretch @xl:items-center justify-between">
        <div className="relative w-full @xl:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search candidate name or skill..."
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full @xl:w-auto">
          <span className="text-xs text-slate-500 font-semibold flex items-center gap-1">
            <Filter className="w-3 h-3" /> Min Confidence:
          </span>
          <select
            value={filterScore}
            onChange={(e) => setFilterScore(e.target.value)}
            className="flex-1 @xl:flex-initial px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-slate-50 text-slate-700"
          >
            <option value="All">All Scores</option>
            <option value="80+">80+ (High Employability)</option>
            <option value="70+">70+ (Moderate)</option>
          </select>
        </div>
      </div>

      {/* Candidates Responsive View: Mobile Cards (hidden on @3xl+) & Desktop Table (hidden below @3xl) */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3 shadow-2xs">
          <div className="text-sm font-bold text-slate-900">
            {applicants.length === 0
              ? 'No applicants for your company jobs yet'
              : 'No candidates match your search or confidence filter'}
          </div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {applicants.length === 0
              ? 'Once candidates apply to your posted vacancies, their practical code evaluations and confidence scores appear here in real time.'
              : 'Try adjusting your search query or minimum confidence filter.'}
          </p>
          {applicants.length === 0 && (
            <button
              onClick={() => onNavigate(22)}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg"
            >
              Publish a Job Vacancy
            </button>
          )}
        </div>
      ) : (
        <>
      {/* 1. Mobile Cards View (< @3xl) */}
      <div className="@3xl:hidden space-y-3">
        {filtered.map((cand) => (
          <div
            key={cand.id}
            className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3"
          >
            {/* Header: Avatar, Name, Location & Confidence Ring Badge */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-sm shrink-0">
                  {cand.avatar}
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-slate-900 text-sm truncate">{cand.name}</h3>
                  <p className="text-[11px] text-slate-500 truncate">{cand.location} · {cand.experience}</p>
                </div>
              </div>

              {/* Confidence Badge */}
              <div className="text-right shrink-0 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200">
                <div className="text-[10px] uppercase font-bold text-blue-700">Confidence</div>
                <div className="font-mono font-black text-blue-700 text-base leading-none">
                  {cand.confidenceScore}
                  <span className="text-[10px] text-slate-400 font-sans font-normal">/100</span>
                </div>
              </div>
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-2 gap-2 text-xs py-2 border-y border-slate-100">
              <div className="flex items-center justify-between px-2 py-1 bg-slate-50 rounded">
                <span className="text-slate-500 text-[11px]">Assessment:</span>
                <span className="font-mono font-bold text-slate-900">{cand.assessmentScore}%</span>
              </div>
              <div className="flex items-center justify-between px-2 py-1 bg-emerald-50 rounded text-emerald-800">
                <span className="text-[11px]">Verified Skills:</span>
                <span className="font-bold inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" /> {cand.verifiedSkillsCount}
                </span>
              </div>
            </div>

            {/* Key Skills */}
            <div className="flex flex-wrap gap-1 items-center">
              <span className="text-[10px] font-semibold text-slate-400 mr-1">Skills:</span>
              {cand.keySkills.map((sk) => (
                <span
                  key={sk}
                  className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 text-[10px] font-semibold"
                >
                  {sk}
                </span>
              ))}
            </div>

            {/* Mobile Actions: View Evidence, Compare, Shortlist (44px min height touch targets) */}
            <div className="grid grid-cols-1 @xs:grid-cols-3 gap-2 pt-1">
              <button
                onClick={() => {
                  onSelectCandidate(cand);
                  onNavigate(26);
                }}
                className="py-2 px-2 text-xs font-bold bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-center transition-colors min-h-[44px] flex items-center justify-center"
              >
                View Evidence
              </button>

              <button
                onClick={() => onNavigate(25)}
                className="py-2 px-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-center transition-colors min-h-[44px] flex items-center justify-center gap-1"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Compare</span>
              </button>

              <button
                onClick={() => handleToggleShortlist(cand)}
                className={`py-2 px-2 text-xs font-bold rounded-lg text-center transition-colors min-h-[44px] flex items-center justify-center ${
                  cand.status === 'Shortlisted'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200 hover:bg-slate-300 text-slate-800'
                }`}
              >
                {cand.status === 'Shortlisted' ? 'Shortlisted ✓' : 'Shortlist'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* 2. Desktop Full Table View (>= @3xl) */}
      <div className="hidden @3xl:block bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px] font-semibold">
              <tr>
                <th className="py-3 px-4">Candidate</th>
                <th className="py-3 px-4">Experience</th>
                <th className="py-3 px-4">Key Tested Skills</th>
                <th className="py-3 px-4">Practical Score</th>
                <th className="py-3 px-4">Confidence Index</th>
                <th className="py-3 px-4">Verified Skills</th>
                <th className="py-3 px-4">HR Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filtered.map((cand) => (
                <tr key={cand.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs">
                        {cand.avatar}
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 text-sm">{cand.name}</div>
                        <div className="text-[11px] text-slate-400">{cand.location}</div>
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-4 font-medium text-slate-600">
                    {cand.experience}
                  </td>

                  <td className="py-3.5 px-4">
                    <div className="flex flex-wrap gap-1">
                      {cand.keySkills.map((sk) => (
                        <span
                          key={sk}
                          className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 text-[10px] font-semibold"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  </td>

                  <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                    <span className="bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                      {cand.assessmentScore}%
                    </span>
                  </td>

                  <td className="py-3.5 px-4">
                    <div className="font-mono font-black text-blue-600 text-sm">
                      {cand.confidenceScore}
                      <span className="text-[10px] text-slate-400 font-sans font-normal">/100</span>
                    </div>
                  </td>

                  <td className="py-3.5 px-4">
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 text-[11px]">
                      <CheckCircle2 className="w-3 h-3" /> {cand.verifiedSkillsCount} Verified
                    </span>
                  </td>

                  <td className="py-3.5 px-4">
                    <button
                      onClick={() => handleToggleShortlist(cand)}
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border transition-colors ${
                        cand.status === 'Shortlisted'
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          : 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-emerald-50'
                      }`}
                    >
                      {cand.status}
                    </button>
                  </td>

                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => {
                          onSelectCandidate(cand);
                          onNavigate(26);
                        }}
                        className="px-2.5 py-1 text-xs font-bold bg-blue-50 text-blue-700 hover:bg-blue-100 rounded transition-colors"
                      >
                        View Evidence
                      </button>
                      <button
                        onClick={() => onNavigate(25)}
                        className="p-1 text-slate-400 hover:text-slate-700 rounded"
                        title="Compare in Matrix"
                      >
                        <Layers className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}

      {/* Summary Footer */}
      <div className="flex flex-col-reverse @xl:flex-row items-stretch @xl:items-center justify-between gap-3 pt-4 border-t border-slate-200">
        <button
          onClick={() => onNavigate(21)}
          className="text-xs text-slate-600 hover:text-slate-900 font-medium text-center @xl:text-left py-2 @xl:py-0"
        >
          ← Back to HR Dashboard
        </button>
        <button
          onClick={() => onNavigate(25)}
          className="w-full @xl:w-auto px-6 py-2.5 bg-[#0F1E36] hover:bg-blue-950 text-white font-semibold text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 group"
        >
          <span>Open Candidate Comparison Table</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>
    </div>
  );
};
