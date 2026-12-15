import React, { useState } from 'react';
import {
  CreditCard,
  ArrowRight,
  Check,
  Receipt,
  Loader2,
} from 'lucide-react';
import { ScreenId, CompanyProfile, BillingRecordItem } from '../types';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  companyProfile: CompanyProfile;
  billingRecords: BillingRecordItem[];
  onRecordBilling: (payload: {
    planTier: 'basic' | 'pro' | 'enterprise';
    paymentMethod: 'jazzcash' | 'easypaisa' | 'card';
    amountPkr: number;
    creditsAdded: number;
    referenceCode: string;
  }) => Promise<void>;
}

export const Screen28SubscriptionBilling: React.FC<ScreenProps> = ({
  onNavigate,
  companyProfile,
  billingRecords,
  onRecordBilling,
}) => {
  const [selectedPlan, setSelectedPlan] = useState<'basic' | 'pro' | 'enterprise'>(
    companyProfile.planTier || 'pro'
  );
  const [paymentMethod, setPaymentMethod] = useState<'jazzcash' | 'easypaisa' | 'card'>('jazzcash');
  const [referenceCode, setReferenceCode] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [topUpFeedback, setTopUpFeedback] = useState<string | null>(null);

  const planMeta = {
    basic: { label: 'Basic Tier', price: 7500, credits: 50 },
    pro: { label: 'Professional Tier', price: 18500, credits: 250 },
    enterprise: { label: 'Enterprise Tier', price: 45000, credits: 1000 },
  };

  const handleRecordTopUp = async () => {
    setIsRecording(true);
    try {
      const ref =
        referenceCode.trim() || `${paymentMethod.toUpperCase()}-${Date.now().toString().slice(-6)}`;
      await onRecordBilling({
        planTier: selectedPlan,
        paymentMethod,
        amountPkr: 3500,
        creditsAdded: 50,
        referenceCode: ref,
      });
      setReferenceCode('');
      setTopUpFeedback(`+50 credits recorded (${ref})`);
      setTimeout(() => setTopUpFeedback(null), 4000);
    } finally {
      setIsRecording(false);
    }
  };

  const handleActivatePlan = async (tier: 'basic' | 'pro' | 'enterprise') => {
    setSelectedPlan(tier);
    setIsRecording(true);
    try {
      const info = planMeta[tier];
      const ref =
        referenceCode.trim() || `${paymentMethod.toUpperCase()}-${Date.now().toString().slice(-6)}`;
      await onRecordBilling({
        planTier: tier,
        paymentMethod,
        amountPkr: info.price,
        creditsAdded: info.credits,
        referenceCode: ref,
      });
      setReferenceCode('');
      setTopUpFeedback(`${info.label} recorded (${ref})`);
      setTimeout(() => setTopUpFeedback(null), 4000);
    } finally {
      setIsRecording(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto py-4 @xl:py-8 px-2 @xl:px-6 space-y-6 @xl:space-y-8">
      {/* Header */}
      <div className="flex flex-col @xl:flex-row @xl:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
              Commercial B2B SaaS Billing
            </span>
            <span className="text-xs text-slate-500">· Pakistan Currency (PKR)</span>
          </div>
          <h2 className="text-xl @xl:text-3xl font-extrabold text-slate-900 tracking-tight">
            Subscription &amp; Assessment Credits
          </h2>
          <p className="text-xs @xl:text-sm text-slate-500 mt-1">
            Candidates use core features free; employers manage subscription tiers and practical assessment credit ledgers here.
          </p>
        </div>

        <button
          onClick={() => onNavigate(21)}
          className="px-4 py-2.5 bg-[#0F1E36] hover:bg-blue-950 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-2 self-start @xl:self-auto"
        >
          <span>Return to HR Dashboard</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Current Subscription Status Banner */}
      <div className="bg-[#0F1E36] rounded-2xl p-4 @xl:p-6 text-white flex flex-col @3xl:flex-row @3xl:items-center justify-between gap-5 shadow-md">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Active Employer Tier
          </span>
          <div className="flex flex-wrap items-center gap-2.5 mt-1">
            <h3 className="text-xl @xl:text-2xl font-black text-white">
              {planMeta[companyProfile.planTier || 'pro'].label}
            </h3>
            <span className="text-xs font-bold bg-emerald-500 text-slate-950 px-2.5 py-0.5 rounded-full">
              ACTIVE
            </span>
          </div>
          <p className="text-xs text-slate-300 mt-1">
            Subscribed by <strong>{companyProfile.companyName}</strong> ({companyProfile.hrEmail})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 @xl:gap-6">
          <div className="text-left @xl:text-right">
            <span className="text-xs text-slate-400 block">Assessment Credits Left</span>
            <span className="text-2xl font-black text-emerald-400 font-mono">
              {companyProfile.creditsRemaining}{' '}
              <span className="text-xs text-slate-400 font-sans">
                / {companyProfile.monthlyCreditsLimit} Limit
              </span>
            </span>
            {topUpFeedback && (
              <span className="block text-[11px] text-emerald-300 font-semibold mt-0.5">
                {topUpFeedback} ✓
              </span>
            )}
          </div>

          <button
            onClick={() => void handleRecordTopUp()}
            disabled={isRecording}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-colors shadow-xs flex items-center gap-1.5 disabled:opacity-60"
          >
            {isRecording && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>+ Top Up 50 Credits</span>
          </button>
        </div>
      </div>

      {/* 3 Pricing Tier Cards */}
      <div className="grid grid-cols-1 @3xl:grid-cols-3 gap-6 pt-3">
        {/* Basic Plan */}
        <div
          onClick={() => setSelectedPlan('basic')}
          className={`p-6 bg-white rounded-2xl border transition-all cursor-pointer flex flex-col justify-between min-w-0 ${
            selectedPlan === 'basic'
              ? 'border-indigo-600 ring-2 ring-indigo-600/20 shadow-md'
              : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              For Startups &amp; Small Teams
            </div>
            <h4 className="text-xl font-bold text-slate-900">Basic Tier</h4>
            <div className="my-4">
              <span className="text-2xl @4xl:text-3xl font-black text-slate-900 font-mono">
                PKR 7,500
              </span>
              <span className="text-xs text-slate-500 font-normal"> / month</span>
            </div>
            <p className="text-xs text-slate-600 mb-6">
              Ideal for boutique agencies needing essential candidate verification.
            </p>

            <ul className="space-y-2.5 text-xs text-slate-700">
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Up to 3 Active Job Vacancies</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>50 Candidate Practical Assessments</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Candidate Confidence Score Access</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            disabled={isRecording}
            onClick={(e) => {
              e.stopPropagation();
              void handleActivatePlan('basic');
            }}
            className="w-full mt-6 py-2 border border-slate-300 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            {companyProfile.planTier === 'basic' ? 'Active Plan (Renew +50)' : 'Switch to Basic'}
          </button>
        </div>

        {/* Professional Plan */}
        <div
          onClick={() => setSelectedPlan('pro')}
          className={`p-6 bg-white rounded-2xl border transition-all cursor-pointer relative flex flex-col justify-between min-w-0 ${
            selectedPlan === 'pro'
              ? 'border-indigo-600 ring-2 ring-indigo-600/30 shadow-xl'
              : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="absolute -top-3 right-6 bg-indigo-600 text-white text-[10px] font-extrabold uppercase px-3 py-0.5 rounded-full tracking-wider shadow-xs">
            Most Popular
          </div>

          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-indigo-600 mb-1">
              For Growing Software Houses
            </div>
            <h4 className="text-xl font-bold text-slate-900">Professional Tier</h4>
            <div className="my-4">
              <span className="text-2xl @4xl:text-3xl font-black text-slate-900 font-mono">
                PKR 18,500
              </span>
              <span className="text-xs text-slate-500 font-normal"> / month</span>
            </div>
            <p className="text-xs text-slate-600 mb-6">
              Full multi-candidate comparison, deep code artifact audits, and verification tools.
            </p>

            <ul className="space-y-2.5 text-xs text-slate-700">
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-indigo-600 shrink-0" />
                <span><strong>10 Active Job Vacancies</strong></span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-indigo-600 shrink-0" />
                <span><strong>250 Practical Assessments</strong> / mo</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>Full Code Artifact Inspection &amp; Unit Tests</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>QR &amp; Digital Passport Verification</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            disabled={isRecording}
            onClick={(e) => {
              e.stopPropagation();
              void handleActivatePlan('pro');
            }}
            className="w-full mt-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow-xs"
          >
            {companyProfile.planTier === 'pro' ? 'Current Plan (Renew +250)' : 'Activate Pro Plan'}
          </button>
        </div>

        {/* Enterprise Plan */}
        <div
          onClick={() => setSelectedPlan('enterprise')}
          className={`p-6 bg-white rounded-2xl border transition-all cursor-pointer flex flex-col justify-between min-w-0 ${
            selectedPlan === 'enterprise'
              ? 'border-indigo-600 ring-2 ring-indigo-600/20 shadow-md'
              : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              Universities, BPOs &amp; Large Tech
            </div>
            <h4 className="text-xl font-bold text-slate-900">Enterprise</h4>
            <div className="my-4">
              <span className="text-2xl @4xl:text-3xl font-black text-slate-900 font-mono">
                PKR 45,000
              </span>
              <span className="text-xs text-slate-500 font-normal"> / month</span>
            </div>
            <p className="text-xs text-slate-600 mb-6">
              Custom question bank authoring, university batch grading, and dedicated SLA.
            </p>

            <ul className="space-y-2.5 text-xs text-slate-700">
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Unlimited Job Vacancies</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>1,000+ Practical Assessments / mo</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Custom Company Rubrics &amp; Coding Sandbox</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            disabled={isRecording}
            onClick={(e) => {
              e.stopPropagation();
              void handleActivatePlan('enterprise');
            }}
            className="w-full mt-6 py-2 border border-slate-300 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            {companyProfile.planTier === 'enterprise' ? 'Active Plan (Renew +1000)' : 'Activate Enterprise'}
          </button>
        </div>
      </div>

      {/* Pakistan Domestic Payment Ledger Entry */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 @xl:p-6 shadow-2xs space-y-4">
        <div>
          <h4 className="text-sm font-bold text-slate-900 mb-1">
            Payment Method &amp; Transaction Reference
          </h4>
          <p className="text-xs text-slate-500">
            Select domestic rail and enter optional transfer reference. All billing entries record cleanly to your Firestore organization ledger (`Recorded (Manual/Simulated)`).
          </p>
        </div>

        <div className="grid grid-cols-1 @2xl:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => setPaymentMethod('jazzcash')}
            className={`p-3.5 rounded-xl border text-left flex items-center justify-between transition-all ${
              paymentMethod === 'jazzcash'
                ? 'border-rose-600 bg-rose-50/60 ring-2 ring-rose-500/20'
                : 'border-slate-200 hover:bg-slate-50'
            }`}
          >
            <div>
              <div className="font-bold text-xs text-slate-900">JazzCash Business</div>
              <div className="text-[11px] text-slate-500">Merchant Mobile Account</div>
            </div>
            <span className="text-xs font-bold text-rose-600">JazzCash</span>
          </button>

          <button
            type="button"
            onClick={() => setPaymentMethod('easypaisa')}
            className={`p-3.5 rounded-xl border text-left flex items-center justify-between transition-all ${
              paymentMethod === 'easypaisa'
                ? 'border-emerald-600 bg-emerald-50/60 ring-2 ring-emerald-500/20'
                : 'border-slate-200 hover:bg-slate-50'
            }`}
          >
            <div>
              <div className="font-bold text-xs text-slate-900">Easypaisa Wallet</div>
              <div className="text-[11px] text-slate-500">Instant Microfinance</div>
            </div>
            <span className="text-xs font-bold text-emerald-600">Easypaisa</span>
          </button>

          <button
            type="button"
            onClick={() => setPaymentMethod('card')}
            className={`p-3.5 rounded-xl border text-left flex items-center justify-between transition-all ${
              paymentMethod === 'card'
                ? 'border-blue-600 bg-blue-50/60 ring-2 ring-blue-500/20'
                : 'border-slate-200 hover:bg-slate-50'
            }`}
          >
            <div>
              <div className="font-bold text-xs text-slate-900">Debit / Credit Card</div>
              <div className="text-[11px] text-slate-500">Visa, Mastercard, PayPak</div>
            </div>
            <CreditCard className="w-4 h-4 text-blue-600" />
          </button>
        </div>

        <input
          type="text"
          value={referenceCode}
          onChange={(e) => setReferenceCode(e.target.value)}
          placeholder="Optional payment transaction reference (e.g. JC-2026-88120)"
          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono"
        />

        {billingRecords.length > 0 && (
          <div className="pt-3 border-t border-slate-100 space-y-2">
            <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5 text-indigo-600" />
              <span>Recent Billing Ledger ({billingRecords.length})</span>
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              {billingRecords.slice(0, 5).map((rec) => (
                <div key={rec.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono font-bold text-slate-800">{rec.referenceCode}</span>
                    <span className="text-slate-500 ml-2 capitalize">
                      {rec.planTier} · +{rec.creditsAdded} credits via {rec.paymentMethod}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-slate-900">
                      PKR {rec.amountPkr.toLocaleString()}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">
                      {rec.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Footer Navigation */}
      <div className="flex flex-col-reverse @xl:flex-row items-stretch @xl:items-center justify-between gap-3 pt-4 border-t border-slate-200">
        <button
          onClick={() => onNavigate(27)}
          className="text-xs text-slate-600 hover:text-slate-900 font-medium text-center @xl:text-left py-2 @xl:py-0"
        >
          ← Back to QR Verification
        </button>

        <button
          onClick={() => onNavigate(21)}
          className="w-full @xl:w-auto px-6 py-2.5 bg-[#0F1E36] hover:bg-blue-950 text-white font-semibold text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 group"
        >
          <span>Back to Employer Dashboard</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>
    </div>
  );
};
