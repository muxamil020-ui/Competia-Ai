import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  Plus,
  ArrowRight,
  Sparkles,
  Loader2,
} from 'lucide-react';
import { ScreenId, AssessmentRuleRecord } from '../types';
import { generateChallengeWithAi } from '../services/competiaService';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  assessmentRules: AssessmentRuleRecord[];
  onAddRule: (rule: AssessmentRuleRecord) => Promise<void> | void;
}

export const Screen31AssessmentRulesCategories: React.FC<ScreenProps> = ({
  onNavigate,
  assessmentRules,
  onAddRule,
}) => {
  const [selectedCategory, setSelectedCategory] = useState('Software Development');
  const [isGenerating, setIsGenerating] = useState(false);
  const [challengeNotice, setChallengeNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleNewChallenge = async () => {
    setIsGenerating(true);
    setErrorMsg(null);
    setChallengeNotice(null);
    try {
      const generated = await generateChallengeWithAi(selectedCategory);
      const newRule: AssessmentRuleRecord = {
        id: `rule-${Date.now()}`,
        category: selectedCategory,
        title: generated.title,
        summary: generated.summary,
        weightLabel: generated.weightLabel,
        status: 'Pending Audit',
      };
      await onAddRule(newRule);
      setChallengeNotice(
        `AI generated "${generated.title}" in ${selectedCategory} — queued for human audit.`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to generate challenge template.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const categories = [
    { name: 'Software Development', questionsCount: 148, activeRubrics: 24, difficulty: 'Junior to Principal' },
    { name: 'Data Science & Analytics', questionsCount: 86, activeRubrics: 16, difficulty: 'Associate to Lead' },
    { name: 'UI/UX Design Systems', questionsCount: 52, activeRubrics: 12, difficulty: 'Entry to Senior' },
    { name: 'BPO & Technical Support', questionsCount: 64, activeRubrics: 14, difficulty: 'Tier 1 to Tier 3' },
    { name: 'Digital Growth & Marketing', questionsCount: 42, activeRubrics: 8, difficulty: 'Associate to Specialist' },
    { name: 'Cybersecurity & AppSec', questionsCount: 58, activeRubrics: 18, difficulty: 'Analyst to Red Team' },
  ];

  const matchingRules = assessmentRules.filter(
    (r) =>
      r.category === selectedCategory ||
      selectedCategory === 'Software Development'
  );
  const displayRules = matchingRules.length > 0 ? matchingRules : assessmentRules;

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col @xl:flex-row @xl:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
              Assessment Engine Governance
            </span>
            <span className="text-xs text-slate-500">· Question Banks &amp; Scoring Rubrics</span>
          </div>
          <h2 className="text-xl @xl:text-3xl font-extrabold text-slate-900 tracking-tight">
            Assessment Rules &amp; Skill Categories
          </h2>
          <p className="text-xs @xl:text-sm text-slate-500 mt-1">
            Standardize practical challenge templates, rubrics, and algorithmic unit-test criteria.
          </p>
        </div>

        <button
          onClick={() => onNavigate(32)}
          className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-2 self-start @xl:self-auto"
        >
          <span>AI Performance Monitoring</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Mandatory Admin AI Safeguard Banner */}
      <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl flex items-start gap-3">
        <Sparkles className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
        <div className="text-xs text-blue-900">
          <strong className="block font-bold mb-0.5">Admin Quality Gate Protocol:</strong>
          AI-generated challenge variations require human administrator review and test suite execution before becoming active in candidate assessments.
        </div>
      </div>

      {/* 6 Categories Grid */}
      <div className="grid grid-cols-1 @2xl:grid-cols-2 @4xl:grid-cols-3 gap-4">
        {categories.map((cat) => {
          const addedInCat = assessmentRules.filter((r) => r.category === cat.name).length;
          return (
            <div
              key={cat.name}
              onClick={() => setSelectedCategory(cat.name)}
              className={`p-5 rounded-2xl border transition-all cursor-pointer bg-white ${
                selectedCategory === cat.name
                  ? 'border-blue-600 ring-2 ring-blue-600/20 shadow-md'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-start justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Category
                </span>
                <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                  {cat.questionsCount + addedInCat} Challenges
                </span>
              </div>

              <h3 className="text-base font-bold text-slate-900 mb-1">{cat.name}</h3>
              <p className="text-xs text-slate-500 mb-4">{cat.difficulty}</p>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs text-slate-600">
                <span>{cat.activeRubrics} Evaluated Rubrics</span>
                <span className="text-emerald-600 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Active
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Category Detail & Question Bank Preview */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 @xl:p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Active Question Bank: {selectedCategory}
            </h3>
            <p className="text-xs text-slate-500">
              Configured rubric weights, sandbox memory limits, and unit tests
            </p>
          </div>
          <button
            onClick={handleNewChallenge}
            disabled={isGenerating}
            className="px-3.5 py-2 bg-slate-900 text-white text-xs font-bold rounded-lg hover:bg-blue-950 flex items-center gap-1.5 shrink-0 disabled:opacity-60"
          >
            {isGenerating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Plus className="w-3.5 h-3.5" />
            )}
            <span>{isGenerating ? 'Generating Challenge...' : 'New Challenge (AI)'}</span>
          </button>
        </div>

        {challengeNotice && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-semibold text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{challengeNotice}</span>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Challenge Template Items */}
        <div className="space-y-3 text-xs">
          {displayRules.map((rule) => (
            <div
              key={rule.id}
              className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex flex-col @xl:flex-row @xl:items-center justify-between gap-3"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-slate-900 text-sm">{rule.title}</span>
                  <span
                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                      rule.status === 'Verified In Production'
                        ? 'bg-emerald-100 text-emerald-800'
                        : rule.status === 'Active'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {rule.status}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">{rule.summary}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <span className="font-mono text-slate-500 text-[11px]">{rule.weightLabel}</span>
                <button
                  onClick={() => onNavigate(13)}
                  className="px-2.5 py-1 text-xs font-bold text-blue-600 bg-white border border-slate-300 rounded hover:bg-slate-100"
                >
                  Inspect Test Suite
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Footer Navigation */}
      <div className="flex flex-col-reverse @xl:flex-row items-stretch @xl:items-center justify-between gap-3 pt-4 border-t border-slate-200">
        <button
          onClick={() => onNavigate(30)}
          className="text-xs text-slate-600 hover:text-slate-900 font-medium text-center @xl:text-left py-2 @xl:py-0"
        >
          ← Back to User Management
        </button>

        <button
          onClick={() => onNavigate(32)}
          className="w-full @xl:w-auto px-6 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-semibold text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 group"
        >
          <span>Proceed to AI Performance &amp; Auditing</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>
    </div>
  );
};

