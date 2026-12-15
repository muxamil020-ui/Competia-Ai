import React, { useState } from 'react';
import {
  ShieldCheck,
  Clock,
  Code2,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Eye,
  Sparkles,
  HelpCircle,
} from 'lucide-react';
import { ScreenId, JobListing } from '../types';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  selectedJob: JobListing;
}

export const Screen12AssessmentInstructions: React.FC<ScreenProps> = ({
  onNavigate,
  selectedJob,
}) => {
  const [consentIntegrity, setConsentIntegrity] = useState(true);
  const [consentMicrophone, setConsentMicrophone] = useState(false);

  return (
    <div className="max-w-3xl mx-auto py-4 @xl:py-8 px-2 @xl:px-6 space-y-6">
      <button
        onClick={() => onNavigate(11)}
        className="text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1.5"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Application
      </button>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 @xl:p-8">
        {/* Header */}
        <div className="border-b border-slate-100 pb-6 mb-6">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="text-xs font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
              Practical Real-World Assessment
            </span>
            <span className="text-xs text-slate-400">· Non-MCQ Practical Verification</span>
          </div>
          <h2 className="text-xl @xl:text-3xl font-extrabold text-slate-900 tracking-tight">
            Python &amp; Systems Developer Assessment
          </h2>
          <p className="text-xs @xl:text-sm text-slate-500 mt-1">
            Job Candidate Evaluation for <strong className="text-slate-800">{selectedJob.company}</strong>
          </p>
        </div>

        {/* Quick Parameters Grid */}
        <div className="grid grid-cols-2 @2xl:grid-cols-4 gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200 mb-6 text-xs">
          <div>
            <span className="text-slate-500 block mb-0.5">Duration</span>
            <span className="font-extrabold text-slate-900 text-sm font-mono flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-blue-600" /> {selectedJob.assessmentDurationMinutes || 35} Mins
            </span>
          </div>
          <div>
            <span className="text-slate-500 block mb-0.5">Tasks Count</span>
            <span className="font-extrabold text-slate-900 text-sm font-mono">
              3 Tasks
            </span>
          </div>
          <div>
            <span className="text-slate-500 block mb-0.5">Assessment Format</span>
            <span className="font-extrabold text-slate-900 text-sm">
              Live Code &amp; Query
            </span>
          </div>
          <div>
            <span className="text-slate-500 block mb-0.5">Evaluation Rubric</span>
            <span className="font-extrabold text-emerald-600 text-sm font-mono">
              AI + Unit Tests
            </span>
          </div>
        </div>

        {/* Skills Being Assessed */}
        <div className="mb-6">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2.5">
            Competencies Evaluated in this Session:
          </h3>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="px-3 py-1 bg-blue-50 text-blue-800 border border-blue-200 rounded-lg font-semibold">
              Python 3.11 Algorithms
            </span>
            <span className="px-3 py-1 bg-blue-50 text-blue-800 border border-blue-200 rounded-lg font-semibold">
              Problem Solving &amp; Complexity
            </span>
            <span className="px-3 py-1 bg-blue-50 text-blue-800 border border-blue-200 rounded-lg font-semibold">
              REST API Architecture
            </span>
            <span className="px-3 py-1 bg-blue-50 text-blue-800 border border-blue-200 rounded-lg font-semibold">
              PostgreSQL Relational Queries
            </span>
          </div>
        </div>

        {/* Rules & Ethical Session Integrity Model */}
        <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-xl mb-6 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-amber-700" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-900">
              Ethical Session Integrity &amp; Anti-Bias Safeguards
            </h3>
          </div>
          <p className="text-xs text-amber-900 leading-relaxed">
            Competia AI ensures genuine skill verification without invasive surveillance. Please review our candidate fairness charter:
          </p>

          <ul className="text-xs text-amber-900/90 space-y-1.5 list-disc list-inside">
            <li>
              <strong>Complete Independently:</strong> Code must be your own authentic implementation.
            </li>
            <li>
              <strong>Natural Behavioral Allowance:</strong> Normal typing velocity variations, blinking, head movement, stretching, and brief pauses are explicitly permitted.
            </li>
            <li>
              <strong>No Automated Rejection:</strong> If suspicious automated script usage or copy-paste surges occur, the system <strong>pauses input for human review</strong> rather than auto-rejecting you.
            </li>
            <li>
              <strong>Privacy Protection:</strong> Session integrity monitoring requires explicit candidate consent.
            </li>
          </ul>
        </div>

        {/* Consent Checkbox */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl mb-6 space-y-2">
          <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-700">
            <input
              type="checkbox"
              checked={consentIntegrity}
              onChange={(e) => setConsentIntegrity(e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="font-medium">
              I understand the assessment guidelines and <strong>consent to session integrity monitoring</strong> under Competia AI&apos;s candidate fairness and anti-bias protocols.
            </span>
          </label>
        </div>

        {/* Primary CTA */}
        <div className="flex flex-col-reverse @xl:flex-row items-stretch @xl:items-center justify-between gap-3 pt-4 border-t border-slate-100">
          <span className="text-xs text-slate-500 text-center @xl:text-left">
            Once started, the {selectedJob.assessmentDurationMinutes || 35}-minute timer begins.
          </span>
          <button
            onClick={() => onNavigate(13)}
            disabled={!consentIntegrity}
            className="w-full @xl:w-auto px-6 py-2.5 bg-[#0F1E36] hover:bg-blue-950 text-white font-semibold text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 group disabled:opacity-50"
          >
            <span>I Understand &amp; Start Assessment</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
      </div>
    </div>
  );
};
