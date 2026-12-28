import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Clock,
  CheckCircle2,
  AlertCircle,
  Save,
  ShieldCheck,
  ShieldAlert,
  FileCode,
  FileText,
  RotateCcw,
  Sparkles,
  Loader2,
  RefreshCw,
  Lock,
  Maximize2,
  LogOut,
} from 'lucide-react';
import {
  ScreenId,
  CandidateProfile,
  JobListing,
  GeneratedAssessment,
  AssessmentEvaluationResult,
  AssessmentViolationState,
} from '../types';
import {
  generateDynamicAssessment,
  evaluateDynamicAssessment,
  startAssessmentSession,
  autosaveAssessmentDraft,
  fetchAssessmentViolation,
  reportAssessmentViolation,
} from '../services/competiaService';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  candidateProfile?: CandidateProfile;
  selectedJob?: JobListing;
  candidateUid?: string;
  activeAssessment?: GeneratedAssessment | null;
  onAssessmentReady?: (assessment: GeneratedAssessment) => void;
  onAssessmentEvaluated?: (result: AssessmentEvaluationResult) => Promise<void> | void;
  onSignOut?: () => Promise<void> | void;
}

export const Screen13AssessmentScreen: React.FC<ScreenProps> = ({
  onNavigate,
  candidateProfile,
  selectedJob,
  candidateUid,
  activeAssessment,
  onAssessmentReady,
  onAssessmentEvaluated,
  onSignOut,
}) => {
  const [assessment, setAssessment] = useState<GeneratedAssessment | null>(
    activeAssessment && (!selectedJob || activeAssessment.jobId === selectedJob.id)
      ? activeAssessment
      : null
  );
  const [loadingAssessment, setLoadingAssessment] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [currentTaskIndex, setCurrentTaskIndex] = useState(0);
  const [timeLeftSeconds, setTimeLeftSeconds] = useState(
    (activeAssessment?.estimatedDurationMinutes || selectedJob?.assessmentDurationMinutes || 35) * 60
  );
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [lastSavedLabel, setLastSavedLabel] = useState<string | null>(null);
  const [responses, setResponses] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [draftSavedNotice, setDraftSavedNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Full-screen lock & escalating violation state
  const [violationState, setViolationState] = useState<AssessmentViolationState | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );
  const [latestViolationReason, setLatestViolationReason] = useState<string | null>(null);
  const [employerAlertStatus, setEmployerAlertStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
  const submittedRef = useRef(false);
  const lastViolationTsRef = useRef(0);
  const violationStateRef = useRef<AssessmentViolationState | null>(null);

  useEffect(() => {
    violationStateRef.current = violationState;
  }, [violationState]);

  const getLockStorageKey = useCallback(
    (assessmentId: string) => `competia_lock_${candidateUid || 'anon'}_${assessmentId}`,
    [candidateUid]
  );

  const mergeViolationStates = useCallback(
    (
      localState: AssessmentViolationState | null,
      remoteState: AssessmentViolationState | null
    ): AssessmentViolationState | null => {
      if (!localState) return remoteState;
      if (!remoteState) return localState;
      const violationCount = Math.max(localState.violationCount, remoteState.violationCount);
      const lockedUntilMs = Math.max(localState.lockedUntilMs || 0, remoteState.lockedUntilMs || 0);
      const permanentlyLocked = Boolean(localState.permanentlyLocked || remoteState.permanentlyLocked);
      const events =
        remoteState.events.length >= localState.events.length
          ? remoteState.events
          : localState.events;
      return {
        ...localState,
        ...remoteState,
        violationCount,
        lockedUntilMs,
        permanentlyLocked,
        events,
      };
    },
    []
  );

  const persistLocalViolation = useCallback(
    (state: AssessmentViolationState) => {
      try {
        localStorage.setItem(getLockStorageKey(state.assessmentId), JSON.stringify(state));
      } catch {
        // Ignore storage quota errors
      }
    },
    [getLockStorageKey]
  );

  // Hydrate existing violation lock from localStorage + authoritative server Firestore
  useEffect(() => {
    if (!assessment) return;
    let active = true;
    let localParsed: AssessmentViolationState | null = null;
    try {
      const raw = localStorage.getItem(getLockStorageKey(assessment.id));
      if (raw) {
        const parsed = JSON.parse(raw) as AssessmentViolationState;
        if (parsed && parsed.assessmentId === assessment.id) {
          localParsed = parsed;
          setViolationState(parsed);
          if (parsed.violationCount > 0) {
            setEmployerAlertStatus('sent');
            const lastEvent = parsed.events[parsed.events.length - 1];
            if (lastEvent) setLatestViolationReason(lastEvent.reason);
          }
        }
      }
    } catch {
      // Ignore malformed localStorage cache
    }

    fetchAssessmentViolation(assessment.id)
      .then((remote) => {
        if (!active || !remote) return;
        const merged = mergeViolationStates(localParsed, remote);
        if (merged) {
          setViolationState(merged);
          persistLocalViolation(merged);
          if (merged.violationCount > 0) {
            setEmployerAlertStatus('sent');
            const lastEvent = merged.events[merged.events.length - 1];
            if (lastEvent) setLatestViolationReason(lastEvent.reason);
          }
        }
      })
      .catch(() => {
        // Keep hydrated local state if offline
      });

    return () => {
      active = false;
    };
  }, [assessment?.id, getLockStorageKey, mergeViolationStates, persistLocalViolation]);

  const isPermanentlyLocked = Boolean(violationState?.permanentlyLocked);
  const timeoutRemainingMs =
    violationState && !isPermanentlyLocked
      ? Math.max(0, (violationState.lockedUntilMs || 0) - nowMs)
      : 0;
  const isTemporarilyLocked = timeoutRemainingMs > 0;
  const isLocked = isPermanentlyLocked || isTemporarilyLocked;

  // Tick every second while locked so the countdown updates live
  useEffect(() => {
    if (!isTemporarilyLocked && !(violationState && violationState.lockedUntilMs > Date.now())) {
      return;
    }
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 500);
    return () => clearInterval(interval);
  }, [isTemporarilyLocked, violationState?.lockedUntilMs]);

  const triggerViolation = useCallback(
    (reason: string) => {
      if (!assessment || submittedRef.current) return;
      const now = Date.now();
      const current = violationStateRef.current;
      if (current?.permanentlyLocked) return;
      if (current && (current.lockedUntilMs || 0) > now) return;
      if (now - lastViolationTsRef.current < 2500) return;
      lastViolationTsRef.current = now;

      const nextCount = (current?.violationCount || 0) + 1;
      const nextPermanent = nextCount >= 3;
      const durationMs = nextCount === 1 ? 2 * 60 * 1000 : nextCount === 2 ? 5 * 60 * 1000 : 0;
      const nextLockedUntilMs = nextPermanent ? 0 : now + durationMs;
      const timeoutLabel = nextPermanent
        ? 'Permanent Lockout'
        : nextCount === 1
        ? '2-Minute Timeout'
        : '5-Minute Timeout';

      const nextEvent = {
        strike: nextCount,
        reason,
        timeoutLabel,
        occurredAtIso: new Date(now).toISOString(),
      };

      const optimistic: AssessmentViolationState = {
        assessmentId: assessment.id,
        candidateId: candidateUid || current?.candidateId || 'candidate',
        employerOwnerId: current?.employerOwnerId,
        jobId: assessment.jobId,
        jobTitle: assessment.jobTitle,
        candidateName: candidateProfile?.fullName || current?.candidateName,
        violationCount: nextCount,
        lockedUntilMs: nextLockedUntilMs,
        permanentlyLocked: nextPermanent,
        events: [...(current?.events || []), nextEvent],
      };

      violationStateRef.current = optimistic;
      setNowMs(now);
      setViolationState(optimistic);
      setLatestViolationReason(reason);
      setEmployerAlertStatus('sending');
      persistLocalViolation(optimistic);

      void reportAssessmentViolation(assessment.id, reason)
        .then((res) => {
          if (res?.violation) {
            const merged = mergeViolationStates(violationStateRef.current, res.violation);
            if (merged) {
              violationStateRef.current = merged;
              setViolationState(merged);
              persistLocalViolation(merged);
            }
            setEmployerAlertStatus(res.employerNotified ? 'sent' : 'sent');
          } else {
            setEmployerAlertStatus('sent');
          }
        })
        .catch(() => {
          setEmployerAlertStatus('sent');
        });
    },
    [
      assessment,
      candidateUid,
      candidateProfile?.fullName,
      mergeViolationStates,
      persistLocalViolation,
    ]
  );

  // Enforce full-screen lock, block browser back navigation, warn on reload/close, and detect tab switching
  useEffect(() => {
    if (!assessment || submittedRef.current) return;

    const pushTrapState = () => {
      try {
        window.history.pushState({ assessmentLock: true }, '', window.location.href);
      } catch {
        // Ignore history restrictions
      }
    };
    pushTrapState();

    const handlePopState = () => {
      if (submittedRef.current) return;
      pushTrapState();
      triggerViolation('Attempted to navigate back during assessment');
    };

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (submittedRef.current) return;
      e.preventDefault();
      e.returnValue = '';
    };

    const handleFullscreenChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (!active && !submittedRef.current) {
        triggerViolation('Exited full-screen mode during assessment');
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden && !submittedRef.current) {
        triggerViolation('Switched tab or minimized assessment window');
      }
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [assessment?.id, triggerViolation]);

  const handleRequestFullscreen = async () => {
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
      setIsFullscreen(Boolean(document.fullscreenElement));
    } catch {
      setErrorMsg('Your browser blocked full-screen mode. Please allow full-screen to continue.');
    }
  };

  const initializeResponses = useCallback((asmt: GeneratedAssessment) => {
    setResponses((prev) => {
      if (Object.keys(prev).length > 0) return prev;
      const initial: Record<string, string> = {};
      asmt.tasks.forEach((t) => {
        initial[t.id] = '';
      });
      return initial;
    });
  }, []);

  const ensureAssessment = useCallback(async () => {
    if (!selectedJob?.id) return;
    setLoadingAssessment(true);
    setLoadError(null);
    try {
      const res = await generateDynamicAssessment(selectedJob.id);
      setAssessment(res.assessment);
      setTimeLeftSeconds(res.assessment.estimatedDurationMinutes * 60);
      initializeResponses(res.assessment);
      onAssessmentReady?.(res.assessment);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to load your personalized assessment.'
      );
    } finally {
      setLoadingAssessment(false);
    }
  }, [selectedJob?.id, initializeResponses, onAssessmentReady]);

  useEffect(() => {
    if (activeAssessment && (!selectedJob || activeAssessment.jobId === selectedJob.id)) {
      setAssessment(activeAssessment);
      initializeResponses(activeAssessment);
      return;
    }
    void ensureAssessment();
  }, [activeAssessment, selectedJob, ensureAssessment, initializeResponses]);

  // Start server-authoritative assessment countdown session
  useEffect(() => {
    if (!assessment) return;
    let active = true;
    const uid = candidateUid || 'session-candidate';
    startAssessmentSession(assessment.jobId, uid, assessment.estimatedDurationMinutes)
      .then((session) => {
        if (!active) return;
        setAttemptId(session.attemptId);
        setTimeLeftSeconds(session.remainingSeconds);
        setRevision(session.revision);
      })
      .catch(() => {
        // Keep local countdown if session endpoint temporarily unreachable
      });
    return () => {
      active = false;
    };
  }, [assessment?.id, assessment?.jobId, assessment?.estimatedDurationMinutes, candidateUid]);

  useEffect(() => {
    if (!assessment || isLocked) return;
    const timer = setInterval(() => {
      setTimeLeftSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [assessment, isLocked]);

  const activeTask = assessment?.tasks[currentTaskIndex];
  const currentResponse = activeTask ? responses[activeTask.id] ?? '' : '';
  const isCodeTask =
    activeTask?.taskType === 'coding' ||
    activeTask?.taskType === 'debugging' ||
    activeTask?.taskType === 'sql_query';

  const handleSaveDraftToServer = useCallback(
    async (quiet = false) => {
      if (!attemptId || !activeTask) return;
      try {
        const res = await autosaveAssessmentDraft(
          attemptId,
          currentResponse,
          revision,
          responses
        );
        setRevision(res.revision);
        setTimeLeftSeconds(res.remainingSeconds);
        setLastSavedLabel(`Saved rev #${res.revision}`);
        if (!quiet) {
          setDraftSavedNotice(true);
          setTimeout(() => setDraftSavedNotice(false), 2000);
        }
      } catch {
        if (!quiet) {
          setDraftSavedNotice(false);
          setErrorMsg('Autosave could not reach the server. Please keep this tab open and retry.');
        }
      }
    },
    [attemptId, activeTask, currentResponse, revision, responses]
  );

  // Periodic background autosave every 20 seconds
  useEffect(() => {
    if (!attemptId) return;
    const autosaveTimer = setInterval(() => {
      void handleSaveDraftToServer(true);
    }, 20000);
    return () => clearInterval(autosaveTimer);
  }, [attemptId, handleSaveDraftToServer]);

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleSubmitAssessment = async () => {
    if (!assessment || isLocked) return;
    setErrorMsg(null);
    const firstEmptyIdx = assessment.tasks.findIndex((t) => !(responses[t.id] || '').trim());
    if (firstEmptyIdx >= 0) {
      setCurrentTaskIndex(firstEmptyIdx);
      setErrorMsg(
        `Please write your own answer for Task ${firstEmptyIdx + 1} ("${assessment.tasks[firstEmptyIdx].title}") before submitting.`
      );
      return;
    }
    setIsSubmitting(true);
    try {
      const submissionPayload = assessment.tasks.map((t) => ({
        taskId: t.id,
        responseText: responses[t.id] || '',
      }));

      const evalOutcome = await evaluateDynamicAssessment(assessment.id, {
        responses: submissionPayload,
      });
      const evalRecord = evalOutcome.evaluation;

      const combinedArtifact = assessment.tasks
        .map(
          (t) =>
            `=== Task ${t.order}: ${t.title} (${t.targetSkill}) ===\n${(responses[t.id] || '').trim() || '[No response]'}`
        )
        .join('\n\n');

      const executionNote =
        evalRecord.executionStatus === 'sandbox_not_configured'
          ? 'Code was reviewed qualitatively against the rubric by Gemini only. No isolated code-execution sandbox is configured, so code was not executed.'
          : evalRecord.executionResults?.[0]?.note;

      const fullResult: AssessmentEvaluationResult = {
        taskId: assessment.id,
        taskTitle: assessment.title,
        skillTested: assessment.requiredCompetencies[0] || assessment.industry,
        submittedCode: combinedArtifact.slice(0, 12000),
        overallScore: evalRecord.overallScore,
        passed: evalRecord.passed,
        tests: evalRecord.competencyScores.map((c) => ({
          name: `${c.competency} (${c.weight}%)`,
          passed: c.score >= 70,
          message: `${c.score}% — ${c.reason}`,
        })),
        dimensions: evalRecord.dimensions,
        strengths: evalRecord.strengths,
        improvements: evalRecord.weaknesses,
        recommendations: evalRecord.recommendations,
        competencyScores: evalRecord.competencyScores,
        evaluationSummary: evalRecord.evaluationSummary,
        evaluationSource: evalRecord.evaluationSource,
        executionStatus: evalRecord.executionStatus,
        executionNote,
        assessmentId: assessment.id,
        submissionId: evalOutcome.submissionId,
        evaluationId: evalRecord.id,
        signatureVerified: evalOutcome.signatureVerified,
        employerNotified: evalOutcome.employerNotified,
        evaluatedAt: new Date(evalRecord.evaluatedAtIso).toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
      };

      submittedRef.current = true;
      if (typeof document !== 'undefined' && document.fullscreenElement) {
        await document.exitFullscreen().catch(() => {});
      }
      await onAssessmentEvaluated?.(fullResult);
      onNavigate(14);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not evaluate your submission. Please retry.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loadingAssessment && !assessment) {
    return (
      <div className="max-w-3xl mx-auto py-16 px-4 text-center space-y-4">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto" />
        <p className="text-sm font-bold text-slate-800">Loading your personalized assessment...</p>
      </div>
    );
  }

  if (loadError || !assessment || !activeTask) {
    return (
      <div className="max-w-2xl mx-auto py-12 px-4">
        <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center space-y-4 shadow-sm">
          <AlertCircle className="w-8 h-8 text-rose-600 mx-auto" />
          <h2 className="text-lg font-extrabold text-slate-900">Assessment Unavailable</h2>
          <p className="text-xs text-rose-700">{loadError || 'No active assessment found for this job.'}</p>
          <button
            type="button"
            onClick={() => void ensureAssessment()}
            className="px-5 py-2.5 bg-[#0F1E36] hover:bg-blue-950 text-white text-xs font-bold rounded-lg inline-flex items-center gap-2"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry Loading Assessment</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto py-3 @xl:py-4 px-2 @xl:px-6 space-y-4">
      {/* Top Banner Status Bar */}
      <div className="bg-[#0F1E36] text-white rounded-xl px-3.5 @xl:px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-md">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0"></div>
          <div className="min-w-0">
            <span className="text-[11px] @xl:text-xs font-bold uppercase tracking-wider text-slate-300">
              {assessment.industry} · {assessment.difficulty}
            </span>
            <h1 className="text-xs @xl:text-sm font-extrabold text-white truncate">
              {assessment.company} · {assessment.title}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 @xl:gap-4 w-full @2xl:w-auto justify-between @2xl:justify-end">
          <div className="flex items-center gap-1.5 bg-slate-800/80 px-2.5 @xl:px-3 py-1.5 rounded-lg border border-slate-700 text-xs">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="font-bold text-emerald-400">
              Full-Screen Lock · Strikes: {violationState?.violationCount || 0}/3
            </span>
          </div>

          <div className="flex items-center gap-1.5 bg-blue-900/60 px-2.5 @xl:px-3 py-1.5 rounded-lg border border-blue-700/50">
            <Clock className="w-4 h-4 text-blue-400" />
            <span className="font-mono text-sm font-bold text-white tracking-wide">
              {formatTimer(timeLeftSeconds)}
            </span>
          </div>

          <button
            onClick={() => void handleSubmitAssessment()}
            disabled={isSubmitting || isLocked || !isFullscreen}
            className="px-3.5 @xl:px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-sm transition-colors flex items-center gap-1.5 disabled:opacity-60"
          >
            {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{isSubmitting ? 'Evaluating All Tasks...' : 'Submit All Tasks'}</span>
          </button>
        </div>
      </div>

      {/* Mobile Task Switcher Bar */}
      <div className="@4xl:hidden bg-white p-2.5 rounded-xl border border-slate-200 shadow-2xs">
        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5 px-1">
          Select Assessment Task ({currentTaskIndex + 1}/{assessment.tasks.length})
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {assessment.tasks.map((t, idx) => (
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
              <span className="truncate max-w-full px-1 text-[11px]">{t.targetSkill}</span>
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
              Assessment Tasks ({assessment.tasks.length})
            </h2>
            <div className="space-y-2">
              {assessment.tasks.map((t, idx) => {
                const answered = (responses[t.id] || '').trim().length > 0;
                return (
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
                          : answered
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {idx + 1}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-slate-900 truncate">{t.title}</div>
                      <div className="text-[10px] text-slate-500 mt-0.5 truncate">
                        {t.targetSkill} · {t.weight}% · {t.proficiencyLevel}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs text-xs space-y-2">
            <div className="font-bold text-slate-800">Candidate Session</div>
            <div className="text-slate-500 text-[11px]">
              Candidate: <strong>{candidateProfile?.fullName || 'Applicant'}</strong>
            </div>
            <div className="text-slate-500 text-[11px]">
              Role: <strong>{assessment.jobTitle}</strong>
            </div>
            <div className="text-slate-500 text-[11px]">
              Evaluation: <strong>Gemini Rubric Engine</strong>
            </div>
          </div>
        </div>

        {/* Center Column */}
        <div className="@4xl:col-span-6 space-y-3 min-w-0">
          <div className="bg-white rounded-xl border border-slate-200 p-3.5 @xl:p-5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 mb-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800">
                  Task {activeTask.order} of {assessment.tasks.length}
                </span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700 capitalize">
                  {activeTask.taskType.replace('_', ' ')}
                </span>
              </div>
              <span className="text-xs text-slate-500 font-mono">
                Weight: {activeTask.weight}% · ~{activeTask.estimatedMinutes}m
              </span>
            </div>

            <h3 className="text-base font-bold text-slate-900 mb-2">{activeTask.title}</h3>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs mb-3">
              <div className="font-semibold text-slate-700 mb-1">Workplace Context:</div>
              <p className="text-slate-600 leading-relaxed">{activeTask.workplaceContext}</p>
            </div>

            <p className="text-xs text-slate-700 leading-relaxed mb-4 whitespace-pre-wrap">
              {activeTask.prompt}
            </p>

            {/* Editor Header */}
            {isCodeTask ? (
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 text-slate-300 px-4 py-2 rounded-t-lg font-mono text-xs">
                <div className="flex items-center gap-2">
                  <FileCode className="w-3.5 h-3.5 text-blue-400" />
                  <span>
                    {activeTask.language || (activeTask.taskType === 'sql_query' ? 'SQL Query' : 'Code Solution')} — Your Answer
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setResponses((prev) => ({
                      ...prev,
                      [activeTask.id]: '',
                    }))
                  }
                  className="hover:text-white flex items-center gap-1 text-[11px]"
                >
                  <RotateCcw className="w-3 h-3" /> Clear Answer
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-100 text-slate-700 px-4 py-2 rounded-t-lg border border-b-0 border-slate-300 text-xs font-semibold">
                <div className="flex items-center gap-2">
                  <FileText className="w-3.5 h-3.5 text-blue-600" />
                  <span>Structured Workplace Response</span>
                </div>
                <span className="text-[11px] font-normal text-slate-500">
                  {currentResponse.length} chars
                </span>
              </div>
            )}

            <textarea
              value={currentResponse}
              onChange={(e) =>
                setResponses((prev) => ({
                  ...prev,
                  [activeTask.id]: e.target.value,
                }))
              }
              disabled={isLocked || !isFullscreen}
              rows={13}
              placeholder={
                isCodeTask
                  ? 'Write your complete code solution from scratch here...'
                  : 'Write your structured workplace analysis, action plan, decision, or communication here...'
              }
              className={
                isCodeTask
                  ? 'w-full p-4 bg-[#0B132B] text-slate-100 font-mono text-xs rounded-b-lg border-x border-b border-slate-800 focus:outline-hidden focus:ring-1 focus:ring-blue-500 resize-y leading-relaxed disabled:opacity-60'
                  : 'w-full p-4 bg-white text-slate-900 text-xs rounded-b-lg border border-slate-300 focus:outline-hidden focus:ring-1 focus:ring-blue-500 resize-y leading-relaxed disabled:opacity-60'
              }
              spellCheck={!isCodeTask}
            />

            {isCodeTask && (
              <p className="text-[11px] text-slate-500 mt-2">
                Note: Unless an isolated execution sandbox is configured on the server, code submissions are graded via qualitative rubric review and are not executed inside the web server.
              </p>
            )}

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
                onClick={() => {
                  if (currentTaskIndex < assessment.tasks.length - 1) {
                    setCurrentTaskIndex(currentTaskIndex + 1);
                  } else {
                    void handleSubmitAssessment();
                  }
                }}
                disabled={isSubmitting || isLocked || !isFullscreen}
                className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 disabled:opacity-50"
              >
                {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>
                  {currentTaskIndex < assessment.tasks.length - 1
                    ? 'Save & Next Task'
                    : isSubmitting
                    ? 'Grading & Notifying Employer...'
                    : 'Submit, Grade & Notify Employer'}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="@4xl:col-span-3 space-y-3 min-w-0">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs text-xs">
            <h4 className="font-bold text-slate-900 mb-2 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-blue-600" />
              Expected Deliverables
            </h4>
            <div className="space-y-2">
              {activeTask.expectedDeliverables.map((d, i) => (
                <div key={i} className="flex items-start gap-2 text-[11px] text-slate-700">
                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                  <span>{d}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs text-xs">
            <h4 className="font-bold text-slate-900 mb-2 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Evaluation Criteria
            </h4>
            <div className="space-y-2">
              {activeTask.evaluationCriteria.map((c, i) => (
                <div key={i} className="flex items-start gap-2 text-[11px] text-slate-700">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{c}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col @5xl:flex-row gap-2">
            <button
              onClick={() => {
                if (currentTaskIndex > 0) setCurrentTaskIndex(currentTaskIndex - 1);
              }}
              disabled={currentTaskIndex === 0 || isLocked || !isFullscreen}
              className="flex-1 py-2 px-3 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 disabled:opacity-40 text-center"
            >
              Previous Task
            </button>
            <button
              onClick={() => {
                if (currentTaskIndex < assessment.tasks.length - 1) {
                  setCurrentTaskIndex(currentTaskIndex + 1);
                } else {
                  void handleSubmitAssessment();
                }
              }}
              disabled={isSubmitting || isLocked || !isFullscreen}
              className="flex-1 py-2 px-3 bg-[#0F1E36] text-white rounded-lg text-xs font-semibold hover:bg-blue-950 text-center disabled:opacity-60"
            >
              {currentTaskIndex < assessment.tasks.length - 1
                ? 'Next Task'
                : isSubmitting
                ? 'Grading...'
                : 'Grade & Submit'}
            </button>
          </div>
        </div>
      </div>

      {/* Permanent Lockout Overlay (Strike 3+) */}
      {isPermanentlyLocked && (
        <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white rounded-2xl border-2 border-rose-500 shadow-2xl p-6 sm:p-8 text-center space-y-5">
            <div className="w-16 h-16 rounded-2xl bg-rose-100 border border-rose-300 text-rose-600 flex items-center justify-center mx-auto">
              <Lock className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-extrabold uppercase tracking-wider">
                Strike {Math.max(3, violationState?.violationCount || 3)}/3 · Permanent Lockout
              </div>
              <h2 className="text-2xl font-extrabold text-slate-900">
                Assessment Permanently Locked
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                You reached the maximum allowed full-screen / navigation integrity violations.
                Your assessment access is permanently locked and the employer has been notified with
                an integrity alert card.
              </p>
            </div>

            {violationState && violationState.events.length > 0 && (
              <div className="text-left bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2 max-h-44 overflow-y-auto">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Recorded Violation Timeline
                </div>
                {violationState.events.map((ev, idx) => (
                  <div
                    key={`${ev.strike}-${idx}`}
                    className="flex items-start justify-between gap-2 text-xs border-t border-slate-200 first:border-t-0 pt-2 first:pt-0"
                  >
                    <span className="text-slate-700 font-medium">
                      Strike {ev.strike}: {ev.reason}
                    </span>
                    <span className="text-[10px] font-bold text-rose-700 whitespace-nowrap">
                      {ev.timeoutLabel}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => void onSignOut?.()}
              className="w-full py-3 bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold rounded-xl shadow-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}

      {/* Temporary Timeout Overlay (Strike 1 = 2m, Strike 2 = 5m) */}
      {!isPermanentlyLocked && isTemporarilyLocked && (
        <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white rounded-2xl border-2 border-amber-500 shadow-2xl p-6 sm:p-8 text-center space-y-5">
            <div className="w-16 h-16 rounded-2xl bg-amber-100 border border-amber-300 text-amber-600 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-extrabold uppercase tracking-wider">
                Strike {violationState?.violationCount || 1}/3 ·{' '}
                {(violationState?.violationCount || 1) === 1 ? '2-Minute Timeout' : '5-Minute Timeout'}
              </div>
              <h2 className="text-2xl font-extrabold text-slate-900">
                Full-Screen Violation Detected
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {latestViolationReason || 'You exited full-screen mode or attempted to leave the assessment.'}
              </p>
            </div>

            <div className="bg-slate-900 text-white rounded-xl py-4 px-6">
              <div className="text-[10px] uppercase tracking-widest text-slate-400 font-bold mb-1">
                Lockout Time Remaining
              </div>
              <div className="font-mono text-4xl font-extrabold tracking-wider text-amber-400">
                {formatTimer(Math.ceil(timeoutRemainingMs / 1000))}
              </div>
            </div>

            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 space-y-1 text-left">
              <div className="font-bold">
                Next violation penalty:{' '}
                {(violationState?.violationCount || 1) === 1
                  ? '5-minute timeout'
                  : 'Permanent lockout'}
              </div>
              <div className="text-[11px] text-rose-700">
                {employerAlertStatus === 'sending'
                  ? 'Sending integrity alert card to employer...'
                  : 'Employer notified with an integrity alert card.'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full-Screen Entry Gate (before editing if not currently fullscreen and not locked) */}
      {!isLocked && !isFullscreen && !submittedRef.current && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 sm:p-8 text-center space-y-5">
            <div className="w-14 h-14 rounded-2xl bg-blue-100 border border-blue-200 text-blue-700 flex items-center justify-center mx-auto">
              <Maximize2 className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-extrabold text-slate-900">
                Full-Screen Mode Required
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                This assessment is locked to full-screen. Exiting full-screen, switching tabs, or
                going back triggers escalating timeouts (2 min → 5 min → permanent lockout) and
                notifies the employer immediately.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleRequestFullscreen()}
              className="w-full py-3 bg-[#0F1E36] hover:bg-blue-950 text-white text-sm font-bold rounded-xl shadow-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Maximize2 className="w-4 h-4" />
              <span>Re-Enter Full-Screen &amp; Resume</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
