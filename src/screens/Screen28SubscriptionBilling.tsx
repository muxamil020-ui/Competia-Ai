import React, { useState } from 'react';
import {
  CreditCard,
  ArrowRight,
  Check,
  Receipt,
  Loader2,
  Smartphone,
  ShieldCheck,
  Download,
  Printer,
  X,
  AlertCircle,
  CheckCircle2,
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
  }) => Promise<BillingRecordItem>;
}

interface CheckoutOrder {
  kind: 'subscription' | 'topup';
  planTier: 'basic' | 'pro' | 'enterprise';
  title: string;
  subtitle: string;
  amountPkr: number;
  creditsAdded: number;
}

interface ReceiptViewState {
  record: BillingRecordItem;
  itemTitle: string;
  accountSummary: string;
}

const PLAN_META: Record<
  'basic' | 'pro' | 'enterprise',
  { label: string; audience: string; price: number; credits: number; jobsLimit: string }
> = {
  basic: {
    label: 'Basic Tier',
    audience: 'For Startups & Small Teams',
    price: 7500,
    credits: 50,
    jobsLimit: 'Up to 3 Active Vacancies',
  },
  pro: {
    label: 'Professional Tier',
    audience: 'For Growing Software Houses',
    price: 18500,
    credits: 250,
    jobsLimit: 'Up to 10 Active Vacancies',
  },
  enterprise: {
    label: 'Enterprise Tier',
    audience: 'Universities, BPOs & Large Tech',
    price: 45000,
    credits: 1000,
    jobsLimit: 'Unlimited Vacancies',
  },
};

