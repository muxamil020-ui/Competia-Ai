import React, { useState, useEffect } from 'react';
import {
  Clock,
  Play,
  CheckCircle2,
  AlertCircle,
  Save,
  ShieldCheck,
  Terminal,
  FileCode,
  RotateCcw,
  Sparkles,
  Loader2,
  Wand2,
} from 'lucide-react';
import {
  ScreenId,
  CandidateProfile,
  JobListing,
  AssessmentEvaluationResult,
} from '../types';
import { ASSESSMENT_TASKS } from '../data/mockData';
import {
  evaluateCodeWithAi,
  CodeEvalResponse,
  startAssessmentSession,
  autosaveAssessmentDraft,
} from '../services/competiaService';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  candidateProfile?: CandidateProfile;
  selectedJob?: JobListing;
  candidateUid?: string;
  onAssessmentEvaluated?: (result: AssessmentEvaluationResult) => Promise<void> | void;
}

const REFERENCE_SOLUTIONS: Record<number, string> = {
  0: `def deduplicate_records(records: list[dict]) -> dict:
    canonical = []
    duplicates = {}
    seen_cnic = {}
    seen_phone = {}

    for item in records:
        clean_cnic = "".join(ch for ch in item.get("cnic", "") if ch.isdigit())
        raw_phone = "".join(ch for ch in item.get("phone", "") if ch.isdigit() or ch == "+")
        if raw_phone.startswith("03"):
            norm_phone = "+92" + raw_phone[1:]
        elif raw_phone.startswith("92"):
            norm_phone = "+" + raw_phone
        else:
            norm_phone = raw_phone

        match_id = (seen_cnic.get(clean_cnic) if clean_cnic else None) or (
            seen_phone.get(norm_phone) if norm_phone else None
        )
        if match_id:
            duplicates.setdefault(match_id, []).append(item["id"])
        else:
            canonical.append(item)
            if clean_cnic:
                seen_cnic[clean_cnic] = item["id"]
            if norm_phone:
                seen_phone[norm_phone] = item["id"]

    return {
        "unique_count": len(canonical),
        "canonical_ids": [r["id"] for r in canonical],
        "duplicate_mapping": duplicates,
    }`,
  1: `import time

class TokenBucketLimiter:
    def __init__(self, capacity: int = 10, refill_rate: float = 2.0):
        self.capacity = capacity
        self.refill_rate = refill_rate
        self.buckets = {}

    def allow_request(self, api_key: str, current_time: float = None) -> bool:
        now = current_time if current_time is not None else time.time()
        tokens, last_ts = self.buckets.get(api_key, (float(self.capacity), now))
        elapsed = max(0.0, now - last_ts)
        tokens = min(float(self.capacity), tokens + elapsed * self.refill_rate)
        if tokens >= 1.0:
            self.buckets[api_key] = (tokens - 1.0, now)
            return True
        self.buckets[api_key] = (tokens, now)
        return False`,
  2: `WITH monthly_mrr AS (
    SELECT
        DATE_TRUNC('month', start_date)::date AS billing_month,
        COUNT(DISTINCT customer_id) AS active_customers,
        SUM(monthly_pkr) AS total_mrr_pkr
    FROM subscriptions
    WHERE start_date >= '2026-07-01'
      AND start_date < '2026-10-01'
      AND (cancelled_date IS NULL OR cancelled_date >= DATE_TRUNC('month', start_date))
    GROUP BY 1
)
SELECT
    billing_month,
    active_customers,
    total_mrr_pkr,
    ROUND(
        ((total_mrr_pkr - LAG(total_mrr_pkr) OVER (ORDER BY billing_month)) * 100.0)
        / NULLIF(LAG(total_mrr_pkr) OVER (ORDER BY billing_month), 0),
        2
    ) AS mrr_growth_pct
FROM monthly_mrr
ORDER BY billing_month DESC;`,
};

