import React, { useState } from 'react';
import {
  MapPin,
  Briefcase,
  CheckCircle2,
  ShieldCheck,
  Building,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
} from 'lucide-react';
import { ScreenId, JobListing } from '../types';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  selectedJob: JobListing;
  onApplyJob?: (job: JobListing) => Promise<void> | void;
  alreadyApplied?: boolean;
}

export const Screen10JobDetails: React.FC<ScreenProps> = ({
  onNavigate,
  selectedJob,
  onApplyJob,
  alreadyApplied,
}) => {
  const [submitting, setSubmitting] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);

  const handleApply = async () => {
    setApplyError(null);
    if (alreadyApplied) {
      onNavigate(12);
      return;
    }
    setSubmitting(true);
    try {
      if (onApplyJob) {
        await onApplyJob(selectedJob);
      }
      onNavigate(11);
    } catch (err) {
      setApplyError(
        err instanceof Error ? err.message : 'Unable to submit application. Please retry.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-4 @xl:py-8 px-2 @xl:px-6 space-y-6">
      {/* Back button */}
      <button
        onClick={() => onNavigate(9)}
        className="text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1.5"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Job Listings
      </button>

      {/* Main Job Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 @xl:p-8 shadow-sm">
        <div className="flex flex-col @xl:flex-row @xl:items-start justify-between gap-4 pb-6 border-b border-slate-100">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="text-xs font-bold px-2.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                {selectedJob.department}
              </span>
              <span className="text-xs text-slate-400">· Posted {selectedJob.postedDate}</span>
            </div>
            <h1 className="text-xl @xl:text-3xl font-extrabold text-slate-900 tracking-tight">
              {selectedJob.title}
            </h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-semibold text-slate-600 mt-2">
              <span className="flex items-center gap-1.5 text-slate-900">
                <Building className="w-4 h-4 text-slate-400" />
                {selectedJob.company}
              </span>
              <span>·</span>
              <span className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-slate-400" />
                {selectedJob.location}
              </span>
              <span>·</span>
              <span className="flex items-center gap-1.5">
                <Briefcase className="w-4 h-4 text-slate-400" />
                {selectedJob.type}
              </span>
            </div>
          </div>

          <div className="@xl:text-right shrink-0">
            <div className="text-sm font-bold text-slate-900 font-mono">
              {selectedJob.salaryRange}
            </div>
            <div className="text-[11px] text-emerald-600 font-semibold mt-0.5">
              Verified Benchmark
            </div>
          </div>
        </div>

        {/* Competia AI Verification Pipeline Alert */}
        <div className="my-6 p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl flex flex-col @2xl:flex-row @2xl:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-emerald-600 text-white rounded-lg shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-emerald-950">
                Practical Assessment Required for Shortlisting
              </h4>
              <p className="text-xs text-emerald-800 mt-0.5">
                {selectedJob.company} evaluates genuine ability over self-reported keywords. You will take a <strong>{selectedJob.assessmentDurationMinutes}-minute practical challenge</strong> graded by Competia AI rubrics.
              </p>
            </div>
          </div>
          <button
            onClick={handleApply}
            disabled={submitting}
            className="w-full @2xl:w-auto px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg shadow-sm text-center shrink-0 transition-colors disabled:opacity-60"
          >
            {submitting
              ? 'Submitting Application...'
              : alreadyApplied
              ? 'Applied · Launch Assessment'
              : 'Apply & Take Assessment'}
          </button>
        </div>

        {/* Section 1: Overview & Description */}
        <div className="space-y-6 text-sm text-slate-700 leading-relaxed">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 mb-2">
              Job Overview
            </h3>
            <p className="text-xs @xl:text-sm text-slate-600 leading-relaxed">
              {selectedJob.description}
            </p>
          </div>

          {/* Required Skills Grid */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 mb-3">
              Required Competencies &amp; Importance
            </h3>
            <div className="grid grid-cols-1 @xl:grid-cols-2 gap-2.5 text-xs">
              {selectedJob.requiredSkills.map((req) => (
                <div
                  key={req.name}
                  className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-blue-600" />
                    <span className="font-bold text-slate-900">{req.name}</span>
                  </div>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                      req.priority === 'Critical'
                        ? 'bg-rose-100 text-rose-800'
                        : req.priority === 'High'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {req.priority} Priority
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Key Responsibilities */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 mb-2">
              Key Responsibilities
            </h3>
            <ul className="space-y-2 text-xs @xl:text-sm text-slate-600 list-disc list-inside">
              {selectedJob.responsibilities.map((resp, i) => (
                <li key={i}>{resp}</li>
              ))}
            </ul>
          </div>

          {/* Qualifications */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 mb-2">
              Qualifications &amp; Benchmarks
            </h3>
            <ul className="space-y-2 text-xs @xl:text-sm text-slate-600 list-disc list-inside">
              {selectedJob.qualifications.map((qual, i) => (
                <li key={i}>{qual}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Error Feedback */}
        {applyError && (
          <div className="mt-6 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{applyError}</span>
          </div>
        )}

        {/* CTA Bar */}
        <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col @xl:flex-row @xl:items-center justify-between gap-4">
          <div className="text-xs text-slate-500">
            Estimated assessment time: <span className="font-bold text-slate-900">{selectedJob.assessmentDurationMinutes} mins</span> · Instant AI rubric evaluation
          </div>

          <div className="flex flex-col-reverse @xl:flex-row items-stretch @xl:items-center gap-3 w-full @xl:w-auto">
            <button
              onClick={() => onNavigate(9)}
              className="w-full @xl:w-auto px-4 py-2.5 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Back to Jobs
            </button>
            <button
              onClick={handleApply}
              disabled={submitting}
              className="w-full @xl:w-auto px-6 py-2.5 bg-[#0F1E36] hover:bg-blue-950 text-white text-xs font-bold rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 group disabled:opacity-60"
            >
              <span>{submitting ? 'Applying...' : alreadyApplied ? 'Proceed to Assessment' : 'Apply & Take Assessment'}</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
