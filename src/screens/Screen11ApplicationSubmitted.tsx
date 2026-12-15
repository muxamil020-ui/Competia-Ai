import React from 'react';
import {
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { ScreenId, JobListing, ApplicationRecord } from '../types';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  selectedJob: JobListing;
  latestApplication?: ApplicationRecord | null;
}

export const Screen11ApplicationSubmitted: React.FC<ScreenProps> = ({
  onNavigate,
  selectedJob,
  latestApplication,
}) => {
  const trackingId = latestApplication?.id || 'APP-9921-TN';
  const appliedDate = latestApplication?.appliedDate || 'Today';
  const statusLabel = latestApplication?.status || 'Assessment Pending';

  return (
    <div className="max-w-2xl mx-auto py-4 @xl:py-10 px-2 @xl:px-6">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl p-5 @xl:p-10 text-center">
        {/* Animated Checkmark Circle */}
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-5 shadow-xs">
          <CheckCircle2 className="w-9 h-9" />
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200 mb-3">
          Step 1 Complete
        </span>

        <h2 className="text-xl @xl:text-3xl font-extrabold text-slate-900 tracking-tight mb-2">
          Application Submitted
        </h2>
        <p className="text-xs @xl:text-sm text-slate-500 max-w-md mx-auto mb-6 @xl:mb-8 leading-relaxed">
          Your candidate application has been recorded for <strong className="text-slate-800">{selectedJob.title}</strong> at <strong className="text-slate-800">{selectedJob.company}</strong>.
        </p>

        {/* Application Metadata Card */}
        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-left text-xs mb-6 @xl:mb-8 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-1 pb-2 border-b border-slate-200">
            <span className="text-slate-500">Target Role:</span>
            <span className="font-bold text-slate-900">{selectedJob.title}</span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-1 pb-2 border-b border-slate-200">
            <span className="text-slate-500">Hiring Organization:</span>
            <span className="font-bold text-slate-900">{selectedJob.company} ({selectedJob.location})</span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-1 pb-2 border-b border-slate-200 font-mono">
            <span className="text-slate-500 font-sans">Application Tracking ID:</span>
            <span className="font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
              {trackingId}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-1 pb-2 border-b border-slate-200">
            <span className="text-slate-500">Submission Date:</span>
            <span className="font-semibold text-slate-700">{appliedDate}</span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-1">
            <span className="text-slate-500">Current Hiring Stage:</span>
            <span className="font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
              {statusLabel}
            </span>
          </div>
        </div>

        {/* Hiring Timeline Milestones */}
        <div className="mb-8 text-left">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
            Hiring Pipeline Progress:
          </div>
          <div className="grid grid-cols-2 @2xl:grid-cols-4 gap-2 text-center text-xs">
            <div className="p-2.5 bg-emerald-50 border border-emerald-300 rounded-lg">
              <div className="text-emerald-700 font-bold">1. Applied</div>
              <div className="text-[10px] text-emerald-600 font-semibold mt-0.5">Completed ✓</div>
            </div>
            <div className="p-2.5 bg-blue-50 border-2 border-blue-600 rounded-lg shadow-2xs">
              <div className="text-blue-900 font-bold">2. Assessment</div>
              <div className="text-[10px] text-blue-600 font-bold mt-0.5">Pending (Now)</div>
            </div>
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg opacity-60">
              <div className="text-slate-700 font-bold">3. Verification</div>
              <div className="text-[10px] text-slate-400 mt-0.5">Upcoming</div>
            </div>
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg opacity-60">
              <div className="text-slate-700 font-bold">4. HR Review</div>
              <div className="text-[10px] text-slate-400 mt-0.5">Final Decision</div>
            </div>
          </div>
        </div>

        {/* Primary Action Button */}
        <div className="flex flex-col @xl:flex-row items-stretch @xl:items-center justify-center gap-3">
          <button
            onClick={() => onNavigate(12)}
            className="w-full @xl:w-auto px-6 py-3 bg-[#0F1E36] hover:bg-blue-950 text-white font-semibold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 group"
          >
            <span>Continue to Assessment Instructions</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </button>
          <button
            onClick={() => onNavigate(19)}
            className="w-full @xl:w-auto px-4 py-3 border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl"
          >
            View in My Applications
          </button>
        </div>
      </div>
    </div>
  );
};
