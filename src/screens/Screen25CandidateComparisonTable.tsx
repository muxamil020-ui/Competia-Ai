import React from 'react';
import {
  Layers,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Award,
  HelpCircle,
  Eye,
} from 'lucide-react';
import { ScreenId, ApplicantCandidate } from '../types';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  applicants: ApplicantCandidate[];
  onSelectCandidate: (candidate: ApplicantCandidate) => void;
}

export const Screen25CandidateComparisonTable: React.FC<ScreenProps> = ({
  onNavigate,
  applicants,
  onSelectCandidate,
}) => {
  const [selectedMobileCandId, setSelectedMobileCandId] = React.useState<string>(
    applicants[0]?.id || ''
  );

  React.useEffect(() => {
    if (applicants.length > 0 && !applicants.some((c) => c.id === selectedMobileCandId)) {
      setSelectedMobileCandId(applicants[0].id);
    }
  }, [applicants, selectedMobileCandId]);

  const activeCand = applicants.find((c) => c.id === selectedMobileCandId) || applicants[0];

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col @xl:flex-row @xl:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
              Multi-Candidate Matrix
            </span>
            <span className="text-xs text-slate-500">· Side-by-Side Evidence Audit</span>
          </div>
          <h2 className="text-xl @xl:text-3xl font-extrabold text-slate-900 tracking-tight">
            Candidate Evidence Comparison Matrix
          </h2>
          <p className="text-xs @xl:text-sm text-slate-500 mt-1">
            Compare candidates on tangible competency dimensions without algorithmic ranking bias.
          </p>
        </div>

        <button
          onClick={() => onNavigate(26)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-1.5 self-start @xl:self-auto"
        >
          <span>Deep Code Evidence</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Mandatory Ethical Non-Biased Banner */}
      <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-900">
          <strong className="block font-bold mb-0.5">
            Competia AI Fairness Charter &amp; Non-Automated Hiring Protocol:
          </strong>
          Competia AI provides evidence, unit-test verification, and comparison context. The system does <strong>NOT make automated hiring decisions</strong> or automatically discard applicants. The final hiring authority and evaluation context remain exclusively with human recruiters.
        </div>
      </div>

      {/* 1. Mobile Candidate Comparison Cards View (< @4xl) */}
      {!activeCand ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3 shadow-2xs">
          <div className="text-sm font-bold text-slate-900">No applicants available to compare yet</div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Your comparison matrix populates automatically as candidates apply to your vacancies and complete assessments.
          </p>
          <button
            onClick={() => onNavigate(24)}
            className="px-4 py-2 bg-[#0F1E36] hover:bg-blue-950 text-white text-xs font-bold rounded-lg"
          >
            View Applicants Pool
          </button>
        </div>
      ) : (
        <>
      <div className="@4xl:hidden space-y-4">
        {/* Candidate Selector Tabs */}
        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-2">
            Select Candidate to Inspect Competency Evidence:
          </label>
          <div className="grid grid-cols-1 @xs:grid-cols-2 @2xl:grid-cols-4 gap-2">
            {applicants.map((cand) => (
              <button
                key={cand.id}
                onClick={() => setSelectedMobileCandId(cand.id)}
                className={`p-2.5 rounded-xl border text-left transition-all min-h-[44px] min-w-0 flex items-center gap-2 ${
                  selectedMobileCandId === cand.id
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                    selectedMobileCandId === cand.id ? 'bg-white/20 text-white' : 'bg-slate-900 text-white'
                  }`}
                >
                  {cand.avatar}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-xs truncate">{cand.name}</div>
                  <div
                    className={`text-[10px] font-mono ${
                      selectedMobileCandId === cand.id ? 'text-indigo-200' : 'text-blue-600 font-bold'
                    }`}
                  >
                    {cand.confidenceScore}/100
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Selected Candidate Detailed Comparison Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 @xl:p-5 shadow-2xs space-y-4 min-w-0">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 @xl:w-12 @xl:h-12 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-base shrink-0">
                {activeCand.avatar}
              </div>
              <div className="min-w-0">
                <h3 className="font-extrabold text-slate-900 text-base truncate">{activeCand.name}</h3>
                <p className="text-xs text-slate-500">{activeCand.location} · {activeCand.experience}</p>
              </div>
            </div>

            <div className="text-right bg-blue-50 px-3 py-1.5 rounded-xl border border-blue-200 shrink-0">
              <span className="text-[10px] uppercase font-bold text-blue-700 block">Confidence</span>
              <span className="font-mono font-black text-blue-700 text-xl leading-none">
                {activeCand.confidenceScore}
                <span className="text-xs text-slate-400 font-sans font-normal">/100</span>
              </span>
            </div>
          </div>

          {/* Practical Code Verification Badges */}
          <div className="grid grid-cols-1 @xs:grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-slate-500 text-[11px] block mb-0.5">Practical Assessment:</span>
              <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                {activeCand.assessmentScore > 0
                  ? `${activeCand.assessmentScore >= 70 ? 'Verified' : 'Tested'} (${activeCand.assessmentScore}%)`
                  : 'Pending'}
              </span>
            </div>
            <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-slate-500 text-[11px] block mb-0.5">Top Tested Skill:</span>
              <span className="font-bold text-slate-800">
                {activeCand.keySkills[0] || 'Core Competency'}
              </span>
            </div>
          </div>

          {/* 5 Explainable Score Formula Contributions */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between text-xs font-bold text-slate-800 mb-1">
              <span>Explainable Formula Weighting Breakdown</span>
              <span className="font-mono text-blue-600 text-[11px]">Exact 100% Total</span>
            </div>

            <div className="space-y-1.5 text-xs">
              <div>
                <div className="flex justify-between text-[11px] mb-0.5">
                  <span className="text-slate-600">1. Skill Assessment (30% max):</span>
                  <span className="font-mono font-bold text-slate-900">{activeCand.breakdown.skillAssessment} / 30</span>
                </div>
                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-600 rounded-full" style={{ width: `${(activeCand.breakdown.skillAssessment / 30) * 100}%` }}></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-0.5">
                  <span className="text-slate-600">2. Problem Solving (25% max):</span>
                  <span className="font-mono font-bold text-slate-900">{activeCand.breakdown.problemSolving} / 25</span>
                </div>
                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${(activeCand.breakdown.problemSolving / 25) * 100}%` }}></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-0.5">
                  <span className="text-slate-600">3. Practical Application (20% max):</span>
                  <span className="font-mono font-bold text-slate-900">{activeCand.breakdown.practicalApplication} / 20</span>
                </div>
                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${(activeCand.breakdown.practicalApplication / 20) * 100}%` }}></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-0.5">
                  <span className="text-slate-600">4. CV Evidence (15% max):</span>
                  <span className="font-mono font-bold text-slate-900">{activeCand.breakdown.cvEvidence} / 15</span>
                </div>
                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-amber-500 rounded-full" style={{ width: `${(activeCand.breakdown.cvEvidence / 15) * 100}%` }}></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-0.5">
                  <span className="text-slate-600">5. Skill Consistency (10% max):</span>
                  <span className="font-mono font-bold text-slate-900">{activeCand.breakdown.skillConsistency} / 10</span>
                </div>
                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-purple-600 rounded-full" style={{ width: `${(activeCand.breakdown.skillConsistency / 10) * 100}%` }}></div>
                </div>
              </div>
            </div>
          </div>

          {/* Action button */}
          <button
            onClick={() => {
              onSelectCandidate(activeCand);
              onNavigate(26);
            }}
            className="w-full py-3 bg-[#0F1E36] hover:bg-blue-950 text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 min-h-[44px]"
          >
            <span>Inspect Real Assessment Evidence &amp; Code</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 2. Desktop Comparison Matrix Table (Hidden below @4xl, visible on wide containers) */}
      <div className="hidden @4xl:block bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden min-w-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-left text-xs">
            <thead className="bg-[#0F1E36] text-white uppercase text-[11px] font-semibold tracking-wider">
              <tr>
                <th className="py-4 px-4">Candidate Name</th>
                <th className="py-4 px-3 text-center">Python (Code)</th>
                <th className="py-4 px-3 text-center">SQL (Queries)</th>
                <th className="py-4 px-3 text-center">Problem Solving (25%)</th>
                <th className="py-4 px-3 text-center">Practical App (20%)</th>
                <th className="py-4 px-3 text-center">CV Evidence (15%)</th>
                <th className="py-4 px-3 text-center">Consistency (10%)</th>
                <th className="py-4 px-4 text-center">Confidence Index</th>
                <th className="py-4 px-3 text-center">Verified Skills</th>
                <th className="py-4 px-4 text-right">Audit Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {applicants.map((cand) => (
                <tr key={cand.id} className="hover:bg-slate-50/80 transition-colors">
                  {/* Candidate Identity */}
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs">
                        {cand.avatar}
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 text-sm">{cand.name}</div>
                        <div className="text-[11px] text-slate-400 font-normal">
                          {cand.experience}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Primary Practical Score */}
                  <td className="py-4 px-3 text-center">
                    <span className="inline-flex items-center gap-1 font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      {cand.assessmentScore > 0
                        ? `${cand.assessmentScore >= 70 ? 'Verified' : 'Tested'} (${cand.assessmentScore}%)`
                        : 'Pending'}
                    </span>
                  </td>

                  {/* Top Verified Skill */}
                  <td className="py-4 px-3 text-center">
                    <span className="font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded">
                      {cand.keySkills[0] || 'N/A'}
                    </span>
                  </td>

                  {/* Problem Solving (25%) */}
                  <td className="py-4 px-3 text-center font-mono font-semibold text-slate-800">
                    {cand.breakdown.problemSolving} / 25
                  </td>

                  {/* Practical Application (20%) */}
                  <td className="py-4 px-3 text-center font-mono font-semibold text-slate-800">
                    {cand.breakdown.practicalApplication} / 20
                  </td>

                  {/* CV Evidence (15%) */}
                  <td className="py-4 px-3 text-center font-mono font-semibold text-slate-800">
                    {cand.breakdown.cvEvidence} / 15
                  </td>

                  {/* Consistency (10%) */}
                  <td className="py-4 px-3 text-center font-mono font-semibold text-slate-800">
                    {cand.breakdown.skillConsistency} / 10
                  </td>

                  {/* Overall Confidence Index */}
                  <td className="py-4 px-4 text-center">
                    <div className="inline-block p-1.5 bg-blue-50 rounded-lg border border-blue-200">
                      <span className="font-mono font-black text-blue-700 text-base">
                        {cand.confidenceScore}
                      </span>
                      <span className="text-[10px] text-slate-400 font-sans">/100</span>
                    </div>
                  </td>

                  {/* Verified Skills count */}
                  <td className="py-4 px-3 text-center">
                    <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-full border border-emerald-200 text-[11px]">
                      {cand.verifiedSkillsCount} Skills
                    </span>
                  </td>

                  {/* Action */}
                  <td className="py-4 px-4 text-right">
                    <button
                      onClick={() => {
                        onSelectCandidate(cand);
                        onNavigate(26);
                      }}
                      className="px-3 py-1.5 bg-[#0F1E36] hover:bg-blue-950 text-white font-bold text-xs rounded-lg transition-colors"
                    >
                      View Evidence
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Comparison Insights */}
      <div className="grid grid-cols-1 @2xl:grid-cols-3 gap-4 text-xs">
        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="font-bold text-slate-900 mb-1">Top Practical Score</div>
          <p className="text-slate-600 leading-relaxed">
            {(() => {
              const sorted = [...applicants].sort((a, b) => b.confidenceScore - a.confidenceScore);
              const top = sorted[0];
              return top
                ? `${top.name} leads your current applicant pool with a ${top.confidenceScore}/100 confidence score (${top.assessmentScore}% practical).`
                : 'No evaluated candidates yet.';
            })()}
          </p>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="font-bold text-slate-900 mb-1">Verification Coverage</div>
          <p className="text-slate-600 leading-relaxed">
            {applicants.filter((a) => a.assessmentScore > 0).length} of {applicants.length} applicant(s) have submitted practical sandbox code artifacts.
          </p>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="font-bold text-slate-900 mb-1">Human Recruiter Next Steps</div>
          <p className="text-slate-600 leading-relaxed">
            Inspect deep code artifacts and schedule technical interviews with your shortlisted candidates.
          </p>
        </div>
      </div>
        </>
      )}

      {/* Footer Navigation */}
      <div className="flex flex-col-reverse @xl:flex-row items-stretch @xl:items-center justify-between gap-3 pt-4 border-t border-slate-200">
        <button
          onClick={() => onNavigate(24)}
          className="text-xs text-slate-600 hover:text-slate-900 font-medium flex items-center justify-center @xl:justify-start gap-1 py-2 @xl:py-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Applicants List
        </button>

        <button
          onClick={() => onNavigate(26)}
          className="w-full @xl:w-auto px-6 py-2.5 bg-[#0F1E36] hover:bg-blue-950 text-white font-semibold text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 group"
        >
          <span>Inspect Candidate Evidence Detail</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>
    </div>
  );
};