export const Screen13AssessmentScreen: React.FC<ScreenProps> = ({
  onNavigate,
  candidateProfile,
  selectedJob,
  candidateUid,
  onAssessmentEvaluated,
}) => {
  const initialMins = selectedJob?.assessmentDurationMinutes || 35;
  const [currentTaskIndex, setCurrentTaskIndex] = useState(0);
  const [timeLeftSeconds, setTimeLeftSeconds] = useState(initialMins * 60);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [lastSavedLabel, setLastSavedLabel] = useState<string | null>(null);
  const [codeAnswers, setCodeAnswers] = useState<Record<number, string>>({
    0: ASSESSMENT_TASKS[0].starterCode,
    1: ASSESSMENT_TASKS[1].starterCode,
    2: ASSESSMENT_TASKS[2].starterCode,
  });
  const [isRunningTests, setIsRunningTests] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [draftSavedNotice, setDraftSavedNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cachedEval, setCachedEval] = useState<{
    taskIndex: number;
    code: string;
    result: CodeEvalResponse;
  } | null>(null);

  const activeTask = ASSESSMENT_TASKS[currentTaskIndex];
  const currentCode = codeAnswers[currentTaskIndex];

  // Start server-authoritative assessment countdown session
  useEffect(() => {
    let active = true;
    const jobId = selectedJob?.id || 'job-101';
    const uid = candidateUid || 'session-candidate';
    startAssessmentSession(jobId, uid, initialMins)
      .then((session) => {
        if (!active) return;
        setAttemptId(session.attemptId);
        setTimeLeftSeconds(session.remainingSeconds);
        setRevision(session.revision);
      })
      .catch(() => {
        // Fallback to local countdown if network temporarily unavailable
      });
    return () => {
      active = false;
    };
  }, [selectedJob?.id, candidateUid, initialMins]);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeftSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleSaveDraftToServer = async (quiet = false) => {
    if (!attemptId) {
      if (!quiet) {
        setDraftSavedNotice(true);
        setTimeout(() => setDraftSavedNotice(false), 2000);
      }
      return;
    }
    try {
      const res = await autosaveAssessmentDraft(attemptId, currentCode, revision);
      setRevision(res.revision);
      setTimeLeftSeconds(res.remainingSeconds);
      setLastSavedLabel(`Saved rev #${res.revision}`);
      if (!quiet) {
        setDraftSavedNotice(true);
        setTimeout(() => setDraftSavedNotice(false), 2000);
      }
    } catch {
      if (!quiet) {
        setDraftSavedNotice(true);
        setTimeout(() => setDraftSavedNotice(false), 2000);
      }
    }
  };

  // Periodic background autosave every 20 seconds
  useEffect(() => {
    if (!attemptId) return;
    const autosaveTimer = setInterval(() => {
      void handleSaveDraftToServer(true);
    }, 20000);
    return () => clearInterval(autosaveTimer);
  }, [attemptId, currentCode, revision]);

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleRunTests = async () => {
    setErrorMsg(null);
    setIsRunningTests(true);
    try {
      const result = await evaluateCodeWithAi({
        taskTitle: activeTask.title,
        problemStatement: activeTask.problemStatement,
        expectedOutput: activeTask.expectedOutput,
        rubrics: activeTask.solutionRubrics,
        submittedCode: currentCode,
        language: activeTask.type === 'sql_query' ? 'PostgreSQL SQL' : 'Python 3.11',
      });
      setCachedEval({
        taskIndex: currentTaskIndex,
        code: currentCode,
        result,
      });
    } catch (err: any) {
      setErrorMsg(err?.message || 'AI code evaluation failed. Please retry.');
    } finally {
      setIsRunningTests(false);
    }
  };

  const handleSubmitAssessment = async () => {
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      let evalRes: CodeEvalResponse;
      if (
        cachedEval &&
        cachedEval.taskIndex === currentTaskIndex &&
        cachedEval.code === currentCode
      ) {
        evalRes = cachedEval.result;
      } else {
        evalRes = await evaluateCodeWithAi({
          taskTitle: activeTask.title,
          problemStatement: activeTask.problemStatement,
          expectedOutput: activeTask.expectedOutput,
          rubrics: activeTask.solutionRubrics,
          submittedCode: currentCode,
          language: activeTask.type === 'sql_query' ? 'PostgreSQL SQL' : 'Python 3.11',
        });
      }

      const fullResult: AssessmentEvaluationResult = {
        taskId: activeTask.id,
        taskTitle: activeTask.title,
        skillTested: activeTask.skill,
        submittedCode: currentCode,
        overallScore: evalRes.overallScore,
        passed: evalRes.passed,
        tests: evalRes.tests,
        dimensions: evalRes.dimensions,
        strengths: evalRes.strengths,
        improvements: evalRes.improvements,
        evaluationSummary: evalRes.evaluationSummary,
        evaluatedAt: new Date().toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
      };

      await onAssessmentEvaluated?.(fullResult);
      onNavigate(14);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not submit assessment for grading.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeTestResult =
    cachedEval && cachedEval.taskIndex === currentTaskIndex ? cachedEval.result : null;

  return (
    <div className="max-w-7xl mx-auto py-3 @xl:py-4 px-2 @xl:px-6 space-y-4">
      {/* Top Banner Status Bar */}
      <div className="bg-[#0F1E36] text-white rounded-xl px-3.5 @xl:px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-md">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0"></div>
          <div className="min-w-0">
            <span className="text-[11px] @xl:text-xs font-bold uppercase tracking-wider text-slate-300">
              Live Competia AI Rubric Evaluation
            </span>
            <h1 className="text-xs @xl:text-sm font-extrabold text-white truncate">
              {selectedJob?.company || 'TechNova'} · {selectedJob?.title || 'Software Developer Evaluation'}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 @xl:gap-4 w-full @2xl:w-auto justify-between @2xl:justify-end">
          <div className="flex items-center gap-1.5 bg-slate-800/80 px-2.5 @xl:px-3 py-1.5 rounded-lg border border-slate-700 text-xs">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="text-slate-300 hidden @lg:inline">Integrity: </span>
            <span className="font-bold text-emerald-400">Nominal (0 Flags)</span>
          </div>

          <div className="flex items-center gap-1.5 bg-blue-900/60 px-2.5 @xl:px-3 py-1.5 rounded-lg border border-blue-700/50">
            <Clock className="w-4 h-4 text-blue-400" />
            <span className="font-mono text-sm font-bold text-white tracking-wide">
              {formatTimer(timeLeftSeconds)}
            </span>
          </div>

          <button
            onClick={handleSubmitAssessment}
            disabled={isSubmitting || isRunningTests}
            className="px-3.5 @xl:px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-sm transition-colors flex items-center gap-1.5 disabled:opacity-60"
          >
            {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{isSubmitting ? 'Grading with AI...' : 'Submit Assessment'}</span>
          </button>
        </div>
      </div>

      {/* Mobile Task Switcher Bar */}
      <div className="@4xl:hidden bg-white p-2.5 rounded-xl border border-slate-200 shadow-2xs">
        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5 px-1">
          Select Assessment Task ({currentTaskIndex + 1}/3)
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {ASSESSMENT_TASKS.map((t, idx) => (
            <button
              key={t.id}
              onClick={() => {
                setCurrentTaskIndex(idx);
                setErrorMsg(null);
              }}
              className={`py-2 px-1 text-center rounded-lg text-xs font-bold transition-all min-h-[44px] flex flex-col items-center justify-center ${
                currentTaskIndex === idx
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              <span className="text-[10px] opacity-80">Task {idx + 1}</span>
              <span className="truncate max-w-full px-1 text-[11px]">{t.skill}</span>
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 3-Column Layout */}
      <div className="grid grid-cols-1 @4xl:grid-cols-12 gap-4">
        {/* Left Column */}
        <div className="hidden @4xl:block @4xl:col-span-3 space-y-3 min-w-0">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              Assessment Tasks (3)
            </h2>
            <div className="space-y-2">
              {ASSESSMENT_TASKS.map((t, idx) => (
                <button
                  key={t.id}
                  onClick={() => {
                    setCurrentTaskIndex(idx);
                    setErrorMsg(null);
                  }}
                  className={`w-full text-left p-3 rounded-xl border text-xs transition-all flex items-start gap-2.5 ${
                    currentTaskIndex === idx
                      ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-500'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-md flex items-center justify-center font-bold text-[10px] shrink-0 ${
                      currentTaskIndex === idx
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {idx + 1}
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 truncate">{t.title}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5 truncate">{t.skill}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs text-xs space-y-2">
            <div className="font-bold text-slate-800">Candidate Session</div>
            <div className="text-slate-500 text-[11px]">
              Candidate: <strong>{candidateProfile?.fullName || 'Muhammad Ahmed'}</strong>
            </div>
            <div className="text-slate-500 text-[11px]">
              Role: <strong>{candidateProfile?.preferredRole || 'Python / Full Stack'}</strong>
            </div>
            <div className="text-slate-500 text-[11px]">
              Evaluator: <strong>Competia Rubric Engine</strong>
            </div>
          </div>
        </div>

        {/* Center Column */}
        <div className="@4xl:col-span-6 space-y-3 min-w-0">
          <div className="bg-white rounded-xl border border-slate-200 p-3.5 @xl:p-5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 mb-3">
              <span className="text-xs font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800">
                Task {currentTaskIndex + 1} of 3
              </span>
              <span className="text-xs text-slate-500 font-mono">
                Allocated Time: ~{activeTask.duration}
              </span>
            </div>

            <h3 className="text-base font-bold text-slate-900 mb-2">{activeTask.title}</h3>
            <p className="text-xs text-slate-600 leading-relaxed mb-4">
              {activeTask.problemStatement}
            </p>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs mb-4">
              <div className="font-semibold text-slate-700 mb-1">Expected Signature / Output:</div>
              <div className="text-[11px] text-slate-500 font-mono">
                {activeTask.expectedOutput}
              </div>
            </div>

            {/* Code Editor Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 text-slate-300 px-4 py-2 rounded-t-lg font-mono text-xs">
              <div className="flex items-center gap-2">
                <FileCode className="w-3.5 h-3.5 text-blue-400" />
                <span>{activeTask.type === 'sql_query' ? 'query.sql' : 'solution.py'}</span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setCodeAnswers({
                      ...codeAnswers,
                      [currentTaskIndex]: REFERENCE_SOLUTIONS[currentTaskIndex],
                    })
                  }
                  className="text-emerald-300 hover:text-emerald-200 flex items-center gap-1 text-[11px]"
                  title="Fill sample complete implementation to test AI scoring"
                >
                  <Wand2 className="w-3 h-3" /> Load Working Sample
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCodeAnswers({
                      ...codeAnswers,
                      [currentTaskIndex]: activeTask.starterCode,
                    })
                  }
                  className="hover:text-white flex items-center gap-1 text-[11px]"
                >
                  <RotateCcw className="w-3 h-3" /> Reset
                </button>
              </div>
            </div>

            <textarea
              value={currentCode}
              onChange={(e) =>
                setCodeAnswers({
                  ...codeAnswers,
                  [currentTaskIndex]: e.target.value,
                })
              }
              rows={13}
              className="w-full p-4 bg-[#0B132B] text-slate-100 font-mono text-xs rounded-b-lg border-x border-b border-slate-800 focus:outline-hidden focus:ring-1 focus:ring-blue-500 resize-y leading-relaxed"
              spellCheck={false}
            />

            <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-3 border-t border-slate-100">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => void handleSaveDraftToServer(false)}
                  className="px-3 py-1.5 border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5 text-slate-500" />
                  {draftSavedNotice ? 'Draft Saved ✓' : 'Save Draft'}
                </button>
                {lastSavedLabel && (
                  <span className="text-[11px] font-mono text-emerald-600">{lastSavedLabel}</span>
                )}
              </div>

              <button
                type="button"
                onClick={handleRunTests}
                disabled={isRunningTests || isSubmitting}
                className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 disabled:opacity-50"
              >
                {isRunningTests ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current" />
                )}
                {isRunningTests ? 'Running AI Rubric Evaluation...' : 'Run Practical Unit Tests'}
              </button>
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="@4xl:col-span-3 space-y-3 min-w-0">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs text-xs">
            <h4 className="font-bold text-slate-900 mb-2 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-blue-600" />
              Evaluation Rubrics
            </h4>
            <p className="text-[11px] text-slate-500 mb-3">
              AI evaluates code logic, edge cases, and complexity against task rubrics. Unimplemented TODO stubs will fail.
            </p>
            <div className="space-y-2">
              {activeTask.solutionRubrics.map((r, i) => (
                <div key={i} className="flex items-start gap-2 text-[11px] text-slate-700">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{r}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs text-xs">
            <h4 className="font-bold text-slate-900 mb-2 flex items-center gap-1.5">
              <Terminal className="w-4 h-4 text-slate-600" />
              AI Rubric Output
            </h4>

            {activeTestResult ? (
              <div className="space-y-2 mt-2">
                <div
                  className={`p-2 rounded-lg text-[11px] font-bold border ${
                    activeTestResult.passed
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {activeTestResult.passed ? '✓ PASSED' : '✕ NEEDS WORK'} · Score: {activeTestResult.overallScore}%
                </div>
                {activeTestResult.tests.map((t, idx) => (
                  <div
                    key={idx}
                    className={`p-2 rounded-lg border text-[11px] ${
                      t.passed ? 'bg-slate-50 border-slate-100' : 'bg-rose-50/50 border-rose-200'
                    }`}
                  >
                    <div className="font-semibold text-slate-900 flex items-center justify-between gap-1">
                      <span>{t.name}</span>
                      <span className={t.passed ? 'text-emerald-600' : 'text-rose-600'}>
                        {t.passed ? 'PASS' : 'FAIL'}
                      </span>
                    </div>
                    <div className="text-slate-500 text-[10px] font-mono mt-0.5">{t.message}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6 text-slate-400 text-xs">
                Write your solution (or click &quot;Load Working Sample&quot;) then click &quot;Run Practical Unit Tests&quot;.
              </div>
            )}
          </div>

          <div className="flex flex-col @5xl:flex-row gap-2">
            <button
              onClick={() => {
                if (currentTaskIndex > 0) setCurrentTaskIndex(currentTaskIndex - 1);
              }}
              disabled={currentTaskIndex === 0}
              className="flex-1 py-2 px-3 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 disabled:opacity-40 text-center"
            >
              Previous Task
            </button>
            <button
              onClick={() => {
                if (currentTaskIndex < ASSESSMENT_TASKS.length - 1) {
                  setCurrentTaskIndex(currentTaskIndex + 1);
                } else {
                  handleSubmitAssessment();
                }
              }}
              disabled={isSubmitting}
              className="flex-1 py-2 px-3 bg-[#0F1E36] text-white rounded-lg text-xs font-semibold hover:bg-blue-950 text-center disabled:opacity-60"
            >
              {currentTaskIndex < ASSESSMENT_TASKS.length - 1
                ? 'Next Task'
                : isSubmitting
                ? 'Grading...'
                : 'Finish & Submit Assessment'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
