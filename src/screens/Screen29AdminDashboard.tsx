import React from 'react';
import {
  Shield,
  Users,
  Briefcase,
  CheckCircle2,
  Clock,
  TrendingUp,
  ArrowRight,
  ChevronRight,
  AlertTriangle,
  Award,
  Layers,
  Database,
  Cpu,
  UserCog,
  Wallet,
} from 'lucide-react';
import {
  ScreenId,
  ApplicationRecord,
  EscalatedCaseRecord,
  PlatformUserRecord,
} from '../types';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  usersCount?: number;
  jobsCount?: number;
  applicationsCount?: number;
  pendingReviewsCount?: number;
  pendingCompanyCount?: number;
  rulesCount?: number;
  totalRevenuePkr?: number;
  subscribedCompaniesCount?: number;
  adminApplications?: ApplicationRecord[];
  escalatedCases?: EscalatedCaseRecord[];
  platformUsers?: PlatformUserRecord[];
}

export const Screen29AdminDashboard: React.FC<ScreenProps> = ({
  onNavigate,
  usersCount = 0,
  jobsCount = 0,
  applicationsCount = 0,
  pendingReviewsCount = 0,
  pendingCompanyCount = 0,
  rulesCount = 0,
  totalRevenuePkr = 0,
  subscribedCompaniesCount = 0,
  adminApplications = [],
  escalatedCases = [],
  platformUsers = [],
}) => {
  const completedApps = adminApplications.filter((a) => typeof a.assessmentScore === 'number');
  const verifiedPassCount = completedApps.filter((a) => (a.assessmentScore || 0) >= 70).length;
  const passPct = completedApps.length
    ? Math.round((verifiedPassCount / completedApps.length) * 100)
    : 0;
  const retestPct = completedApps.length ? Math.max(0, 100 - passPct) : 0;

  const recentActivities: { dotClass: string; actor: string; detail: string; meta: string }[] = [
    ...platformUsers
      .filter((u) => u.role === 'employer' && u.status === 'Pending Review')
      .slice(0, 2)
      .map((u) => ({
        dotClass: 'bg-amber-500',
        actor: u.companyName || u.displayName,
        detail: 'requested Enterprise company login access (pending Admin grant)',
        meta: 'Pending Access',
      })),
    ...adminApplications.slice(0, 3).map((app) => ({
      dotClass: app.assessmentScore ? 'bg-emerald-500' : 'bg-blue-500',
      actor: app.candidateName || 'Candidate',
      detail: app.assessmentScore
        ? `completed ${app.jobTitle} practical evaluation (${app.assessmentScore}%)`
        : `applied to ${app.jobTitle} at ${app.company}`,
      meta: app.appliedDate || app.status,
    })),
    ...escalatedCases
      .filter((c) => c.status === 'Review Required')
      .slice(0, 2)
      .map((c) => ({
        dotClass: 'bg-rose-500',
        actor: c.candidateName,
        detail: `flagged for human moderation (${c.assessmentTitle})`,
        meta: 'In Review Queue',
      })),
  ].slice(0, 6);
  return (
    <div className="w-full space-y-6">
      {/* Admin Header */}
      <div className="bg-[#0F1E36] rounded-2xl p-5 @xl:p-8 text-white relative overflow-hidden shadow-lg">
        <div className="relative z-10 flex flex-col @3xl:flex-row @3xl:items-center justify-between gap-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30">
                Platform Governance &amp; Administration
              </span>
              <span className="text-xs text-slate-400">· System Health: 99.98%</span>
            </div>
            <h1 className="text-xl @xl:text-3xl font-extrabold tracking-tight">
              Competia AI Global Governance Console
            </h1>
            <p className="text-xs @xl:text-sm text-slate-300 mt-1 max-w-xl leading-relaxed">
              Supervise multi-tenant assessment pipelines, manage user roles, audit rubric evaluations, and maintain ethical session integrity standards.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => onNavigate(30)}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-2"
            >
              <Users className="w-4 h-4" />
              <span>User Management</span>
            </button>
            <button
              onClick={() => onNavigate(34)}
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-2"
            >
              <Wallet className="w-4 h-4" />
              <span>Revenue &amp; Billing</span>
            </button>
            <button
              onClick={() => onNavigate(32)}
              className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-2"
            >
              <Cpu className="w-4 h-4" />
              <span>AI Performance &amp; Review Queue</span>
            </button>
          </div>
        </div>
      </div>

      {/* Top 6 Global Platform Stat Cards */}
      <div className="grid grid-cols-2 @2xl:grid-cols-3 @5xl:grid-cols-6 gap-3">
        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-xs text-slate-500 block mb-1">Registered Accounts</span>
          <div className="text-xl font-extrabold text-slate-900 font-mono">{usersCount}</div>
          <span className="text-[10px] text-blue-600 font-semibold mt-1 block">Live Firestore users</span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-xs text-slate-500 block mb-1">Active Rules</span>
          <div className="text-xl font-extrabold text-slate-900 font-mono">{rulesCount}</div>
          <span className="text-[10px] text-slate-500 mt-1 block">Configured rubrics</span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-xs text-slate-500 block mb-1">Review Queue</span>
          <div className="text-xl font-extrabold text-rose-700 font-mono">{pendingReviewsCount}</div>
          <span className="text-[10px] text-rose-600 font-semibold mt-1 block">Pending moderator</span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-xs text-slate-500 block mb-1">Applications</span>
          <div className="text-xl font-extrabold text-slate-900 font-mono">{applicationsCount}</div>
          <span className="text-[10px] text-emerald-600 font-semibold mt-1 block">Submitted records</span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-xs text-slate-500 block mb-1">Company Revenue</span>
          <div className="text-xl font-extrabold text-emerald-700 font-mono tabular-nums truncate">
            PKR {totalRevenuePkr.toLocaleString()}
          </div>
          <span className="text-[10px] text-emerald-700 font-semibold mt-1 block">
            {subscribedCompaniesCount} subscribed firms
          </span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-xs text-slate-500 block mb-1">Active Jobs</span>
          <div className="text-xl font-extrabold text-blue-700 font-mono">{jobsCount} Jobs</div>
          <span className="text-[10px] text-slate-500 mt-1 block">Marketplace pool</span>
        </div>
      </div>

      {/* Main Governance View: Platform Activity & Recent System Logs */}
      <div className="grid grid-cols-1 @4xl:grid-cols-3 gap-6">
        {/* Left: Platform Throughput & Verification Metrics (2 cols) */}
        <div className="@4xl:col-span-2 bg-white rounded-2xl border border-slate-200 p-4 @xl:p-6 shadow-2xs space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Assessment Throughput &amp; Evidence Conversion Rate
              </h3>
              <p className="text-xs text-slate-500">
                Live Firestore pipeline: evaluated applications vs review escalations
              </p>
            </div>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 shrink-0">
              {completedApps.length > 0 ? `${passPct}% Verification Pass Rate` : 'Live Monitoring'}
            </span>
          </div>

          <div className="space-y-4 pt-2">
            <div>
              <div className="flex flex-wrap justify-between gap-1 text-xs font-semibold text-slate-700 mb-1">
                <span>Practical Code Challenges Evaluated</span>
                <span className="font-mono text-blue-600">{completedApps.length} Completed</span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden flex">
                <div className="bg-emerald-500 h-full" style={{ width: `${passPct}%` }}></div>
                <div className="bg-amber-400 h-full" style={{ width: `${retestPct}%` }}></div>
              </div>
              <div className="flex flex-wrap justify-between gap-2 text-[11px] text-slate-400 mt-1">
                <span className="text-emerald-700">{verifiedPassCount} Verified Evidence (&ge;70%)</span>
                <span className="text-amber-700">
                  {Math.max(0, completedApps.length - verifiedPassCount)} Below Threshold
                </span>
                <span className="text-rose-600">{pendingReviewsCount} Human Audit Queue</span>
              </div>
            </div>

            <div className="grid grid-cols-1 @xl:grid-cols-2 gap-3 pt-2">
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                <div className="font-bold text-slate-900 mb-1">Company Login Approvals</div>
                <p className="text-slate-500 text-[11px] leading-relaxed">
                  {pendingCompanyCount} Enterprise account(s) currently awaiting Admin login access grant in Access Control.
                </p>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                <div className="font-bold text-slate-900 mb-1">Human-in-the-Loop Queue</div>
                <p className="text-slate-500 text-[11px] leading-relaxed">
                  {pendingReviewsCount} edge-case evaluation(s) currently queued for moderator review. Zero automated rejections permitted.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Quick Admin Controls (1 col) */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 @xl:p-6 shadow-2xs space-y-4 min-w-0">
          <h3 className="text-base font-bold text-slate-900">
            Governance Shortcuts
          </h3>
          <div className="space-y-2.5 text-xs">
            <button
              onClick={() => onNavigate(30)}
              className="w-full p-3 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 border border-slate-200 rounded-xl text-left transition-colors flex items-center justify-between"
            >
              <div>
                <div className="font-bold text-slate-900">User Management</div>
                <div className="text-[11px] text-slate-500">{usersCount} Registered Accounts</div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>

            <button
              onClick={() => onNavigate(31)}
              className="w-full p-3 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 border border-slate-200 rounded-xl text-left transition-colors flex items-center justify-between"
            >
              <div>
                <div className="font-bold text-slate-900">Assessment Rules &amp; Rubrics</div>
                <div className="text-[11px] text-slate-500">{rulesCount} Active Rubric Templates</div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>

            <button
              onClick={() => onNavigate(32)}
              className="w-full p-3 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 border border-slate-200 rounded-xl text-left transition-colors flex items-center justify-between"
            >
              <div>
                <div className="font-bold text-slate-900">AI Performance &amp; Audit Queue</div>
                <div className="text-[11px] text-rose-600 font-bold">{pendingReviewsCount} Cases Require Human Review</div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>

            <button
              onClick={() => onNavigate(33)}
              className="w-full p-3 bg-amber-50/60 hover:bg-amber-50 hover:border-amber-300 border border-amber-200 rounded-xl text-left transition-colors flex items-center justify-between"
            >
              <div>
                <div className="font-bold text-slate-900 flex items-center gap-1.5">
                  <UserCog className="w-3.5 h-3.5 text-amber-700" />
                  <span>Access Control &amp; Roles</span>
                </div>
                <div className="text-[11px] text-amber-800 font-semibold">
                  {pendingCompanyCount > 0
                    ? `${pendingCompanyCount} Pending Company Access Grant`
                    : `${usersCount} Database Role Controls`}
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-amber-600" />
            </button>

            <button
              onClick={() => onNavigate(34)}
              className="w-full p-3 bg-emerald-50/60 hover:bg-emerald-50 hover:border-emerald-300 border border-emerald-200 rounded-xl text-left transition-colors flex items-center justify-between"
            >
              <div>
                <div className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Wallet className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Revenue &amp; Subscriptions</span>
                </div>
                <div className="text-[11px] text-emerald-800 font-semibold font-mono tabular-nums">
                  PKR {totalRevenuePkr.toLocaleString()} · {subscribedCompaniesCount} Companies
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-emerald-600" />
            </button>
          </div>
        </div>
      </div>

      {/* Real-time System Audit Stream */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 @xl:p-6 shadow-2xs">
        <h3 className="text-base font-bold text-slate-900 mb-4">
          Live System Activity &amp; Verification Stream
        </h3>
        {recentActivities.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-500">
            No live platform submissions or company access requests recorded in Firestore yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {recentActivities.map((act, idx) => (
              <div
                key={idx}
                className="py-3 flex flex-col @xl:flex-row @xl:items-center justify-between gap-1"
              >
                <div className="flex items-start @xl:items-center gap-2.5">
                  <div className={`w-2 h-2 rounded-full ${act.dotClass} shrink-0 mt-1.5 @xl:mt-0`}></div>
                  <div>
                    <span className="font-bold text-slate-900 mr-1.5">{act.actor}</span>
                    <span className="text-slate-500">{act.detail}</span>
                  </div>
                </div>
                <span className="text-slate-500 font-mono text-[11px] pl-4 @xl:pl-0 shrink-0">
                  {act.meta}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer Navigation */}
      <div className="flex flex-col-reverse @xl:flex-row items-stretch @xl:items-center justify-between gap-3 pt-4 border-t border-slate-200">
        <button
          onClick={() => onNavigate(31)}
          className="text-xs text-slate-600 hover:text-slate-900 font-medium text-center @xl:text-left py-2 @xl:py-0"
        >
          Configure Assessment Rules &amp; Rubrics →
        </button>
        <button
          onClick={() => onNavigate(30)}
          className="w-full @xl:w-auto px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 group"
        >
          <span>Open User Management Directory</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>
    </div>
  );
};
