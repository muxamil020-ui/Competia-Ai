import React from 'react';
import {
  CheckCircle2,
  Plus,
  ArrowRight,
  ChevronRight,
  Layers,
  ShieldAlert,
} from 'lucide-react';
import { ScreenId, ApplicantCandidate, JobListing, CompanyProfile, NotificationItem } from '../types';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  jobs?: JobListing[];
  applicants?: ApplicantCandidate[];
  companyProfile?: CompanyProfile;
  notifications?: NotificationItem[];
  onSelectCandidate?: (candidate: ApplicantCandidate) => void;
}

export const Screen21EmployerDashboard: React.FC<ScreenProps> = ({
  onNavigate,
  jobs = [],
  applicants = [],
  companyProfile,
  notifications = [],
  onSelectCandidate,
}) => {
  const integrityAlerts = notifications.filter((n) => n.category === 'audit').slice(0, 6);
  const shortlistedCount = applicants.filter((a) => a.status === 'Shortlisted').length;
  const verifiedPoolCount = applicants.filter((a) => a.verifiedSkillsCount >= 2 || a.assessmentScore >= 70).length;
  const evaluatedApplicants = applicants.filter((a) => a.assessmentScore > 0);
  const avgScore = evaluatedApplicants.length
    ? Math.round(
        evaluatedApplicants.reduce((acc, a) => acc + a.assessmentScore, 0) /
          evaluatedApplicants.length
      )
    : 0;
  const latestJobTitle = jobs[0]?.title || 'No open jobs published yet';

  // Aggregate real skills across own applicants
  const skillCounts = new Map<string, number>();
  applicants.forEach((cand) => {
    cand.keySkills.forEach((sk) => {
      skillCounts.set(sk, (skillCounts.get(sk) || 0) + 1);
    });
  });
  const topSkills = Array.from(skillCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);
  const totalSkillMentions = Array.from(skillCounts.values()).reduce((a, b) => a + b, 0) || 1;

  const handleInspectCandidate = (cand: ApplicantCandidate) => {
    onSelectCandidate?.(cand);
    onNavigate(26);
  };

  return (
    <div className="w-full space-y-6">
      {/* Top Welcome / Action Banner */}
      <div className="bg-[#0F1E36] rounded-2xl p-5 @xl:p-8 text-white relative overflow-hidden shadow-lg">
        <div className="relative z-10 flex flex-col @3xl:flex-row @3xl:items-center justify-between gap-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                {companyProfile?.companyName || 'Enterprise'} Recruiter Console
              </span>
              <span className="text-xs text-slate-400">
                · {companyProfile?.location || 'Corporate Workspace'}
              </span>
            </div>
            <h1 className="text-xl @xl:text-3xl font-extrabold tracking-tight">
              Evidence-Based Technical Hiring Dashboard
            </h1>
            <p className="text-xs @xl:text-sm text-slate-300 mt-1 max-w-xl leading-relaxed">
              Review applicant practical test scores and Candidate Confidence metrics. Make informed hiring decisions backed by empirical code proof.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => onNavigate(22)}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>Create Job Vacancy</span>
            </button>
            <button
              onClick={() => onNavigate(25)}
              className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl border border-white/20 transition-all flex items-center gap-2"
            >
              <Layers className="w-4 h-4 text-emerald-400" />
              <span>Compare Candidates</span>
            </button>
          </div>
        </div>
      </div>

      {/* Real-Time Assessment Integrity Alert Cards */}
      {integrityAlerts.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-600" />
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-rose-700">
              Assessment Integrity Alerts ({integrityAlerts.length})
            </h2>
          </div>
          <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-3">
            {integrityAlerts.map((alert) => {
              const isPermanent = /permanent/i.test(`${alert.title} ${alert.description}`);
              return (
                <div
                  key={alert.id}
                  className={`rounded-xl border p-4 shadow-2xs flex flex-col gap-2 ${
                    isPermanent
                      ? 'bg-rose-50 border-rose-300'
                      : 'bg-amber-50/80 border-amber-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <ShieldAlert
                        className={`w-4 h-4 shrink-0 ${
                          isPermanent ? 'text-rose-600' : 'text-amber-600'
                        }`}
                      />
                      <span
                        className={`text-xs font-extrabold truncate ${
                          isPermanent ? 'text-rose-900' : 'text-amber-900'
                        }`}
                      >
                        {alert.title}
                      </span>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                        isPermanent
                          ? 'bg-rose-200 text-rose-900'
                          : 'bg-amber-200 text-amber-900'
                      }`}
                    >
                      {isPermanent ? 'Locked' : alert.unread ? 'New' : 'Logged'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">{alert.description}</p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] font-mono text-slate-500">{alert.timestamp}</span>
                    <button
                      type="button"
                      onClick={() => onNavigate(24)}
                      className="text-[11px] font-bold text-[#0F1E36] hover:underline flex items-center gap-1"
                    >
                      Review Applicant <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Top 5 Metrics Grid */}
      <div className="grid grid-cols-1 @xs:grid-cols-2 @2xl:grid-cols-3 @5xl:grid-cols-5 gap-3">
        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-xs text-slate-500 block mb-1">Active Vacancies</span>
          <div className="text-xl @5xl:text-2xl font-extrabold text-slate-900 font-mono">
            {jobs.length} {jobs.length === 1 ? 'Job' : 'Jobs'}
          </div>
          <span className="text-[11px] text-blue-600 font-semibold mt-1 block truncate">
            {latestJobTitle}
          </span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-xs text-slate-500 block mb-1">Active Applicants</span>
          <div className="text-xl @5xl:text-2xl font-extrabold text-slate-900 font-mono">
            {applicants.length} Profiles
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Live verified pipeline</span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-xs text-slate-500 block mb-1">Assessments Taken</span>
          <div className="text-xl @5xl:text-2xl font-extrabold text-slate-900 font-mono">
            {applicants.filter((a) => a.assessmentScore > 0).length} Evaluated
          </div>
          <span className="text-[11px] text-emerald-600 font-semibold mt-1 block">
            Avg Score: {avgScore}%
          </span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-xs text-slate-500 block mb-1">Verified Candidates</span>
          <div className="text-xl @5xl:text-2xl font-extrabold text-emerald-700 font-mono">
            {verifiedPoolCount} Verified
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Code proof confirmed</span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-xs text-slate-500 block mb-1">Shortlisted Pool</span>
          <div className="text-xl @5xl:text-2xl font-extrabold text-indigo-700 font-mono">
            {shortlistedCount} Shortlisted
          </div>
          <span className="text-[11px] text-indigo-600 font-semibold mt-1 block">Ready for HR interview</span>
        </div>
      </div>

      {/* Analytics & Distribution Row */}
      <div className="grid grid-cols-1 @4xl:grid-cols-3 gap-6">
        {/* Left: Applications & Assessment Trends (2 cols) */}
        <div className="@4xl:col-span-2 bg-white rounded-2xl border border-slate-200 p-4 @xl:p-6 shadow-2xs space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Verification Velocity &amp; Assessment Performance
              </h3>
              <p className="text-xs text-slate-500">
                Comparing claimed applicant pool against practical pass benchmarks
              </p>
            </div>
            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 shrink-0">
              Avg Score: {avgScore}%
            </span>
          </div>

          {/* Visual Trend Bars */}
          {jobs.length === 0 ? (
            <div className="p-6 bg-slate-50 rounded-xl border border-dashed border-slate-300 text-center space-y-2">
              <div className="text-xs font-bold text-slate-800">No company vacancies published yet</div>
              <p className="text-[11px] text-slate-500">
                Publish your first job vacancy to start receiving verified candidate applications and assessment metrics.
              </p>
              <button
                onClick={() => onNavigate(22)}
                className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Create Job Vacancy
              </button>
            </div>
          ) : (
            <div className="space-y-3 pt-2">
              {jobs.slice(0, 3).map((job) => {
                const jobApplicants = applicants.filter((a) =>
                  a.experience.toLowerCase().includes(job.title.toLowerCase())
                );
                const passedCount = jobApplicants.filter((a) => a.assessmentScore >= 70).length;
                const passPct = jobApplicants.length
                  ? Math.round((passedCount / jobApplicants.length) * 100)
                  : 0;
                return (
                  <div key={job.id}>
                    <div className="flex flex-wrap justify-between gap-1 text-xs font-semibold text-slate-700 mb-1">
                      <span>{job.title}</span>
                      <span className="font-mono text-blue-600">
                        {jobApplicants.length > 0
                          ? `${passPct}% Pass Rate · ${jobApplicants.length} Applicants`
                          : `${job.applicantsCount || 0} Applicants`}
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden flex">
                      <div className="bg-emerald-500 h-full" style={{ width: `${passPct}%` }}></div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-xl text-xs text-blue-900 flex flex-col @xl:flex-row items-start @xl:items-center justify-between gap-2">
            <span>
              <strong>Pipeline Summary:</strong>{' '}
              {applicants.length > 0
                ? `${evaluatedApplicants.length} of ${applicants.length} applicants completed practical coding evaluations with an average score of ${avgScore}%.`
                : 'Your organization data is isolated to vacancies owned by your company account.'}
            </span>
            <button
              onClick={() => onNavigate(24)}
              className="text-xs font-bold text-blue-700 hover:underline shrink-0"
            >
              Inspect Candidates →
            </button>
          </div>
        </div>

        {/* Right: Skill Distribution (1 col) */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 @xl:p-6 shadow-2xs space-y-4 min-w-0">
          <h3 className="text-base font-bold text-slate-900">
            Applicant Skill Distribution
          </h3>
          {topSkills.length === 0 ? (
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500 text-center">
              Skill distribution will appear automatically as candidates apply to your vacancies.
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              {topSkills.map(([skillName, count]) => {
                const pct = Math.round((count / totalSkillMentions) * 100);
                return (
                  <div key={skillName} className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <div className="flex justify-between font-bold text-slate-800 mb-1">
                      <span>{skillName}</span>
                      <span className="text-blue-600">{pct}%</span>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Demonstrated by {count} {count === 1 ? 'applicant' : 'applicants'}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <button
            onClick={() => onNavigate(25)}
            className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1"
          >
            <span>Open Candidate Comparison Matrix</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Recent High-Confidence Applicants Preview */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 @xl:p-6 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Recent Verified Applicants
            </h3>
            <p className="text-xs text-slate-500">
              Ranked by explainable Candidate Confidence Scores with direct evidence inspection
            </p>
          </div>
          <button
            onClick={() => onNavigate(24)}
            className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1"
          >
            <span>View All Applicants</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {applicants.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-300">
            No applicants have applied to your company&apos;s job vacancies yet.
          </div>
        ) : (
          <>
        {/* Mobile Cards (< @3xl) */}
        <div className="@3xl:hidden space-y-3">
          {applicants.map((cand) => (
            <div key={cand.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs shrink-0">
                    {cand.avatar}
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 text-sm truncate">{cand.name}</div>
                    <div className="text-[11px] text-slate-500 truncate">{cand.location} · {cand.experience}</div>
                  </div>
                </div>
                <div className="text-right bg-blue-50 px-2 py-1 rounded-lg border border-blue-200 shrink-0">
                  <div className="font-mono font-black text-blue-600 text-sm leading-none">
                    {cand.confidenceScore}
                    <span className="text-[10px] text-slate-400 font-sans">/100</span>
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
                <span className="inline-flex items-center gap-1 text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 text-[11px]">
                  <CheckCircle2 className="w-3 h-3" /> {cand.verifiedSkillsCount} Verified ({cand.assessmentScore}%)
                </span>
                <button
                  onClick={() => handleInspectCandidate(cand)}
                  className="px-3 py-1.5 text-xs font-bold bg-white border border-slate-200 hover:bg-blue-50 hover:text-blue-700 text-slate-700 rounded-lg transition-colors"
                >
                  Inspect Evidence
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table (>= @3xl) */}
        <div className="hidden @3xl:block overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[11px] font-semibold tracking-wider">
              <tr>
                <th className="py-2.5 px-3">Candidate</th>
                <th className="py-2.5 px-3">Experience</th>
                <th className="py-2.5 px-3">Key Skills</th>
                <th className="py-2.5 px-3">Assessment</th>
                <th className="py-2.5 px-3">Confidence Score</th>
                <th className="py-2.5 px-3">Verified Skills</th>
                <th className="py-2.5 px-3 text-right">Evidence Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {applicants.map((cand) => (
                <tr key={cand.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-[10px]">
                        {cand.avatar}
                      </div>
                      <div>
                        <div className="font-bold text-slate-900">{cand.name}</div>
                        <div className="text-[10px] text-slate-400">{cand.location}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3 font-medium text-slate-600">{cand.experience}</td>
                  <td className="py-3 px-3">
                    <span className="font-semibold text-slate-800">
                      {cand.keySkills.slice(0, 3).join(' · ')}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                      {cand.assessmentScore}%
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <span className="font-mono font-black text-blue-600 text-sm">
                      {cand.confidenceScore}
                    </span>
                    <span className="text-[10px] text-slate-400">/100</span>
                  </td>
                  <td className="py-3 px-3">
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 text-[11px]">
                      <CheckCircle2 className="w-3 h-3" /> {cand.verifiedSkillsCount} Verified
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      onClick={() => handleInspectCandidate(cand)}
                      className="px-2.5 py-1 text-xs font-bold bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 rounded transition-colors"
                    >
                      Inspect Evidence
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
          </>
        )}
      </div>
    </div>
  );
};

