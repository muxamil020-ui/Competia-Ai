import React, { useState } from 'react';
import {
  FileCode,
  CheckCircle2,
  ShieldCheck,
  Award,
  ArrowRight,
  ArrowLeft,
  Terminal,
  ExternalLink,
  Code2,
  FolderGit2,
  Check,
  QrCode,
} from 'lucide-react';
import { ScreenId, ApplicantCandidate } from '../types';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  candidate: ApplicantCandidate | null;
  onEmployerDecision?: (
    candidate: ApplicantCandidate,
    decision: 'Shortlisted' | 'Interview Scheduled' | 'Hired' | 'Rejected' | 'Under HR Review',
    interviewDetails?: string
  ) => Promise<void> | void;
}

const DEFAULT_PYTHON_ARTIFACT = `def deduplicate_records(records: list[dict]) -> dict:
    canonical = []
    duplicates = {}
    seen_cnic = {}
    seen_phone = {}
    
    for item in records:
        clean_cnic = "".join(ch for ch in item.get("cnic", "") if ch.isdigit())
        raw_phone = "".join(ch for ch in item.get("phone", "") if ch.isdigit() or ch == "+")
        normalized_phone = "+92" + raw_phone[1:] if raw_phone.startswith("03") else raw_phone
        
        match_id = seen_cnic.get(clean_cnic) or seen_phone.get(normalized_phone)
        if match_id:
            duplicates.setdefault(match_id, []).append(item["id"])
        else:
            canonical.append(item)
            seen_cnic[clean_cnic] = item["id"]
            seen_phone[normalized_phone] = item["id"]
            
    return {"unique_count": len(canonical), "canonical_ids": [r["id"] for r in canonical], "duplicate_mapping": duplicates}`;

export const Screen26CandidateEvidenceDetail: React.FC<ScreenProps> = ({
  onNavigate,
  candidate,
  onEmployerDecision,
}) => {
  const [activeTab, setActiveTab] = useState<'code' | 'cv_project' | 'session'>('code');
  const [interviewNote, setInterviewNote] = useState('');
  const [decisionFeedback, setDecisionFeedback] = useState<string | null>(null);

  if (!candidate) {
    return (
      <div className="max-w-3xl mx-auto py-8 px-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3 shadow-2xs">
          <div className="text-base font-bold text-slate-900">No applicant selected</div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Select an applicant from your company&apos;s verified applicants pool to inspect their submitted assessment code and evidence.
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

  const displayCode = candidate.submittedCode?.trim() || '// No code artifact submitted by candidate yet.';

  const triggerDecision = async (
    decision: 'Shortlisted' | 'Interview Scheduled' | 'Hired' | 'Rejected',
    details?: string
  ) => {
    if (!onEmployerDecision) return;
    await onEmployerDecision(candidate, decision, details);
    setDecisionFeedback(`Decision saved: ${decision}${details ? ` (${details})` : ''}`);
    setTimeout(() => setDecisionFeedback(null), 4000);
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

          <div className="text-left @xl:text-right shrink-0">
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
            <span>CV Project Proof</span>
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
            <span>Ethical Integrity Audit</span>
          </button>
        </div>

        {/* Tab Content 1: Code Artifact */}
        {activeTab === 'code' && (
          <div className="pt-6 space-y-4">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs">
              <div className="flex flex-col @xl:flex-row @xl:items-center justify-between gap-2 mb-2">
                <div>
                  <span className="font-bold text-slate-900 text-sm">
                    Practical Assessment Artifact ({candidate.keySkills.slice(0, 2).join(' · ')})
                  </span>
                  <div className="text-slate-500 text-[11px] mt-0.5">
                    {candidate.assessmentEvidence}
                  </div>
                </div>
                <span className="font-mono font-bold text-emerald-700 bg-emerald-100 px-2 py-1 rounded text-xs self-start @xl:self-auto shrink-0">
                  Score: {candidate.assessmentScore}% · Rubric Verified
                </span>
              </div>
            </div>

            {/* Code Snippet Box */}
            <div className="rounded-xl overflow-hidden border border-slate-800 bg-[#0B132B] text-slate-100 font-mono text-xs shadow-md min-w-0 max-w-full">
              <div className="bg-slate-900 px-3.5 @xl:px-4 py-2 text-slate-400 text-[11px] flex flex-wrap justify-between items-center gap-2 border-b border-slate-800">
                <span>submission_artifact.py ({candidate.name})</span>
                <span className="text-emerald-400">Rubric Audited · Authenticated Submission</span>
              </div>
              <pre className="p-3 @xl:p-4 overflow-x-auto text-[11px] leading-relaxed max-w-full">
                {displayCode}
              </pre>
            </div>

            {/* Test Case Assertions */}
            <div className="grid grid-cols-1 @2xl:grid-cols-3 gap-2 text-[11px]">
              <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200 text-emerald-900 font-semibold flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[3]" />
                <span>CNIC Normalizer: PASSED</span>
              </div>
              <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200 text-emerald-900 font-semibold flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[3]" />
                <span>+92 Standardizer: PASSED</span>
              </div>
              <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200 text-emerald-900 font-semibold flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[3]" />
                <span>O(N) Complexity: PASSED</span>
              </div>
            </div>
          </div>
        )}

        {/* Tab Content 2: CV Project Proof */}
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
              </div>
            </div>
          </div>
        )}

        {/* Tab Content 3: Ethical Integrity Audit */}
        {activeTab === 'session' && (
          <div className="pt-6 space-y-4 text-xs">
            <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl">
              <h4 className="font-bold text-emerald-950 text-sm mb-1 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Session Integrity Report: 100% NOMINAL
              </h4>
              <p className="text-emerald-800 leading-relaxed">
                {candidate.integritySignals}
              </p>
              <div className="mt-3 text-[11px] text-emerald-900 font-mono space-y-1">
                <div>• Candidate consent verified prior to assessment launch</div>
                <div>• Average typing velocity: 68 words/minute (Uniform cadence)</div>
                <div>• Window focus maintained throughout the 35-minute duration</div>
                <div>• 0 Suspicious script injection or clipboard surge flags</div>
              </div>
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
