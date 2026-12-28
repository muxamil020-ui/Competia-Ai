import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  ShieldCheck,
  Clock,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  Loader2,
  RefreshCw,
  CheckCircle2,
  Briefcase,
} from 'lucide-react';
import { ScreenId, JobListing, GeneratedAssessment } from '../types';
import { generateDynamicAssessment } from '../services/competiaService';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  selectedJob: JobListing;
  activeAssessment?: GeneratedAssessment | null;
  onAssessmentReady?: (assessment: GeneratedAssessment) => void;
}

export const Screen12AssessmentInstructions: React.FC<ScreenProps> = ({
  onNavigate,
  selectedJob,
  activeAssessment,
  onAssessmentReady,
}) => {
  const [consentIntegrity, setConsentIntegrity] = useState(true);
  const [assessment, setAssessment] = useState<GeneratedAssessment | null>(
    activeAssessment && activeAssessment.jobId === selectedJob.id ? activeAssessment : null
  );
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reused, setReused] = useState(false);
  const requestedJobIdRef = useRef<string | null>(null);

  const loadOrGenerate = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await generateDynamicAssessment(selectedJob.id);
      setAssessment(res.assessment);
      setReused(res.reused);
      onAssessmentReady?.(res.assessment);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to generate your personalized assessment. Please retry.'
      );
    } finally {
      setLoading(false);
    }
  }, [selectedJob.id, onAssessmentReady]);

  useEffect(() => {
    if (activeAssessment && activeAssessment.jobId === selectedJob.id) {
      requestedJobIdRef.current = selectedJob.id;
      setAssessment(activeAssessment);
      return;
    }
    if (requestedJobIdRef.current === selectedJob.id) {
      return;
    }
    requestedJobIdRef.current = selectedJob.id;
    void loadOrGenerate();
  }, [selectedJob.id, activeAssessment, loadOrGenerate]);

  const durationMins = assessment?.estimatedDurationMinutes || selectedJob.assessmentDurationMinutes || 35;

  return (
    <div className="max-w-3xl mx-auto py-4 @xl:py-8 px-2 @xl:px-6 space-y-6">
      <button
        onClick={() => onNavigate(11)}
        className="text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1.5"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Application
      </button>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 @xl:p-8">
        {/* Loading State */}
        {loading && !assessment && (
          <div className="py-12 text-center space-y-4">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto" />
            <div className="space-y-1">
              <h2 className="text-lg font-extrabold text-slate-900">
                Preparing Your Personalized Assessment
              </h2>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Competia AI is crafting practical workplace tasks tailored to your selected skills, proficiency levels, and the requirements for <strong>{selectedJob.title}</strong>.
              </p>
            </div>
          </div>
        )}

        {/* Error & Retry State (NO fake/simulated tasks) */}
        {!loading && errorMsg && !assessment && (
          <div className="py-8 space-y-4 text-center">
            <div className="w-12 h-12 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-extrabold text-slate-900">
                Could Not Generate Assessment
              </h2>
              <p className="text-xs text-rose-700 max-w-md mx-auto bg-rose-50 border border-rose-200 rounded-lg p-3">
                {errorMsg}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadOrGenerate()}
              className="px-5 py-2.5 bg-[#0F1E36] hover:bg-blue-950 text-white text-xs font-bold rounded-lg inline-flex items-center gap-2"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry Assessment Generation</span>
            </button>
          </div>
        )}

        {/* Ready Assessment Blueprint */}
        {assessment && (
          <>
            <div className="border-b border-slate-100 pb-6 mb-6">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                  {assessment.industry}
                </span>
                <span className="text-xs font-semibold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                  Difficulty: {assessment.difficulty}
                </span>
                {reused && (
                  <span className="text-[11px] text-emerald-700 font-semibold">
                    · Saved Assessment Loaded
                  </span>
                )}
              </div>
              <h2 className="text-xl @xl:text-3xl font-extrabold text-slate-900 tracking-tight">
                {assessment.title}
              </h2>
              <p className="text-xs @xl:text-sm text-slate-500 mt-1 flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                <span>
                  Candidate Evaluation for <strong className="text-slate-800">{assessment.jobTitle}</strong> at <strong className="text-slate-800">{assessment.company}</strong>
                </span>
              </p>
            </div>

            {/* Quick Parameters Grid */}
            <div className="grid grid-cols-2 @2xl:grid-cols-4 gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200 mb-6 text-xs">
              <div>
                <span className="text-slate-500 block mb-0.5">Duration</span>
                <span className="font-extrabold text-slate-900 text-sm font-mono flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-blue-600" /> {durationMins} Mins
                </span>
              </div>
              <div>
                <span className="text-slate-500 block mb-0.5">Tasks Count</span>
                <span className="font-extrabold text-slate-900 text-sm font-mono">
                  {assessment.tasks.length} Practical Tasks
                </span>
              </div>
              <div>
                <span className="text-slate-500 block mb-0.5">Assessment Format</span>
                <span className="font-extrabold text-slate-900 text-sm">
                  Real-World Scenarios
                </span>
              </div>
              <div>
                <span className="text-slate-500 block mb-0.5">Evaluation Rubric</span>
                <span className="font-extrabold text-emerald-600 text-sm">
                  Competency-Weighted
                </span>
              </div>
            </div>

            {/* Scenario & Instructions */}
            <div className="space-y-3 mb-6">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1.5">
                <h3 className="font-bold uppercase tracking-wider text-slate-700 text-[11px]">
                  Workplace Scenario
                </h3>
                <p className="text-slate-700 leading-relaxed">{assessment.realWorldScenario}</p>
              </div>
              <div className="p-4 bg-blue-50/60 rounded-xl border border-blue-200 text-xs space-y-1.5">
                <h3 className="font-bold uppercase tracking-wider text-blue-900 text-[11px]">
                  Instructions
                </h3>
                <p className="text-blue-900 leading-relaxed">{assessment.instructions}</p>
              </div>
            </div>

            {/* Competencies & Weights */}
            <div className="mb-6">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2.5">
                Competencies Evaluated &amp; Weights
              </h3>
              <div className="flex flex-wrap gap-2 text-xs">
                {assessment.competencyWeights.map((cw, i) => (
                  <span
                    key={i}
                    className="px-3 py-1 bg-blue-50 text-blue-800 border border-blue-200 rounded-lg font-semibold"
                  >
                    {cw.competency} · {cw.weight}% ({cw.targetProficiency})
                  </span>
                ))}
              </div>
            </div>

            {/* Expected Deliverables */}
            <div className="mb-6 p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
              <h3 className="font-bold uppercase tracking-wider text-slate-700 text-[11px]">
                Expected Deliverables
              </h3>
              <ul className="space-y-1 text-slate-700">
                {assessment.expectedDeliverables.map((d, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Rules & Ethical Session Integrity Model */}
            <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-xl mb-6 space-y-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-amber-700" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-900">
                  Ethical Session Integrity &amp; Anti-Bias Safeguards
                </h3>
              </div>
              <ul className="text-xs text-amber-900/90 space-y-1.5 list-disc list-inside">
                <li>
                  <strong>Complete Independently:</strong> Submissions must reflect your own authentic reasoning and work.
                </li>
                <li>
                  <strong>Full-Screen Freeze Enforced:</strong> Leaving full-screen, switching tabs, or pressing Back notifies the employer immediately with an integrity alert card.
                </li>
                <li>
                  <strong>Escalating Timeouts:</strong> 1st violation = <strong>2-minute timeout</strong>, 2nd violation = <strong>5-minute timeout</strong>, 3rd violation = <strong>permanent lockout</strong>.
                </li>
                <li>
                  <strong>Transparent Evaluation:</strong> Non-code tasks and code tasks without an isolated execution sandbox are evaluated qualitatively against the role rubric.
                </li>
              </ul>
            </div>

            {/* Consent Checkbox */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl mb-6">
              <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={consentIntegrity}
                  onChange={(e) => setConsentIntegrity(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="font-medium">
                  I understand the assessment guidelines and <strong>consent to session integrity monitoring</strong> under Competia AI&apos;s candidate fairness protocols.
                </span>
              </label>
            </div>

            {/* Primary CTA */}
            <div className="flex flex-col-reverse @xl:flex-row items-stretch @xl:items-center justify-between gap-3 pt-4 border-t border-slate-100">
              <span className="text-xs text-slate-500 text-center @xl:text-left">
                Once started, the {durationMins}-minute timer begins.
              </span>
              <button
                onClick={() => {
                  try {
                    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
                      void document.documentElement.requestFullscreen().catch(() => {});
                    }
                  } catch {
                    // Screen 13 will display a full-screen lock prompt if blocked
                  }
                  onNavigate(13);
                }}
                disabled={!consentIntegrity}
                className="w-full @xl:w-auto px-6 py-2.5 bg-[#0F1E36] hover:bg-blue-950 text-white font-semibold text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 group disabled:opacity-50"
              >
                <span>Enter Full-Screen &amp; Start Assessment</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
