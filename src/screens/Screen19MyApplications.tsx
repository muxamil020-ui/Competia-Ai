import React, { useState } from 'react';
import {
  Building,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Calendar,
  FileCode,
} from 'lucide-react';
import { ScreenId, ApplicationRecord } from '../types';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  applications: ApplicationRecord[];
  onStartAssessment?: (app: ApplicationRecord) => void;
}

export const Screen19MyApplications: React.FC<ScreenProps> = ({
  onNavigate,
  applications,
  onStartAssessment,
}) => {
  const [inspectedApp, setInspectedApp] = useState<ApplicationRecord | null>(null);

  const getStatusClasses = (status: ApplicationRecord['status']) => {
    if (status === 'Shortlisted' || status === 'Hired') {
      return 'bg-emerald-100 text-emerald-800 border border-emerald-200';
    }
    if (status === 'Interview Scheduled') {
      return 'bg-blue-100 text-blue-800 border border-blue-200';
    }
    if (status === 'Rejected' || status === 'Withdrawn' || status === 'Closed') {
      return 'bg-rose-100 text-rose-800 border border-rose-200';
    }
    if (status === 'Under HR Review' || status === 'Assessment Completed') {
      return 'bg-indigo-100 text-indigo-800 border border-indigo-200';
    }
    return 'bg-amber-100 text-amber-800 border border-amber-200';
  };

  return (
    <div className="max-w-5xl mx-auto py-4 @xl:py-8 px-2 @xl:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col @xl:flex-row @xl:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
              Candidate Pipeline
            </span>
            <span className="text-xs text-slate-500">· {applications.length} Active Records</span>
          </div>
          <h2 className="text-xl @xl:text-3xl font-extrabold text-slate-900 tracking-tight">
            My Job Applications
          </h2>
          <p className="text-xs @xl:text-sm text-slate-500 mt-1">
            Track live hiring stage progress, practical assessment outcomes, and employer decisions.
          </p>
        </div>

        <button
          onClick={() => onNavigate(9)}
          className="px-4 py-2.5 bg-[#0F1E36] hover:bg-blue-950 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-2 self-start @xl:self-auto"
        >
          <span>Browse More Vacancies</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Inline Submitted Assessment Summary Drawer when inspecting */}
      {inspectedApp && (
        <div className="p-4 @xl:p-5 bg-white rounded-2xl border border-blue-200 shadow-sm space-y-3">
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <div className="text-[11px] font-mono text-blue-600 font-bold">{inspectedApp.id}</div>
              <h3 className="text-base font-bold text-slate-900">{inspectedApp.jobTitle}</h3>
              <p className="text-xs text-slate-500">{inspectedApp.company} · Applied {inspectedApp.appliedDate}</p>
            </div>
            <button
              onClick={() => setInspectedApp(null)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-900 px-2.5 py-1 rounded border border-slate-200"
            >
              Close
            </button>
          </div>

          {inspectedApp.interviewDetails && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900 flex items-start gap-2">
              <Calendar className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <strong className="block">Interview Schedule Details</strong>
                <span>{inspectedApp.interviewDetails}</span>
              </div>
            </div>
          )}

          {inspectedApp.evaluationSummary && (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 space-y-1">
              <div className="font-bold text-slate-900">Evaluation Feedback</div>
              <p>{inspectedApp.evaluationSummary}</p>
            </div>
          )}

          {inspectedApp.submittedCode && (
            <div className="rounded-xl overflow-hidden border border-slate-800 bg-[#0B132B] text-slate-100 font-mono text-xs">
              <div className="bg-slate-900 px-3 py-1.5 text-[11px] text-slate-400 flex items-center gap-1.5 border-b border-slate-800">
                <FileCode className="w-3.5 h-3.5 text-blue-400" />
                <span>Your Submitted Assessment Code</span>
              </div>
              <pre className="p-3 overflow-x-auto text-[11px] leading-relaxed">{inspectedApp.submittedCode}</pre>
            </div>
          )}
        </div>
      )}

      {applications.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3 shadow-2xs">
          <div className="text-sm font-bold text-slate-900">No applications submitted yet</div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Browse verified job vacancies to apply and unlock role-specific practical assessments.
          </p>
          <button
            onClick={() => onNavigate(9)}
            className="px-4 py-2 bg-[#0F1E36] hover:bg-blue-950 text-white text-xs font-bold rounded-lg"
          >
            Explore Open Vacancies
          </button>
        </div>
      ) : (
        <>
      {/* 1. Mobile Cards View */}
      <div className="@3xl:hidden space-y-3">
        {applications.map((app) => (
          <div
            key={app.id}
            className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="font-mono text-[10px] text-blue-600 font-bold block mb-0.5">
                  {app.id}
                </span>
                <h3 className="font-bold text-slate-900 text-sm">{app.jobTitle}</h3>
                <div className="flex items-center gap-1.5 text-xs text-slate-600 font-medium mt-0.5">
                  <Building className="w-3.5 h-3.5 text-slate-400" />
                  <span>{app.company}</span>
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${getStatusClasses(app.status)}`}
              >
                {app.status}
              </span>
            </div>

            {app.interviewDetails && (
              <div className="p-2 bg-blue-50 border border-blue-200 rounded-lg text-[11px] text-blue-900 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span className="truncate">{app.interviewDetails}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 text-xs py-2 border-y border-slate-100">
              <div>
                <span className="text-slate-400 block text-[10px]">Applied:</span>
                <span className="font-medium text-slate-700">{app.appliedDate}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Assessment Result:</span>
                {app.assessmentScore ? (
                  <span className="inline-flex items-center gap-1 font-mono font-bold text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded text-[11px]">
                    <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                    {app.assessmentScore}%
                  </span>
                ) : (
                  <span className="text-amber-600 font-semibold text-[11px]">Pending Action</span>
                )}
              </div>
            </div>

            <button
              onClick={() =>
                app.assessmentScore
                  ? setInspectedApp(app)
                  : onStartAssessment
                  ? onStartAssessment(app)
                  : onNavigate(12)
              }
              className="w-full py-2.5 px-3 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 min-h-[44px]"
            >
              <span>{app.assessmentScore ? 'Inspect Submission Proof' : 'Complete Pending Assessment'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* 2. Desktop Full Table View */}
      <div className="hidden @3xl:block bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3.5 px-4">Tracking ID &amp; Role</th>
                <th className="py-3.5 px-4">Company</th>
                <th className="py-3.5 px-4">Applied Date</th>
                <th className="py-3.5 px-4">Assessment Result</th>
                <th className="py-3.5 px-4">Current Status</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {applications.map((app) => (
                <tr key={app.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-4 px-4">
                    <span className="font-mono text-[10px] text-blue-600 font-bold block mb-0.5">
                      {app.id}
                    </span>
                    <span className="font-bold text-slate-900 text-sm block">
                      {app.jobTitle}
                    </span>
                    {app.interviewDetails && (
                      <span className="text-[11px] text-blue-700 font-medium block mt-0.5">
                        Interview: {app.interviewDetails}
                      </span>
                    )}
                  </td>

                  <td className="py-4 px-4 font-semibold text-slate-800">
                    <div className="flex items-center gap-1.5">
                      <Building className="w-3.5 h-3.5 text-slate-400" />
                      <span>{app.company}</span>
                    </div>
                  </td>

                  <td className="py-4 px-4 text-slate-500 font-medium">
                    {app.appliedDate}
                  </td>

                  <td className="py-4 px-4">
                    {app.assessmentScore ? (
                      <span className="inline-flex items-center gap-1 font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                        {app.assessmentScore}% (Verified)
                      </span>
                    ) : (
                      <span className="text-amber-600 font-semibold">Pending Action</span>
                    )}
                  </td>

                  <td className="py-4 px-4">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${getStatusClasses(app.status)}`}
                    >
                      {app.status}
                    </span>
                  </td>

                  <td className="py-4 px-4 text-right">
                    <button
                      onClick={() =>
                        app.assessmentScore
                          ? setInspectedApp(app)
                          : onStartAssessment
                          ? onStartAssessment(app)
                          : onNavigate(12)
                      }
                      className="text-xs font-bold text-blue-600 hover:text-blue-800"
                    >
                      {app.assessmentScore ? 'Inspect Proof →' : 'Start Assessment →'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}

      {/* Footer Navigation */}
      <div className="flex flex-col-reverse @xl:flex-row items-stretch @xl:items-center justify-between gap-3 pt-4 border-t border-slate-200">
        <button
          onClick={() => onNavigate(18)}
          className="text-xs text-slate-600 hover:text-slate-900 font-medium flex items-center justify-center @xl:justify-start gap-1 py-2 @xl:py-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Skill History
        </button>

        <button
          onClick={() => onNavigate(17)}
          className="w-full @xl:w-auto px-6 py-2.5 bg-[#0F1E36] hover:bg-blue-950 text-white font-semibold text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 group"
        >
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Share Competia Passport</span>
        </button>
      </div>
    </div>
  );
};