function formatPaymentMethodLabel(method: 'jazzcash' | 'easypaisa' | 'card'): string {
  if (method === 'jazzcash') return 'JazzCash Business Wallet';
  if (method === 'easypaisa') return 'Easypaisa Wallet';
  return 'Debit / Credit Card (Visa / Mastercard / PayPak)';
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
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

  // Checkout Modal State
  const [pendingOrder, setPendingOrder] = useState<CheckoutOrder | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'jazzcash' | 'easypaisa' | 'card'>('jazzcash');
  const [mobileAccount, setMobileAccount] = useState(companyProfile.hrPhone || '');
  const [cardHolder, setCardHolder] = useState(companyProfile.hrContact || '');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [referenceCode, setReferenceCode] = useState('');
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);

  // Generated Official Receipt Modal State
  const [activeReceipt, setActiveReceipt] = useState<ReceiptViewState | null>(null);
  const [topUpFeedback, setTopUpFeedback] = useState<string | null>(null);

  const openPlanCheckout = (tier: 'basic' | 'pro' | 'enterprise') => {
    setSelectedPlan(tier);
    const meta = PLAN_META[tier];
    setCheckoutError(null);
    setReferenceCode('');
    setPendingOrder({
      kind: 'subscription',
      planTier: tier,
      title: `${meta.label} Subscription`,
      subtitle: `${meta.jobsLimit} · +${meta.credits} Practical Assessments`,
      amountPkr: meta.price,
      creditsAdded: meta.credits,
    });
  };

  const openTopUpCheckout = () => {
    const activeTier = companyProfile.planTier || selectedPlan || 'pro';
    setCheckoutError(null);
    setReferenceCode('');
    setPendingOrder({
      kind: 'topup',
      planTier: activeTier,
      title: 'Assessment Credits Top-Up (+50 Credits)',
      subtitle: `Added to ${PLAN_META[activeTier].label} organization balance`,
      amountPkr: 3500,
      creditsAdded: 50,
    });
  };

  const formatCardInput = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  };

  const formatExpiryInput = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 4);
    if (digits.length <= 2) return digits;
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  };

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingOrder) return;

    setCheckoutError(null);
    let accountSummary = '';

    if (paymentMethod === 'jazzcash' || paymentMethod === 'easypaisa') {
      const cleanDigits = mobileAccount.replace(/\D/g, '');
      if (cleanDigits.length < 10 || cleanDigits.length > 13) {
        setCheckoutError(
          `Enter a valid ${paymentMethod === 'jazzcash' ? 'JazzCash' : 'Easypaisa'} mobile account number (e.g. 0300-1234567).`
        );
        return;
      }
      const masked = `${cleanDigits.slice(0, 4)}••••${cleanDigits.slice(-2)}`;
      accountSummary = `${paymentMethod === 'jazzcash' ? 'JazzCash' : 'Easypaisa'} (${masked})`;
    } else {
      const cardDigits = cardNumber.replace(/\D/g, '');
      if (!cardHolder.trim()) {
        setCheckoutError('Enter the cardholder name.');
        return;
      }
      if (cardDigits.length < 13 || cardDigits.length > 16) {
        setCheckoutError('Enter a valid 13–16 digit Debit/Credit/PayPak card number.');
        return;
      }
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardExpiry.trim())) {
        setCheckoutError('Enter a valid card expiry date in MM/YY format.');
        return;
      }
      if (!/^\d{3,4}$/.test(cardCvc.trim())) {
        setCheckoutError('Enter a valid 3 or 4 digit security code (CVC).');
        return;
      }
      accountSummary = `${cardHolder.trim()} · •••• ${cardDigits.slice(-4)}`;
    }

    const prefix =
      paymentMethod === 'jazzcash' ? 'JC' : paymentMethod === 'easypaisa' ? 'EP' : 'CARD';
    const generatedRef = `${prefix}-${Date.now().toString().slice(-6)}`;
    const chosenRef = referenceCode.trim();
    const finalRef = chosenRef.length >= 4 ? chosenRef.slice(0, 80) : generatedRef;

    setIsRecording(true);
    try {
      const savedRecord = await onRecordBilling({
        planTier: pendingOrder.planTier,
        paymentMethod,
        amountPkr: pendingOrder.amountPkr,
        creditsAdded: pendingOrder.creditsAdded,
        referenceCode: finalRef,
      });

      const completedTitle = pendingOrder.title;
      setPendingOrder(null);
      setReferenceCode('');
      setCardNumber('');
      setCardCvc('');
      setTopUpFeedback(
        `${completedTitle} confirmed (${savedRecord.referenceCode})`
      );
      setTimeout(() => setTopUpFeedback(null), 5000);

      setActiveReceipt({
        record: savedRecord,
        itemTitle: completedTitle,
        accountSummary,
      });
    } catch (err) {
      setCheckoutError(
        err instanceof Error
          ? err.message
          : 'Unable to record subscription payment. Please check your connection and try again.'
      );
    } finally {
      setIsRecording(false);
    }
  };

  const openExistingReceipt = (rec: BillingRecordItem) => {
    const tierLabel = PLAN_META[rec.planTier]?.label || rec.planTier;
    const isTopUp = rec.amountPkr === 3500 && rec.creditsAdded === 50;
    setActiveReceipt({
      record: rec,
      itemTitle: isTopUp
        ? 'Assessment Credits Top-Up (+50 Credits)'
        : `${tierLabel} Subscription`,
      accountSummary: formatPaymentMethodLabel(rec.paymentMethod),
    });
  };

  const handleDownloadReceipt = (receipt: ReceiptViewState) => {
    const rec = receipt.record;
    const receiptNo = `RCP-${rec.referenceCode}`;
    const issuedDate = rec.createdAtLabel || new Date().toLocaleString('en-GB');
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Competia AI Receipt ${escapeHtml(receiptNo)}</title>
  <style>
    body { font-family: Arial, Helvetica, sans-serif; background: #f8fafc; color: #0f172a; margin: 0; padding: 32px; }
    .card { max-width: 680px; margin: 0 auto; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 12px; padding: 32px; }
    .top { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1px solid #e2e8f0; padding-bottom: 20px; margin-bottom: 24px; }
    .brand { font-size: 20px; font-weight: 800; letter-spacing: -0.02em; }
    .muted { color: #64748b; font-size: 12px; }
    .mono { font-family: 'Courier New', monospace; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
    th { text-align: left; color: #64748b; font-size: 11px; text-transform: uppercase; padding: 10px 0; border-bottom: 1px solid #e2e8f0; }
    td { padding: 12px 0; border-bottom: 1px solid #f1f5f9; }
    .right { text-align: right; }
    .total { font-size: 18px; font-weight: 800; color: #0f172a; padding-top: 16px; display: flex; justify-content: space-between; }
    .footer { margin-top: 28px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #64748b; }
  </style>
</head>
<body>
  <div class="card">
    <div class="top">
      <div>
        <div class="brand">COMPETIA AI</div>
        <div class="muted">Official Subscription &amp; Assessment Billing Receipt</div>
      </div>
      <div class="right">
        <div class="mono" style="font-weight:700;font-size:14px;">${escapeHtml(receiptNo)}</div>
        <div class="muted">Issued: ${escapeHtml(issuedDate)}</div>
      </div>
    </div>

    <div class="grid">
      <div>
        <div class="muted">BILLED ORGANIZATION</div>
        <div style="font-weight:700;margin-top:4px;">${escapeHtml(rec.companyName || companyProfile.companyName || 'Organization')}</div>
        <div class="muted">${escapeHtml(companyProfile.hrEmail || '')}</div>
        <div class="muted">${escapeHtml(companyProfile.location || '')}</div>
      </div>
      <div>
        <div class="muted">PAYMENT METHOD &amp; REFERENCE</div>
        <div style="font-weight:700;margin-top:4px;">${escapeHtml(formatPaymentMethodLabel(rec.paymentMethod))}</div>
        <div class="muted">${escapeHtml(receipt.accountSummary)}</div>
        <div class="mono muted">Ref: ${escapeHtml(rec.referenceCode)}</div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Description</th>
          <th>Credits</th>
          <th class="right">Amount (PKR)</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>
            <strong>${escapeHtml(receipt.itemTitle)}</strong><br />
            <span class="muted">Plan Tier: ${escapeHtml(PLAN_META[rec.planTier]?.label || rec.planTier)} · Status: ${escapeHtml(rec.status)}</span>
          </td>
          <td class="mono">+${rec.creditsAdded}</td>
          <td class="right mono">PKR ${rec.amountPkr.toLocaleString()}</td>
        </tr>
      </tbody>
    </table>

    <div class="total">
      <span>Total Paid</span>
      <span class="mono">PKR ${rec.amountPkr.toLocaleString()}</span>
    </div>

    <div class="footer">
      Generated by Competia AI Billing Ledger · Transaction ID: <span class="mono">${escapeHtml(rec.id)}</span>
    </div>
  </div>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `competia-receipt-${rec.referenceCode}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-6xl mx-auto py-4 @xl:py-8 px-2 @xl:px-6 space-y-6 @xl:space-y-8">
      {/* Header */}
      <div className="flex flex-col @xl:flex-row @xl:items-center justify-between gap-4 pb-4 border-b border-slate-200 print:hidden">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
            <span className="font-semibold text-indigo-700">Commercial B2B SaaS Billing</span>
            <span aria-hidden="true">·</span>
            <span>Pakistan Currency (PKR)</span>
          </div>
          <h2 className="text-xl @xl:text-3xl font-extrabold text-slate-900 tracking-tight">
            Subscription &amp; Assessment Credits
          </h2>
          <p className="text-xs @xl:text-sm text-slate-500 mt-1">
            Select a subscription plan or credit pack, choose your payment option, and generate an instant billing receipt.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate(21)}
          className="px-4 py-2.5 bg-[#0F1E36] hover:bg-blue-950 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-2 self-start @xl:self-auto whitespace-nowrap shrink-0"
        >
          <span>Return to HR Dashboard</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Current Subscription Status Banner */}
      <div className="bg-[#0F1E36] rounded-2xl p-4 @xl:p-6 text-white flex flex-col @3xl:flex-row @3xl:items-center justify-between gap-5 shadow-md print:hidden">
        <div>
          <span className="text-xs font-semibold text-slate-400">
            Active Employer Tier
          </span>
          <div className="flex flex-wrap items-baseline gap-2.5 mt-1">
            <h3 className="text-xl @xl:text-2xl font-black text-white">
              {PLAN_META[companyProfile.planTier || 'pro'].label}
            </h3>
            <span className="text-xs font-semibold text-emerald-400">
              · Active Subscription
            </span>
          </div>
          <p className="text-xs text-slate-300 mt-1">
            Subscribed by <strong>{companyProfile.companyName || 'Your Company'}</strong>
            {companyProfile.hrEmail ? ` (${companyProfile.hrEmail})` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 @xl:gap-6">
          <div className="text-left @xl:text-right">
            <span className="text-xs text-slate-400 block">Assessment Credits Left</span>
            <span className="text-2xl font-black text-emerald-400 font-mono tabular-nums">
              {companyProfile.creditsRemaining}{' '}
              <span className="text-xs text-slate-400 font-sans">
                / {companyProfile.monthlyCreditsLimit} Limit
              </span>
            </span>
            {topUpFeedback && (
              <span className="block text-[11px] text-emerald-300 font-semibold mt-0.5">
                {topUpFeedback}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={openTopUpCheckout}
            disabled={isRecording}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-colors shadow-xs flex items-center gap-1.5 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <span>+ Top Up 50 Credits</span>
          </button>
        </div>
      </div>

      {/* 3 Pricing Tier Cards */}
      <div className="grid grid-cols-1 @3xl:grid-cols-3 gap-6 pt-1 print:hidden">
        {(['basic', 'pro', 'enterprise'] as const).map((tier) => {
          const meta = PLAN_META[tier];
          const isCurrent = companyProfile.planTier === tier;
          const isSelected = selectedPlan === tier;
          const isPro = tier === 'pro';

          return (
            <div
              key={tier}
              onClick={() => setSelectedPlan(tier)}
              className={`p-6 bg-white rounded-2xl border transition-all cursor-pointer flex flex-col justify-between min-w-0 ${
                isSelected
                  ? 'border-indigo-600 ring-2 ring-indigo-600/20 shadow-md'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1">
                  <span className={isPro ? 'font-semibold text-indigo-600' : 'font-semibold'}>
                    {meta.audience}
                  </span>
                  {isPro && (
                    <span className="text-[11px] font-bold text-indigo-700">Popular</span>
                  )}
                </div>
                <h4 className="text-xl font-bold text-slate-900">{meta.label}</h4>
                <div className="my-4">
                  <span className="text-2xl @4xl:text-3xl font-black text-slate-900 font-mono tabular-nums">
                    PKR {meta.price.toLocaleString()}
                  </span>
                  <span className="text-xs text-slate-500 font-normal"> / month</span>
                </div>
                <p className="text-xs text-slate-600 mb-6">
                  {tier === 'basic'
                    ? 'Essential candidate verification and confidence scoring for small teams.'
                    : tier === 'pro'
                    ? 'Multi-candidate comparison, deep code artifact audits, and verification tools.'
                    : 'Custom question bank authoring, batch grading, and dedicated SLA.'}
                </p>

                <ul className="space-y-2.5 text-xs text-slate-700">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{meta.jobsLimit}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="font-mono tabular-nums">
                      {meta.credits.toLocaleString()} Practical Assessments / mo
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      {tier === 'basic'
                        ? 'Candidate Confidence Score Access'
                        : tier === 'pro'
                        ? 'Full Code Artifact & QR Passport Verification'
                        : 'Custom Company Rubrics & Coding Sandbox'}
                    </span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                disabled={isRecording}
                onClick={(e) => {
                  e.stopPropagation();
                  openPlanCheckout(tier);
                }}
                className={`w-full mt-6 py-2.5 px-4 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  isPro
                    ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
                    : 'border border-slate-300 text-slate-800 hover:bg-slate-50'
                }`}
              >
                {isCurrent
                  ? `Renew ${meta.label} (+${meta.credits})`
                  : `Subscribe to ${meta.label}`}
              </button>
            </div>
          );
        })}
      </div>

      {/* Billing & Receipt Ledger */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 @xl:p-6 space-y-4 print:hidden">
        <div className="flex flex-col @lg:flex-row @lg:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Receipt className="w-4 h-4 text-indigo-600" />
              <span>Subscription Payment &amp; Receipt Ledger</span>
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Every confirmed subscription or credit top-up generates an itemized receipt you can inspect or download anytime.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {billingRecords.length} {billingRecords.length === 1 ? 'Receipt' : 'Receipts'}
          </span>
        </div>

        {billingRecords.length === 0 ? (
          <div className="py-8 text-center space-y-3">
            <p className="text-xs text-slate-500">
              No subscription payments recorded yet. Choose a plan above to select a payment option and generate your first receipt.
            </p>
            <button
              type="button"
              onClick={() => openPlanCheckout(selectedPlan)}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition-colors"
            >
              Proceed to Payment Options
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                  <th className="py-2.5 pr-3">Reference</th>
                  <th className="py-2.5 px-3">Plan / Package</th>
                  <th className="py-2.5 px-3">Payment Method</th>
                  <th className="py-2.5 px-3 text-right">Credits</th>
                  <th className="py-2.5 px-3 text-right">Amount</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 pl-3 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {billingRecords.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-3 font-mono font-bold text-slate-900">
                      {rec.referenceCode}
                    </td>
                    <td className="py-3 px-3 capitalize text-slate-700 font-medium">
                      {PLAN_META[rec.planTier]?.label || rec.planTier}
                    </td>
                    <td className="py-3 px-3 capitalize text-slate-600">
                      {rec.paymentMethod}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-emerald-700 font-semibold">
                      +{rec.creditsAdded}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-slate-900">
                      PKR {rec.amountPkr.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums text-slate-500">
                      {rec.createdAtLabel || 'Recent'}
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => openExistingReceipt(rec)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-800 text-[11px] font-semibold whitespace-nowrap"
                      >
                        <Receipt className="w-3 h-3 text-indigo-600" />
                        <span>View Receipt</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Footer Navigation */}
      <div className="flex flex-col-reverse @xl:flex-row items-stretch @xl:items-center justify-between gap-3 pt-4 border-t border-slate-200 print:hidden">
        <button
          type="button"
          onClick={() => onNavigate(27)}
          className="text-xs text-slate-600 hover:text-slate-900 font-medium text-center @xl:text-left py-2 @xl:py-0"
        >
          ← Back to QR Verification
        </button>

        <button
          type="button"
          onClick={() => onNavigate(21)}
          className="w-full @xl:w-auto px-6 py-2.5 bg-[#0F1E36] hover:bg-blue-950 text-white font-semibold text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 group whitespace-nowrap"
        >
          <span>Back to Employer Dashboard</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>

      {/* Checkout & Payment Options Modal */}
      {pendingOrder && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 print:hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby="checkout-modal-title"
        >
          <div className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
              <div>
                <h3 id="checkout-modal-title" className="text-base font-bold text-slate-900">
                  Select Payment Option
                </h3>
                <p className="text-xs text-slate-500">
                  Complete payment details to activate subscription &amp; generate receipt.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPendingOrder(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70"
                aria-label="Close payment modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmPayment} className="p-5 space-y-4 overflow-y-auto">
              {/* Order Summary */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 truncate">
                    {pendingOrder.title}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {pendingOrder.subtitle}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-sm font-black font-mono tabular-nums text-slate-900">
                    PKR {pendingOrder.amountPkr.toLocaleString()}
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-emerald-700 font-semibold">
                    +{pendingOrder.creditsAdded} credits
                  </div>
                </div>
              </div>

              {checkoutError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{checkoutError}</span>
                </div>
              )}

              {/* Payment Method Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Choose Payment Method
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMethod('jazzcash');
                      setCheckoutError(null);
                    }}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      paymentMethod === 'jazzcash'
                        ? 'border-rose-600 bg-rose-50/70 ring-2 ring-rose-500/20'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-900">JazzCash</span>
                      <Smartphone className="w-3.5 h-3.5 text-rose-600" />
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">Mobile Wallet</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMethod('easypaisa');
                      setCheckoutError(null);
                    }}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      paymentMethod === 'easypaisa'
                        ? 'border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-500/20'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-900">Easypaisa</span>
                      <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">Mobile Wallet</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMethod('card');
                      setCheckoutError(null);
                    }}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      paymentMethod === 'card'
                        ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-900">Card</span>
                      <CreditCard className="w-3.5 h-3.5 text-blue-600" />
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">Visa / Mastercard</div>
                  </button>
                </div>
              </div>

              {/* Payment Method Details */}
              {paymentMethod === 'jazzcash' || paymentMethod === 'easypaisa' ? (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {paymentMethod === 'jazzcash' ? 'JazzCash' : 'Easypaisa'} Account Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={mobileAccount}
                      onChange={(e) => setMobileAccount(e.target.value)}
                      placeholder="0300-1234567"
                      className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Transaction / TID Reference (Optional)
                    </label>
                    <input
                      type="text"
                      value={referenceCode}
                      onChange={(e) => setReferenceCode(e.target.value)}
                      placeholder={
                        paymentMethod === 'jazzcash'
                          ? 'Auto-generated if left blank (e.g. JC-882410)'
                          : 'Auto-generated if left blank (e.g. EP-882410)'
                      }
                      className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Cardholder Name
                    </label>
                    <input
                      type="text"
                      required
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value)}
                      placeholder="Name on card"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Card Number
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      value={cardNumber}
                      onChange={(e) => setCardNumber(formatCardInput(e.target.value))}
                      placeholder="4242 4242 4242 4242"
                      className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Expiry (MM/YY)
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        required
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(formatExpiryInput(e.target.value))}
                        placeholder="08/28"
                        className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        CVC / CVV
                      </label>
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        required
                        value={cardCvc}
                        onChange={(e) => setCardCvc(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="123"
                        className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 text-[11px] text-slate-500 pt-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>
                  Generates an instant itemized payment receipt stored in your Firestore company ledger.
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setPendingOrder(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isRecording}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-xs flex items-center gap-1.5 disabled:opacity-60 whitespace-nowrap"
                >
                  {isRecording && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span className="font-mono tabular-nums">
                    {isRecording
                      ? 'Processing...'
                      : `Pay PKR ${pendingOrder.amountPkr.toLocaleString()} & Generate Receipt`}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Official Generated Receipt Modal */}
      {activeReceipt && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 print:static print:bg-white print:p-0"
          role="dialog"
          aria-modal="true"
          aria-labelledby="receipt-modal-title"
        >
          <div className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden print:shadow-none print:border-slate-300">
            <div className="px-5 py-4 bg-[#0F1E36] text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <div>
                  <h3 id="receipt-modal-title" className="text-sm font-bold text-white">
                    Payment Receipt Generated
                  </h3>
                  <p className="text-[11px] text-slate-300 font-mono">
                    RCP-{activeReceipt.record.referenceCode}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveReceipt(null)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 print:hidden"
                aria-label="Close receipt"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-slate-200">
                <div>
                  <span className="text-[11px] font-semibold text-slate-400 block">
                    Billed Organization
                  </span>
                  <div className="font-bold text-slate-900 text-sm mt-0.5">
                    {activeReceipt.record.companyName || companyProfile.companyName}
                  </div>
                  {companyProfile.hrEmail && (
                    <div className="text-slate-500">{companyProfile.hrEmail}</div>
                  )}
                  {companyProfile.location && (
                    <div className="text-slate-500">{companyProfile.location}</div>
                  )}
                </div>

                <div className="sm:text-right">
                  <span className="text-[11px] font-semibold text-slate-400 block">
                    Payment Details
                  </span>
                  <div className="font-bold text-slate-900 mt-0.5">
                    {formatPaymentMethodLabel(activeReceipt.record.paymentMethod)}
                  </div>
                  <div className="text-slate-600">{activeReceipt.accountSummary}</div>
                  <div className="text-slate-500 font-mono mt-0.5">
                    Ref: {activeReceipt.record.referenceCode}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  <span>Itemized Summary</span>
                  <span>Amount</span>
                </div>
                <div className="py-3 border-y border-slate-200 flex items-start justify-between gap-4">
                  <div>
                    <div className="font-bold text-slate-900 text-sm">
                      {activeReceipt.itemTitle}
                    </div>
                    <div className="text-slate-500 mt-0.5">
                      {PLAN_META[activeReceipt.record.planTier]?.label || activeReceipt.record.planTier}
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono tabular-nums text-emerald-700 font-semibold">
                        +{activeReceipt.record.creditsAdded} Assessment Credits
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1 font-mono">
                      Issued: {activeReceipt.record.createdAtLabel || 'Just now'} · ID: {activeReceipt.record.id}
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-nums font-bold text-slate-900 text-sm shrink-0">
                    PKR {activeReceipt.record.amountPkr.toLocaleString()}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-sm font-bold text-slate-900">Total Paid</span>
                  <span className="text-lg font-black font-mono tabular-nums text-emerald-700">
                    PKR {activeReceipt.record.amountPkr.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-slate-200 print:hidden">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownloadReceipt(activeReceipt)}
                    className="px-3.5 py-2 bg-[#0F1E36] hover:bg-blue-950 text-white font-bold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Receipt</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3.5 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveReceipt(null)}
                  className="px-4 py-2 text-slate-600 hover:text-slate-900 font-semibold rounded-lg"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
