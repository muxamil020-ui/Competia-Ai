import React, { useMemo, useState } from 'react';
import {
  Search,
  Building2,
  Receipt,
  Download,
  ArrowLeft,
  CreditCard,
  Wallet,
  TrendingUp,
  Layers,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  X,
} from 'lucide-react';
import {
  ScreenId,
  BillingRecordItem,
  CompanyProfile,
  PlatformUserRecord,
} from '../types';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  billingRecords: BillingRecordItem[];
  companies: CompanyProfile[];
  platformUsers: PlatformUserRecord[];
  onResetRevenue?: () => Promise<number>;
}

const PLAN_MONTHLY_PRICE_PKR: Record<'basic' | 'pro' | 'enterprise', number> = {
  basic: 7500,
  pro: 18500,
  enterprise: 45000,
};

const PLAN_LABELS: Record<'basic' | 'pro' | 'enterprise', string> = {
  basic: 'Basic',
  pro: 'Professional',
  enterprise: 'Enterprise',
};

const PAYMENT_METHOD_LABELS: Record<'jazzcash' | 'easypaisa' | 'card', string> = {
  jazzcash: 'JazzCash',
  easypaisa: 'Easypaisa',
  card: 'Card',
};

export const Screen34AdminRevenue: React.FC<ScreenProps> = ({
  onNavigate,
  billingRecords,
  companies,
  platformUsers,
  onResetRevenue,
}) => {
  const [tierFilter, setTierFilter] = useState<'all' | 'enterprise' | 'pro' | 'basic'>('all');
  const [search, setSearch] = useState('');
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState('');
  const [isResetting, setIsResetting] = useState(false);
  const [resetFeedback, setResetFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const userByUid = useMemo(() => {
    const map = new Map<string, PlatformUserRecord>();
    platformUsers.forEach((u) => map.set(u.uid, u));
    return map;
  }, [platformUsers]);

  // Aggregate billing revenue per company ownerId (or companyName fallback)
  const companyRevenueRows = useMemo(() => {
    const paidByKey = new Map<
      string,
      { totalPaidPkr: number; txCount: number; creditsBought: number; lastDate: string }
    >();

    billingRecords.forEach((rec) => {
      const key = rec.ownerId || rec.companyName.toLowerCase();
      const prev = paidByKey.get(key) || {
        totalPaidPkr: 0,
        txCount: 0,
        creditsBought: 0,
        lastDate: rec.createdAtLabel || 'Recent',
      };
      paidByKey.set(key, {
        totalPaidPkr: prev.totalPaidPkr + (rec.amountPkr || 0),
        txCount: prev.txCount + 1,
        creditsBought: prev.creditsBought + (rec.creditsAdded || 0),
        lastDate: prev.lastDate || rec.createdAtLabel || 'Recent',
      });
    });

    const seenKeys = new Set<string>();
    const rows = companies.map((comp) => {
      const key = comp.ownerId || comp.companyName.toLowerCase();
      seenKeys.add(key);
      const ledger = paidByKey.get(key);
      const user = comp.ownerId ? userByUid.get(comp.ownerId) : undefined;
      const tier = comp.planTier || 'pro';
      return {
        key,
        ownerId: comp.ownerId || '',
        companyName: comp.companyName,
        industry: comp.industry || 'Technology',
        location: comp.location || 'Pakistan',
        hrEmail: comp.hrEmail || user?.email || '—',
        planTier: tier,
        monthlyRatePkr: PLAN_MONTHLY_PRICE_PKR[tier],
        creditsRemaining: comp.creditsRemaining,
        monthlyCreditsLimit: comp.monthlyCreditsLimit,
        totalPaidPkr: ledger?.totalPaidPkr || 0,
        txCount: ledger?.txCount || 0,
        lastPaymentLabel: ledger?.lastDate || 'No payment yet',
        accountStatus: user?.status || 'Active',
      };
    });

    // Include companies from billingRecords that may not have a company doc yet
    billingRecords.forEach((rec) => {
      const key = rec.ownerId || rec.companyName.toLowerCase();
      if (seenKeys.has(key)) return;
      seenKeys.add(key);
      const ledger = paidByKey.get(key);
      const user = rec.ownerId ? userByUid.get(rec.ownerId) : undefined;
      const tier = rec.planTier || 'pro';
      rows.push({
        key,
        ownerId: rec.ownerId || '',
        companyName: rec.companyName,
        industry: user?.industry || 'Enterprise Account',
        location: 'Pakistan',
        hrEmail: user?.email || '—',
        planTier: tier,
        monthlyRatePkr: PLAN_MONTHLY_PRICE_PKR[tier],
        creditsRemaining: ledger?.creditsBought || 0,
        monthlyCreditsLimit: ledger?.creditsBought || 250,
        totalPaidPkr: ledger?.totalPaidPkr || 0,
        txCount: ledger?.txCount || 0,
        lastPaymentLabel: ledger?.lastDate || 'Recent',
        accountStatus: user?.status || 'Active',
      });
    });

    return rows.sort((a, b) => b.totalPaidPkr - a.totalPaidPkr || b.monthlyRatePkr - a.monthlyRatePkr);
  }, [companies, billingRecords, userByUid]);

  const totalRevenuePkr = useMemo(
    () => billingRecords.reduce((sum, r) => sum + (Number(r.amountPkr) || 0), 0),
    [billingRecords]
  );

  const totalCreditsIssued = useMemo(
    () => billingRecords.reduce((sum, r) => sum + (Number(r.creditsAdded) || 0), 0),
    [billingRecords]
  );

  const activeSubscribedCompanies = useMemo(
    () => companyRevenueRows.filter((c) => c.accountStatus === 'Active'),
    [companyRevenueRows]
  );

  const estimatedMrrPkr = useMemo(
    () => activeSubscribedCompanies.reduce((sum, c) => sum + c.monthlyRatePkr, 0),
    [activeSubscribedCompanies]
  );

  const tierTotals = useMemo(() => {
    const totals = { enterprise: 0, pro: 0, basic: 0 };
    billingRecords.forEach((r) => {
      if (r.planTier === 'enterprise') totals.enterprise += r.amountPkr;
      else if (r.planTier === 'basic') totals.basic += r.amountPkr;
      else totals.pro += r.amountPkr;
    });
    return totals;
  }, [billingRecords]);

  const methodTotals = useMemo(() => {
    const totals = { jazzcash: 0, easypaisa: 0, card: 0 };
    billingRecords.forEach((r) => {
      if (r.paymentMethod === 'jazzcash') totals.jazzcash += r.amountPkr;
      else if (r.paymentMethod === 'easypaisa') totals.easypaisa += r.amountPkr;
      else totals.card += r.amountPkr;
    });
    return totals;
  }, [billingRecords]);

  const filteredCompanies = useMemo(() => {
    const q = search.trim().toLowerCase();
    return companyRevenueRows.filter((row) => {
      const matchTier = tierFilter === 'all' || row.planTier === tierFilter;
      const matchSearch =
        !q ||
        row.companyName.toLowerCase().includes(q) ||
        row.hrEmail.toLowerCase().includes(q) ||
        row.industry.toLowerCase().includes(q);
      return matchTier && matchSearch;
    });
  }, [companyRevenueRows, tierFilter, search]);

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return billingRecords.filter((rec) => {
      const matchTier = tierFilter === 'all' || rec.planTier === tierFilter;
      const matchSearch =
        !q ||
        rec.companyName.toLowerCase().includes(q) ||
        rec.referenceCode.toLowerCase().includes(q) ||
        rec.paymentMethod.toLowerCase().includes(q);
      return matchTier && matchSearch;
    });
  }, [billingRecords, tierFilter, search]);

  const handleExportCsv = () => {
    const header = [
      'Reference Code',
      'Company Name',
      'Plan Tier',
      'Payment Method',
      'Credits Added',
      'Amount (PKR)',
      'Status',
      'Date',
    ].join(',');
    const lines = filteredTransactions.map((r) =>
      [
        `"${(r.referenceCode || '').replace(/"/g, '""')}"`,
        `"${(r.companyName || '').replace(/"/g, '""')}"`,
        r.planTier,
        r.paymentMethod,
        r.creditsAdded,
        r.amountPkr,
        `"${(r.status || '').replace(/"/g, '""')}"`,
        `"${(r.createdAtLabel || '').replace(/"/g, '""')}"`,
      ].join(',')
    );
    const csv = [header, ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'competia-revenue-ledger.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleConfirmResetRevenue = async () => {
    if (!onResetRevenue || resetConfirmText.trim().toUpperCase() !== 'RESET') return;
    setIsResetting(true);
    setResetFeedback(null);
    try {
      const deletedCount = await onResetRevenue();
      setShowResetModal(false);
      setResetConfirmText('');
      setResetFeedback({
        type: 'ok',
        text: `Revenue reset complete. Cleared ${deletedCount} billing ${
          deletedCount === 1 ? 'transaction' : 'transactions'
        } — total collected revenue is now PKR 0.`,
      });
      setTimeout(() => setResetFeedback(null), 6000);
    } catch (err) {
      setResetFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? `Failed to reset revenue: ${err.message}`
            : 'Failed to reset revenue. Verify admin permissions and try again.',
      });
    } finally {
      setIsResetting(false);
    }
  };

  const maxTierRevenue = Math.max(1, tierTotals.enterprise, tierTotals.pro, tierTotals.basic);

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col @xl:flex-row @xl:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="text-xs text-slate-500 mb-1">
            Commercial Ledger · Subscribed Companies · PKR
          </div>
          <h2 className="text-xl @xl:text-3xl font-extrabold text-slate-900 tracking-tight">
            Platform Revenue &amp; Subscriptions
          </h2>
          <p className="text-xs @xl:text-sm text-slate-500 mt-1">
            Monitor collected subscription revenue, active company plan tiers, and payment ledger entries in real time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start @xl:self-auto shrink-0">
          {onResetRevenue && (
            <button
              type="button"
              onClick={() => {
                setResetFeedback(null);
                setResetConfirmText('');
                setShowResetModal(true);
              }}
              disabled={billingRecords.length === 0 || isResetting}
              className="px-3.5 py-2 bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 hover:border-rose-300 text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 disabled:hover:bg-white whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Revenue</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredTransactions.length === 0}
            className="px-4 py-2 bg-[#0F1E36] hover:bg-blue-950 text-white text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-2 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Ledger CSV</span>
          </button>
        </div>
      </div>

      {resetFeedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-start justify-between gap-3 ${
            resetFeedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-start gap-2">
            {resetFeedback.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            )}
            <span className="font-medium leading-relaxed break-all">{resetFeedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setResetFeedback(null)}
            className="text-slate-400 hover:text-slate-700 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 @3xl:grid-cols-4 gap-4">
        <div className="p-4 bg-white rounded-xl border border-slate-200">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Total Collected Revenue</span>
            <Wallet className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 font-mono tabular-nums">
            PKR {totalRevenuePkr.toLocaleString()}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">
            Across {billingRecords.length} recorded transactions
          </span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Active Plan MRR</span>
            <TrendingUp className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 font-mono tabular-nums">
            PKR {estimatedMrrPkr.toLocaleString()}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">
            Monthly recurring rate ({activeSubscribedCompanies.length} active)
          </span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Subscribed Companies</span>
            <Building2 className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 font-mono tabular-nums">
            {companyRevenueRows.length}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">
            Registered employer organizations
          </span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Assessment Credits Sold</span>
            <Layers className="w-4 h-4 text-slate-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 font-mono tabular-nums">
            {totalCreditsIssued.toLocaleString()}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">
            Cumulative billed credits
          </span>
        </div>
      </div>

      {/* Revenue Mix Breakdown */}
      <div className="grid grid-cols-1 @3xl:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 @xl:p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Revenue by Subscription Tier</h3>
          <div className="space-y-3 text-xs">
            {(['enterprise', 'pro', 'basic'] as const).map((tier) => {
              const amt = tierTotals[tier];
              const pct = totalRevenuePkr > 0 ? Math.round((amt / totalRevenuePkr) * 100) : 0;
              const barPct = totalRevenuePkr > 0 ? Math.round((amt / maxTierRevenue) * 100) : 0;
              return (
                <div key={tier} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-700">
                      {PLAN_LABELS[tier]} (PKR {PLAN_MONTHLY_PRICE_PKR[tier].toLocaleString()}/mo)
                    </span>
                    <span className="font-mono tabular-nums font-bold text-slate-900">
                      PKR {amt.toLocaleString()} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        tier === 'enterprise'
                          ? 'bg-indigo-600'
                          : tier === 'pro'
                          ? 'bg-blue-600'
                          : 'bg-slate-600'
                      }`}
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 @xl:p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Collections by Payment Rail</h3>
          <div className="divide-y divide-slate-100 text-xs">
            {(['jazzcash', 'easypaisa', 'card'] as const).map((method) => {
              const amt = methodTotals[method];
              const txCount = billingRecords.filter((r) => r.paymentMethod === method).length;
              return (
                <div key={method} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-semibold text-slate-800">
                      {PAYMENT_METHOD_LABELS[method]}
                    </span>
                    <span className="text-slate-400">· {txCount} tx</span>
                  </div>
                  <span className="font-mono tabular-nums font-bold text-slate-900">
                    PKR {amt.toLocaleString()}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-3.5 @xl:p-4 rounded-xl border border-slate-200 flex flex-col @3xl:flex-row gap-3 items-stretch @3xl:items-center justify-between">
        <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg text-xs font-semibold">
          {(
            [
              { id: 'all', label: `All Tiers (${companyRevenueRows.length})` },
              { id: 'enterprise', label: 'Enterprise' },
              { id: 'pro', label: 'Professional' },
              { id: 'basic', label: 'Basic' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTierFilter(tab.id)}
              className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 ${
                tierFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full @3xl:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company, email, or reference..."
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Subscribed Companies Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Subscribed Companies &amp; Revenue Breakdown
            </h3>
            <p className="text-xs text-slate-500">
              Each company&apos;s active subscription tier, monthly commitment, and cumulative billed amount.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {filteredCompanies.length} companies
          </span>
        </div>

        {filteredCompanies.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No subscribed companies match the current filter. Approved employers appear here as soon as they save their company profile or record a subscription payment.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                <tr>
                  <th className="py-3 px-4">Company Organization</th>
                  <th className="py-3 px-4">Active Plan</th>
                  <th className="py-3 px-4 text-right">Monthly Rate</th>
                  <th className="py-3 px-4 text-right">Total Paid</th>
                  <th className="py-3 px-4 text-right">Credits Left</th>
                  <th className="py-3 px-4">Access Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredCompanies.map((row) => (
                  <tr key={row.key} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{row.companyName}</div>
                      <div className="text-[11px] text-slate-500">
                        {row.industry} · {row.hrEmail}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      {PLAN_LABELS[row.planTier]}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      PKR {row.monthlyRatePkr.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="font-mono tabular-nums font-bold text-slate-900">
                        PKR {row.totalPaidPkr.toLocaleString()}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {row.txCount} {row.txCount === 1 ? 'payment' : 'payments'}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {row.creditsRemaining} / {row.monthlyCreditsLimit}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-xs font-semibold ${
                          row.accountStatus === 'Active'
                            ? 'text-emerald-700'
                            : row.accountStatus === 'Pending Review'
                            ? 'text-amber-700'
                            : 'text-rose-700'
                        }`}
                      >
                        {row.accountStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* All Billing Ledger Entries Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-slate-500" />
            <h3 className="text-sm font-bold text-slate-900">
              Company Billing Transactions Ledger
            </h3>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {filteredTransactions.length} entries
          </span>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No subscription billing transactions recorded yet. When an employer upgrades or tops up credits in Employer Billing, the exact PKR payment amount appears here immediately.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                <tr>
                  <th className="py-3 px-4">Reference &amp; Time</th>
                  <th className="py-3 px-4">Subscribed Company</th>
                  <th className="py-3 px-4">Tier</th>
                  <th className="py-3 px-4">Payment Method</th>
                  <th className="py-3 px-4 text-right">Credits Added</th>
                  <th className="py-3 px-4 text-right">Amount (PKR)</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredTransactions.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-mono font-bold text-slate-900">
                        {rec.referenceCode}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {rec.createdAtLabel || 'Recent'}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{rec.companyName}</td>
                    <td className="py-3 px-4">
                      {PLAN_LABELS[rec.planTier] || rec.planTier}
                    </td>
                    <td className="py-3 px-4">
                      {PAYMENT_METHOD_LABELS[rec.paymentMethod] || rec.paymentMethod}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      +{rec.creditsAdded}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-emerald-700">
                      PKR {rec.amountPkr.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{rec.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Footer Navigation */}
      <div className="flex items-center justify-between pt-4 border-t border-slate-200">
        <button
          type="button"
          onClick={() => onNavigate(29)}
          className="text-xs text-slate-600 hover:text-slate-900 font-medium inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Platform Health &amp; Overview</span>
        </button>
      </div>

      {/* Confirm Reset Revenue Modal */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Reset Platform Revenue
                  </h3>
                  <p className="text-xs text-slate-500">
                    This action permanently clears the billing ledger.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!isResetting) setShowResetModal(false);
                }}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-1.5">
              <div className="flex justify-between">
                <span>Revenue to clear:</span>
                <strong className="font-mono">PKR {totalRevenuePkr.toLocaleString()}</strong>
              </div>
              <div className="flex justify-between">
                <span>Billing transactions to delete:</span>
                <strong className="font-mono">{billingRecords.length}</strong>
              </div>
              <p className="text-[11px] text-rose-800/90 pt-1 border-t border-rose-200/70">
                Employer accounts, company profiles, and active subscription plan tiers will not be deleted. Collected revenue and ledger totals will reset to <strong>PKR 0</strong>.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Type <span className="font-mono text-rose-700">RESET</span> to confirm
              </label>
              <input
                type="text"
                value={resetConfirmText}
                onChange={(e) => setResetConfirmText(e.target.value)}
                placeholder="RESET"
                disabled={isResetting}
                autoFocus
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-rose-500"
              />
            </div>

            {resetFeedback?.type === 'err' && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-[11px] text-rose-800 break-all">
                {resetFeedback.text}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                disabled={isResetting}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmResetRevenue()}
                disabled={resetConfirmText.trim().toUpperCase() !== 'RESET' || isResetting}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                {isResetting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RotateCcw className="w-3.5 h-3.5" />
                )}
                <span>{isResetting ? 'Resetting...' : 'Confirm Reset Revenue'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
