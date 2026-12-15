import React, { useState, useEffect } from 'react';
import {
  Building,
  MapPin,
  Globe,
  Mail,
  Phone,
  User,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Camera,
  Briefcase,
} from 'lucide-react';
import { ScreenId, CompanyProfile } from '../types';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  onRoleChange: (role: 'candidate' | 'employer' | 'admin') => void;
  companyProfile: CompanyProfile;
  onSaveCompanyProfile: (profile: CompanyProfile) => Promise<void>;
}

export const Screen20CompanyProfileSetup: React.FC<ScreenProps> = ({
  onNavigate,
  onRoleChange,
  companyProfile,
  onSaveCompanyProfile,
}) => {
  const [companyName, setCompanyName] = useState(companyProfile.companyName);
  const [industry, setIndustry] = useState(companyProfile.industry);
  const [size, setSize] = useState(companyProfile.companySize);
  const [location, setLocation] = useState(companyProfile.location);
  const [website, setWebsite] = useState(companyProfile.website);
  const [description, setDescription] = useState(companyProfile.description);
  const [hrContact, setHrContact] = useState(companyProfile.hrContact);
  const [hrEmail, setHrEmail] = useState(companyProfile.hrEmail);
  const [hrPhone, setHrPhone] = useState(companyProfile.hrPhone);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setCompanyName(companyProfile.companyName || '');
    setIndustry(companyProfile.industry || '');
    setSize(companyProfile.companySize || '');
    setLocation(companyProfile.location || '');
    setWebsite(companyProfile.website || '');
    setDescription(companyProfile.description || '');
    setHrContact(companyProfile.hrContact || '');
    setHrEmail(companyProfile.hrEmail || '');
    setHrPhone(companyProfile.hrPhone || '');
  }, [companyProfile]);

  const companyInitials =
    (companyName || 'EN')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('') || 'EN';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await onSaveCompanyProfile({
        ...companyProfile,
        companyName,
        industry,
        companySize: size,
        location,
        website,
        description,
        hrContact,
        hrEmail,
        hrPhone,
      });
      onRoleChange('employer');
      onNavigate(21);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-4 @xl:py-8 px-2 @xl:px-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 @xl:p-8">
        <div className="border-b border-slate-100 pb-6 mb-6">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded border border-indigo-200">
              Employer Onboarding
            </span>
            <span className="text-xs text-slate-400">· Step 1: Corporate Profile</span>
          </div>
          <h2 className="text-xl @xl:text-2xl font-bold text-slate-900 tracking-tight">
            Company Profile Setup
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Establish your organization account to post vacancies and generate automated practical assessments.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Logo & Corporate Identity */}
          <div className="flex flex-col @xl:flex-row items-start @xl:items-center gap-5 @xl:gap-6 pb-6 border-b border-slate-100">
            <div className="relative shrink-0">
              <div className="w-16 h-16 @xl:w-20 @xl:h-20 rounded-2xl bg-indigo-900 text-white flex items-center justify-center font-bold text-lg @xl:text-xl shadow-md border-2 border-white ring-2 ring-indigo-100">
                {companyInitials}
              </div>
              <button
                type="button"
                className="absolute -bottom-1 -right-1 p-1.5 bg-indigo-600 text-white rounded-full border-2 border-white shadow-xs hover:bg-indigo-700"
                title="Upload Logo"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex-1 min-w-0">
              <h3 className="text-base font-bold text-slate-900">
                {companyName || 'New Enterprise Workspace'}
              </h3>
              <p className="text-xs text-slate-500">
                Corporate Employer Account · {location || 'Location pending setup'}
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-2 text-xs">
                <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  <CheckCircle2 className="w-3 h-3" /> Verified Organization
                </span>
                <span className="text-slate-400">·</span>
                <span className="text-slate-500 capitalize">
                  {companyProfile.planTier || 'pro'} Plan
                </span>
              </div>
            </div>
          </div>

          {/* Form Fields: General */}
          <div className="grid grid-cols-1 @xl:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Company Name</label>
              <div className="relative">
                <Building className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  required
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Industry Sector</label>
              <input
                type="text"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Company Size</label>
              <input
                type="text"
                value={size}
                onChange={(e) => setSize(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Official Website</label>
              <div className="relative">
                <Globe className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="url"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  required
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg font-mono text-xs"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Office Location in Pakistan</label>
            <div className="relative">
              <MapPin className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                required
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Company Overview &amp; Tech Focus</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 text-xs border border-slate-300 rounded-lg leading-relaxed"
            />
          </div>

          {/* HR Contact Person */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-3 flex items-center gap-1.5">
              <User className="w-4 h-4 text-indigo-600" />
              Primary HR &amp; Recruiter Representative
            </h4>
            <div className="grid grid-cols-1 @2xl:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Lead Contact Name</label>
                <input
                  type="text"
                  value={hrContact}
                  onChange={(e) => setHrContact(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Work Email</label>
                <input
                  type="email"
                  value={hrEmail}
                  onChange={(e) => setHrEmail(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={hrPhone}
                  onChange={(e) => setHrPhone(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white font-mono"
                />
              </div>
            </div>
          </div>

          {/* Submit CTA */}
          <div className="pt-4 border-t border-slate-100 flex flex-col-reverse @xl:flex-row items-stretch @xl:items-center justify-between gap-3">
            <span className="text-xs text-slate-400 text-center @xl:text-left">
              {companyName || 'Corporate'} Workspace Setup
            </span>
            <button
              type="submit"
              disabled={isSaving}
              className="w-full @xl:w-auto px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 group disabled:opacity-60"
            >
              <span>{isSaving ? 'Saving Profile...' : 'Save Company Profile'}</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
