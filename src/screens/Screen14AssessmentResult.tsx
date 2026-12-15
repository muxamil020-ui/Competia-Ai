import React from 'react';
import {
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Check,
  AlertCircle,
} from 'lucide-react';
import { ScreenId, AssessmentEvaluationResult } from '../types';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  latestEvaluation?: AssessmentEvaluationResult | null;
}

const DEFAULT_EVALUATION: AssessmentEvaluationResult = {
  taskId: 1,
  taskTitle: 'Customer Record Deduplication',
  skillTested: 'Python',
  submittedCode: '',
  overallScore: 82,
  passed: true,
  tests: [],
  dimensions: {
    problemSolving: 86,
    technicalSkill: 80,
    practicalApplication: 84,
    consistencyEdgeCases: 78,
  },
  strengths: [
    'CNIC & Pakistan phone normalization algorithm',
    'O(N) linear time complexity with zero duplicate hits',
    'Clean token & state encapsulation',
  ],
  improvements: [
    'Consider index hints on SQL month aggregation',
    'Add guardrails for null or malformed nested phone fields',
  ],
  evaluationSummary:
    'Your assessment evidence passed automated unit assertions and upgraded your demonstrated skill from Claimed to VERIFIED.',
  evaluatedAt: 'Today',
};

export const Screen14AssessmentResult: React.FC<ScreenProps> = ({
  onNavigate,
  latestEvaluation,
}) => {
  const evalData = latestEvaluation || DEFAULT_EVALUATION;
  const percentileLabel =
    evalData.overallScore >= 85
      ? `Top 10th Percentile in ${evalData.skillTested}`
      : evalData.overallScore >= 70
      ? `Top 20th Percentile in ${evalData.skillTested} & Engineering`
      : `Baseline Competency Recorded for ${evalData.skillTested}`;

  return (
    <div className="max-w-4xl mx-auto py-4 @xl:py-8 px-2 @xl:px-6 space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 @xl:p-8 text-center">
        <div
          className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${
            evalData.passed
              ? 'bg-emerald-100 text-emerald-600'
              : 'bg-amber-100 text-amber-600'
          }`}
        >
          <CheckCircle2 className="w-9 h-9" />
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border mb-2 ${
            evalData.passed
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-amber-50 text-amber-800 border-amber-200'
          }`}
        >
          {evalData.passed
            ? 'Assessment Completed & AI Rubric Evaluated ✓'
            : 'Assessment Evaluated · Review Recommended'}
        </span>

        <h2 className="text-xl @xl:text-3xl font-extrabold text-slate-900 tracking-tight">
          Practical Assessment Result
        </h2>
        <p className="text-xs @xl:text-sm text-slate-500 max-w-md mx-auto mt-1">
          Task: <strong className="text-slate-700">{evalData.taskTitle}</strong> ({evalData.skillTested}) — evaluated against automated assertions &amp; rubric models.
        </p>

        {/* Big Score Card */}
        <div className="my-6 @xl:my-8 max-w-sm mx-auto p-5 @xl:p-6 bg-slate-50 border border-slate-200 rounded-2xl">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
            Overall Assessment Score
          </div>
          <div className="text-5xl @xl:text-6xl font-black text-slate-900 font-mono tracking-tight">
            {evalData.overallScore}
            <span className="text-2xl font-sans text-slate-400">%</span>
          </div>
          <div className="text-xs text-emerald-700 font-semibold mt-2">
            {percentileLabel}
          </div>
        </div>

        {/* 4 Score Breakdown Bars */}
        <div className="grid grid-cols-1 @xl:grid-cols-2 gap-4 text-left max-w-2xl mx-auto mb-8">
          <div className="p-4 bg-white rounded-xl border border-slate-200">
            <div className="flex justify-between text-xs font-bold text-slate-800 mb-1">
              <span>Problem Solving</span>
              <span className="font-mono text-blue-600">{evalData.dimensions.problemSolving}%</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-all"
                style={{ width: `${evalData.dimensions.problemSolving}%` }}
              ></div>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Algorithmic structure, lookup efficiency, and scaling.</p>
          </div>

          <div className="p-4 bg-white rounded-xl border border-slate-200">
            <div className="flex justify-between text-xs font-bold text-slate-800 mb-1">
              <span>Technical Skill</span>
              <span className="font-mono text-blue-600">{evalData.dimensions.technicalSkill}%</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-all"
                style={{ width: `${evalData.dimensions.technicalSkill}%` }}
              ></div>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Language syntax, idioms, and clean data contracts.</p>
          </div>

          <div className="p-4 bg-white rounded-xl border border-slate-200">
            <div className="flex justify-between text-xs font-bold text-slate-800 mb-1">
              <span>Practical Application</span>
              <span className="font-mono text-blue-600">{evalData.dimensions.practicalApplication}%</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-all"
                style={{ width: `${evalData.dimensions.practicalApplication}%` }}
              ></div>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Production-ready correctness on real-world inputs.</p>
          </div>

          <div className="p-4 bg-white rounded-xl border border-slate-200">
            <div className="flex justify-between text-xs font-bold text-slate-800 mb-1">
              <span>Consistency &amp; Edge Cases</span>
              <span className="font-mono text-blue-600">{evalData.dimensions.consistencyEdgeCases}%</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-all"
                style={{ width: `${evalData.dimensions.consistencyEdgeCases}%` }}
              ></div>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Boundary conditions, null handling, and resilience.</p>
          </div>
        </div>

        {/* Strong Areas vs Improvement Areas */}
        <div className="grid grid-cols-1 @xl:grid-cols-2 gap-4 text-left max-w-2xl mx-auto mb-8 text-xs">
          <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl">
            <div className="font-bold text-emerald-950 mb-2 flex items-center gap-1.5">
              <Check className="w-4 h-4 text-emerald-700 stroke-[3]" />
              <span>Demonstrated Strengths</span>
            </div>
            <ul className="space-y-1.5 text-emerald-900 list-disc list-inside">
              {evalData.strengths.map((str, i) => (
                <li key={i}>{str}</li>
              ))}
            </ul>
          </div>

          <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-xl">
            <div className="font-bold text-amber-950 mb-2 flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-amber-700" />
              <span>Areas for Improvement</span>
            </div>
            <ul className="space-y-1.5 text-amber-900 list-disc list-inside">
              {evalData.improvements.map((imp, i) => (
                <li key={i}>{imp}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Evidence Verification Statement */}
        <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900 max-w-2xl mx-auto mb-8 flex items-start @xl:items-center gap-3">
          <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5 @xl:mt-0" />
          <div className="text-left">
            <strong>Evidence Pipeline Active: </strong>
            {evalData.evaluationSummary}{' '}
            <span className="font-semibold">
              ({evalData.skillTested} updated to {evalData.overallScore >= 70 ? 'VERIFIED' : 'TESTED'}).
            </span>
          </div>
        </div>

        {/* Primary CTA */}
        <div className="flex flex-col @xl:flex-row items-stretch @xl:items-center justify-center gap-3">
          <button
            onClick={() => onNavigate(15)}
            className="w-full @xl:w-auto px-6 py-3 bg-[#0F1E36] hover:bg-blue-950 text-white font-semibold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 group"
          >
            <span>View Skill Verification Summary</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </button>
          <button
            onClick={() => onNavigate(16)}
            className="w-full @xl:w-auto px-5 py-3 border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded-xl"
          >
            Inspect Candidate Confidence Score
          </button>
        </div>
      </div>
    </div>
  );
};

