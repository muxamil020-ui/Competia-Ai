import React, { useState, useEffect } from 'react';
import {
  Building2,
  Clock,
  ShieldAlert,
  LogOut,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { CompanyProfile } from '../../types';

interface CompanyAccessGateProps {
  status: 'Pending Review' | 'Suspended';
  userEmail?: string | null;
  companyProfile: CompanyProfile;
  onSaveCompanyDetails: (profile: CompanyProfile) => Promise<void>;
  onSignOut: () => void;
}

export const CompanyAccessGate: React.FC<CompanyAccessGateProps> = ({
  status,
  userEmail,
  companyProfile,
  onSaveCompanyDetails,
  onSignOut,
}) => {
  const [companyName, setCompanyName] = useState(companyProfile.companyName || '');
  const [industry, setIndustry] = useState(companyProfile.industry || '');
  const [location, setLocation] = useState(companyProfile.location || '');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setCompanyName(companyProfile.companyName || '');
    setIndustry(companyProfile.industry || '');
    setLocation(companyProfile.location || '');
  }, [companyProfile.companyName, companyProfile.industry, companyProfile.location]);

  const handleSubmitDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim()) return;
    setSaving(true);
    setSavedNotice(false);
    try {
      await onSaveCompanyDetails({
        ...companyProfile,
        companyName: companyName.trim(),
        industry: industry.trim() || 'Technology & Software',
        location: location.trim() || 'Pakistan',
        hrEmail: companyProfile.hrEmail || userEmail || '',
      });
      setSavedNotice(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-xl p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div
            className={`inline-flex w-14 h-14 rounded-2xl items-center justify-center border shadow-xs ${
              status === 'Suspended'
                ? 'bg-rose-50 border-rose-200 text-rose-600'
                : 'bg-amber-50 border-amber-200 text-amber-600'
            }`}
          >
            {status === 'Suspended' ? (
              <ShieldAlert className="w-7 h-7" />
            ) : (
              <Clock className="w-7 h-7" />
            )}
          </div>

          <div className="pt-1">
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                status === 'Suspended'
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}
            >
              Enterprise Access Status: {status}
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            {status === 'Suspended'
              ? 'Enterprise Access Suspended'
              : 'Company Login Access Pending Approval'}
          </h1>

          <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
            {status === 'Suspended'
              ? `Your Enterprise account (${userEmail || 'company account'}) has been suspended by a platform administrator.`
              : `Signed in as ${userEmail || 'Enterprise Account'}. Company portal access must be approved by a Competia AI Administrator before posting jobs or inspecting candidate records. Once approved, this screen unlocks automatically.`}
          </p>
        </div>

        {status === 'Pending Review' && (
          <form
            onSubmit={handleSubmitDetails}
            className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
              <Building2 className="w-4 h-4 text-indigo-600" />
              <span>Organization Verification Details for Admin Review</span>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Company / Organization Name
              </label>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g. Acme Software Pvt Ltd"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Industry Sector
                </label>
                <input
                  type="text"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  placeholder="e.g. FinTech / SaaS"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  City / Country
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Islamabad, Pakistan"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2 px-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{saving ? 'Saving Details...' : 'Submit Company Details for Approval'}</span>
            </button>

            {savedNotice && (
              <div className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1.5 pt-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Saved! An administrator can now review and grant your company access.</span>
              </div>
            )}
          </form>
        )}

        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-400">
            Real-time database access listener active
          </span>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-lg transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
};
