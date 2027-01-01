import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Code2,
  FolderGit2,
  QrCode,
  Loader2,
  Info,
  ShieldAlert,
  Download,
} from 'lucide-react';
import {
  ScreenId,
  ApplicantCandidate,
  GeneratedAssessment,
  AssessmentSubmissionRecord,
  AssessmentEvaluationRecord,
  AssessmentViolationState,
} from '../types';
import { fetchAssessmentResult } from '../services/competiaService';
import { exportCandidateAnalyticsPdf, buildEmployerPdfData } from '../utils/pdfReport';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  candidate: ApplicantCandidate | null;
  onEmployerDecision?: (
    candidate: ApplicantCandidate,
    decision: 'Shortlisted' | 'Interview Scheduled' | 'Hired' | 'Rejected' | 'Under HR Review',
    interviewDetails?: string
  ) => Promise<void> | void;
}

export const Screen26CandidateEvidenceDetail: React.FC<ScreenProps> = ({
  onNavigate,
  candidate,
  onEmployerDecision,
}) => {
  const [activeTab, setActiveTab] = useState<'code' | 'cv_project' | 'session'>('code');
  const [interviewNote, setInterviewNote] = useState('');
  const [decisionFeedback, setDecisionFeedback] = useState<string | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportMessage, setExportMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [loadingEvidence, setLoadingEvidence] = useState(false);
  const [evidence, setEvidence] = useState<{
    assessment: GeneratedAssessment;
    submission: AssessmentSubmissionRecord | null;
    evaluation: AssessmentEvaluationRecord | null;
    violations?: AssessmentViolationState | null;
    signatureVerified: boolean;
  } | null>(null);

  useEffect(() => {
    setEvidence(null);
    if (!candidate?.assessmentId) return;
    let active = true;
    setLoadingEvidence(true);
    fetchAssessmentResult(candidate.assessmentId)
      .then((res) => {
        if (active) setEvidence(res);
      })
      .catch(() => {
        // Leave evidence null; screen falls back cleanly to application snapshot
      })
      .finally(() => {
        if (active) setLoadingEvidence(false);
      });
    return () => {
      active = false;
    };
  }, [candidate?.assessmentId]);

  if (!candidate) {
    return (
      <div className="max-w-3xl mx-auto py-8 px-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3 shadow-2xs">
          <div className="text-base font-bold text-slate-900">No applicant selected</div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Select an applicant from your company&apos;s verified applicants pool to inspect their submitted assessment artifacts and evidence.
          </p>
          <button
            onClick={() => onNavigate(24)}
            className="px-4 py-2 bg-[#0F1E36] hover:bg-blue-950 text-white text-xs font-bold rounded-lg"
          >
            Go to Applicants Pool
          </button>
        </div>
      </div>
    );
  }

  const displayArtifact =
    candidate.submittedCode?.trim() || 'No submission artifact recorded yet.';

  const triggerDecision = async (
    decision: 'Shortlisted' | 'Interview Scheduled' | 'Hired' | 'Rejected',
    details?: string
  ) => {
    if (!onEmployerDecision) return;
    await onEmployerDecision(candidate, decision, details);
    setDecisionFeedback(`Decision saved: ${decision}${details ? ` (${details})` : ''}`);
    setTimeout(() => setDecisionFeedback(null), 4000);
  };

  const handleExportPdf = () => {
    setExportingPdf(true);
    setExportMessage(null);
    try {
      const data = buildEmployerPdfData({
        candidate,
        assessment: evidence?.assessment ?? null,
        evaluation: evidence?.evaluation ?? null,
        violations: evidence?.violations ?? null,
        signatureVerified: evidence?.signatureVerified,
      });
      const fileName = exportCandidateAnalyticsPdf(data);
      setExportMessage({ type: 'ok', text: `Saved ${fileName}` });
      setTimeout(() => setExportMessage(null), 4000);
    } catch (err) {
      setExportMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to generate PDF report.',
      });
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-4 @xl:py-8 px-2 @xl:px-6 space-y-6">
      {/* Back button */}
      <button
        onClick={() => onNavigate(25)}
        className="text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1.5"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Candidate Comparison Matrix
      </button>

      {/* Candidate Profile Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 @xl:p-8 shadow-sm min-w-0">
        <div className="flex flex-col @xl:flex-row items-start @xl:items-center justify-between gap-4 pb-6 border-b border-slate-100">
          <div className="flex items-center gap-3.5 @xl:gap-4 min-w-0">
            <div className="w-14 h-14 @xl:w-16 @xl:h-16 rounded-2xl bg-[#0F1E36] text-white flex items-center justify-center font-bold text-lg @xl:text-xl shadow-md shrink-0">
              {candidate.avatar}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl @xl:text-2xl font-bold text-slate-900 tracking-tight">
                  {candidate.name}
                </h1>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                  {candidate.status}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {candidate.experience} · {candidate.location || 'Competia Applicant'}
              </p>
              <div className="text-[11px] font-mono text-slate-400 mt-0.5 break-all">
                {candidate.email} · {candidate.phone}
              </div>
            </div>
          </div>

          <div className="flex flex-col items-start @xl:items-end gap-2 shrink-0">
            <div className="text-left @xl:text-right">
              <div className="text-[11px] uppercase tracking-wider text-slate-400 font-bold">
                Confidence Score
              </div>
              <div className="text-3xl @xl:text-4xl font-black text-blue-600 font-mono">
                {candidate.confidenceScore}
                <span className="text-lg text-slate-400 font-sans">/100</span>
              </div>
              <span className="text-[10px] text-emerald-600 font-semibold">
                {candidate.verifiedSkillsCount} Verified Skills · {candidate.assessmentScore}% Practical
              </span>
            </div>
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={exportingPdf || loadingEvidence}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-bold rounded-lg shadow-xs transition-all flex items-center gap-1.5"
            >
              {exportingPdf ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>{exportingPdf ? 'Generating...' : 'Export PDF Report'}</span>
            </button>
            {exportMessage && (
              <span
                className={`text-[10px] font-semibold ${
                  exportMessage.type === 'ok' ? 'text-emerald-700' : 'text-rose-600'
                }`}
              >
                {exportMessage.text}
              </span>
            )}
          </div>
        </div>

        {/* Tab Controls */}
        <div className="flex overflow-x-auto gap-1 @xl:gap-2 border-b border-slate-200 pt-4 text-xs font-bold text-slate-600">
          <button
            onClick={() => setActiveTab('code')}
            className={`pb-2.5 px-3 border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'code'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            <Code2 className="w-4 h-4 shrink-0" />
            <span>Practical Assessment Artifact</span>
          </button>
          <button
            onClick={() => setActiveTab('cv_project')}
            className={`pb-2.5 px-3 border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'cv_project'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            <FolderGit2 className="w-4 h-4 shrink-0" />
            <span>Application Provenance</span>
          </button>
          <button
            onClick={() => setActiveTab('session')}
            className={`pb-2.5 px-3 border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'session'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Verification Integrity</span>
          </button>
        </div>

        {/* Tab Content 1: Real Assessment Artifact & Competency Scores */}
        {activeTab === 'code' && (
          <div className="pt-6 space-y-4">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs">
              <div className="flex flex-col @xl:flex-row @xl:items-center justify-between gap-2 mb-2">
                <div>
                  <span className="font-bold text-slate-900 text-sm">
                    {evidence?.assessment.title ||
                      `Practical Assessment (${candidate.keySkills.slice(0, 2).join(' · ')})`}
                  </span>
                  <div className="text-slate-500 text-[11px] mt-0.5">
                    {evidence?.evaluation?.evaluationSummary || candidate.assessmentEvidence}
                  </div>
                </div>
                <span className="font-mono font-bold text-emerald-700 bg-emerald-100 px-2 py-1 rounded text-xs self-start @xl:self-auto shrink-0">
                  Score: {evidence?.evaluation?.overallScore ?? candidate.assessmentScore}%
                  {evidence?.evaluation?.evaluationSource ? ` · ${evidence.evaluation.evaluationSource.toUpperCase()}` : ''}
                </span>
              </div>
              {evidence?.evaluation?.executionStatus === 'sandbox_not_configured' && (
                <div className="mt-2 p-2.5 bg-white border border-slate-200 rounded-lg text-[11px] text-slate-600 flex items-start gap-2">
                  <Info className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span>
                    No isolated code-execution sandbox is configured. Code responses were evaluated qualitatively by Gemini rubric analysis only.
                  </span>
                </div>
              )}
            </div>

            {loadingEvidence && (
              <div className="py-6 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                <span>Loading detailed rubric evidence...</span>
              </div>
            )}

            {/* Detailed Competency Scores from Stored Evaluation */}
            {evidence?.evaluation?.competencyScores && (
              <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-3 text-xs">
                {evidence.evaluation.competencyScores.map((c, idx) => (
                  <div key={idx} className="p-3.5 bg-white rounded-xl border border-slate-200 space-y-1">
                    <div className="flex items-center justify-between font-bold text-slate-900">
                      <span>{c.competency} ({c.weight}%)</span>
                      <span className="font-mono text-blue-600">{c.score}%</span>
                    </div>
                    <p className="text-[11px] text-slate-600">{c.reason}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Actual Submitted Responses */}
            {evidence?.submission?.responses && evidence.submission.responses.length > 0 ? (
              <div className="space-y-3">
                {evidence.submission.responses.map((resp, idx) => (
                  <div key={resp.taskId || idx} className="rounded-xl overflow-hidden border border-slate-800 bg-[#0B132B] text-slate-100 font-mono text-xs shadow-sm">
                    <div className="bg-slate-900 px-3.5 py-2 text-slate-300 text-[11px] flex flex-wrap justify-between gap-2 border-b border-slate-800">
                      <span>{resp.taskTitle} ({resp.targetSkill})</span>
                      <span className="text-blue-400 uppercase">{resp.taskType.replace('_', ' ')}</span>
                    </div>
                    <pre className="p-3 @xl:p-4 overflow-x-auto text-[11px] leading-relaxed whitespace-pre-wrap">
                      {resp.responseText || '[No response submitted]'}
                    </pre>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl overflow-hidden border border-slate-800 bg-[#0B132B] text-slate-100 font-mono text-xs shadow-md min-w-0 max-w-full">
                <div className="bg-slate-900 px-3.5 @xl:px-4 py-2 text-slate-400 text-[11px] flex flex-wrap justify-between items-center gap-2 border-b border-slate-800">
                  <span>submission_artifact ({candidate.name})</span>
                  <span className="text-emerald-400">Stored Application Snapshot</span>
                </div>
                <pre className="p-3 @xl:p-4 overflow-x-auto text-[11px] leading-relaxed whitespace-pre-wrap max-w-full">
                  {displayArtifact}
                </pre>
              </div>
            )}
          </div>
        )}

        {/* Tab Content 2: Application Provenance */}
        {activeTab === 'cv_project' && (
          <div className="pt-6 space-y-4 text-xs">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <h4 className="font-bold text-slate-900 text-sm mb-1">
                Application &amp; Provenance Summary
              </h4>
              <p className="text-slate-600 leading-relaxed mb-3">
                {candidate.cvProject}
              </p>
              <div className="space-y-1.5 text-slate-700">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Linked competencies: {candidate.keySkills.join(', ') || 'Pending extraction'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Application tracking ID: {candidate.applicationId || candidate.id}</span>
                </div>
                {candidate.assessmentId && (
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Assessment ID: {candidate.assessmentId}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Tab Content 3: Honest Verification Integrity Summary */}
        {activeTab === 'session' && (
          <div className="pt-6 space-y-4 text-xs">
            <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-2">
              <h4 className="font-bold text-emerald-950 text-sm flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Assessment Record Integrity
              </h4>
              <p className="text-emerald-900 leading-relaxed">
                {candidate.integritySignals}
              </p>
              <div className="text-[11px] text-emerald-900 font-mono space-y-1">
                <div>• Assessment record linked via authenticated Firebase ID token</div>
                <div>
                  • Server HMAC signature:{' '}
                  {evidence
                    ? evidence.signatureVerified
                      ? 'VERIFIED'
                      : 'NOT VERIFIED'
                    : 'Not loaded'}
                </div>
                <div>
                  • Evaluation engine:{' '}
                  {evidence?.evaluation?.evaluationSource || candidate.evaluationSource || 'Not evaluated yet'}
                </div>
                <div>
                  • Automated behavioral telemetry (typing cadence/gaze) is not collected in this version.
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Proctoring & Integrity Violations Card */}
        {evidence?.violations && evidence.violations.violationCount > 0 && (
          <div
            className={`mt-6 p-4 rounded-xl border space-y-3 ${
              evidence.violations.permanentlyLocked
                ? 'bg-rose-50 border-rose-300'
                : 'bg-amber-50 border-amber-300'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldAlert
                  className={`w-4 h-4 ${
                    evidence.violations.permanentlyLocked ? 'text-rose-600' : 'text-amber-600'
                  }`}
                />
                <span className="text-xs font-extrabold text-slate-900">
                  Full-Screen / Integrity Violations ({evidence.violations.violationCount}/3)
                </span>
              </div>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                  evidence.violations.permanentlyLocked
                    ? 'bg-rose-200 text-rose-900'
                    : evidence.violations.violationCount === 2
                    ? 'bg-amber-200 text-amber-900'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {evidence.violations.permanentlyLocked
                  ? 'Permanently Locked'
                  : evidence.violations.violationCount === 2
                  ? '5-Min Timeout Triggered'
                  : '2-Min Timeout Triggered'}
              </span>
            </div>
            <div className="space-y-1.5">
              {evidence.violations.events.map((ev, idx) => (
                <div
                  key={idx}
                  className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-white/80 rounded-lg px-3 py-2 border border-slate-200/70"
                >
                  <span className="font-semibold text-slate-800">
                    Strike {ev.strike}: {ev.reason}
                  </span>
                  <span className="font-mono text-slate-500">
                    {ev.timeoutLabel} · {new Date(ev.occurredAtIso).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Employer Hiring Actions Bar */}
        {onEmployerDecision && (
          <div className="mt-6 p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-slate-800">Human HR Decision Controls</div>
              {decisionFeedback && (
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200">
                  {decisionFeedback}
                </span>
              )}
            </div>
            <div className="flex flex-col @xl:flex-row gap-2">
              <input
                type="text"
                value={interviewNote}
                onChange={(e) => setInterviewNote(e.target.value)}
                placeholder="Optional interview date/time or meeting link (e.g. 28 Oct, 3:00 PM PKT)"
                className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void triggerDecision('Shortlisted')}
                  className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg"
                >
                  Shortlist
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void triggerDecision(
                      'Interview Scheduled',
                      interviewNote.trim() || 'Technical Interview Invite Sent'
                    )
                  }
                  className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg"
                >
                  Schedule Interview
                </button>
                <button
                  type="button"
                  onClick={() => void triggerDecision('Hired')}
                  className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg"
                >
                  Mark Hired
                </button>
                <button
                  type="button"
                  onClick={() => void triggerDecision('Rejected')}
                  className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold rounded-lg"
                >
                  Decline
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="pt-6 mt-6 border-t border-slate-100 flex flex-col-reverse @xl:flex-row items-stretch @xl:items-center justify-between gap-3">
          <button
            onClick={() => onNavigate(25)}
            className="text-xs text-slate-600 hover:text-slate-900 font-medium text-center @xl:text-left py-2 @xl:py-0"
          >
            ← Back to Comparison Table
          </button>

          <button
            onClick={() => onNavigate(27)}
            className="w-full @xl:w-auto px-5 py-2.5 bg-[#0F1E36] hover:bg-blue-950 text-white text-xs font-bold rounded-lg shadow-sm transition-all flex items-center justify-center gap-2"
          >
            <QrCode className="w-3.5 h-3.5 text-emerald-400" />
            <span>Verify Candidate via Link / QR</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
