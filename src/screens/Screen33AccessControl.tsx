import React, { useState } from 'react';
import {
  Search,
  ShieldCheck,
  Building2,
  CheckCircle2,
  Clock,
  Ban,
  Mail,
  Phone,
  UserCog,
  Loader2,
  ArrowLeft,
  UserPlus,
  Eye,
  EyeOff,
  Lock,
  X,
} from 'lucide-react';
import { ScreenId, PlatformUserRecord } from '../types';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  platformUsers: PlatformUserRecord[];
  currentAdminUid?: string;
  onUpdateUserRoleAndStatus: (
    uid: string,
    nextRole: 'candidate' | 'employer' | 'admin',
    nextStatus: 'Active' | 'Suspended' | 'Pending Review'
  ) => Promise<void>;
  onProvisionUserAccount: (payload: {
    fullName: string;
    email: string;
    phone?: string;
    password: string;
    role: 'candidate' | 'employer' | 'admin';
    status?: 'Active' | 'Pending Review';
  }) => Promise<{ uid: string; email: string }>;
}

export const Screen33AccessControl: React.FC<ScreenProps> = ({
  onNavigate,
  platformUsers,
  currentAdminUid,
  onUpdateUserRoleAndStatus,
  onProvisionUserAccount,
}) => {
  const [activeTab, setActiveTab] = useState<
    'all' | 'pending_company' | 'employer' | 'candidate' | 'admin'
  >('all');
  const [search, setSearch] = useState('');
  const [savingUid, setSavingUid] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newFullName, setNewFullName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [newRole, setNewRole] = useState<'admin' | 'employer' | 'candidate'>('admin');
  const [newStatus, setNewStatus] = useState<'Active' | 'Pending Review'>('Active');
  const [isProvisioning, setIsProvisioning] = useState(false);

  const pendingCompanyCount = platformUsers.filter(
    (u) => u.role === 'employer' && u.status === 'Pending Review'
  ).length;
  const employerCount = platformUsers.filter((u) => u.role === 'employer').length;
  const candidateCount = platformUsers.filter((u) => u.role === 'candidate').length;
  const adminCount = platformUsers.filter((u) => u.role === 'admin').length;

  const filtered = platformUsers.filter((u) => {
    const matchTab =
      activeTab === 'all'
        ? true
        : activeTab === 'pending_company'
        ? u.role === 'employer' && u.status === 'Pending Review'
        : u.role === activeTab;

    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      u.displayName.toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.companyName || '').toLowerCase().includes(q) ||
      u.uid.toLowerCase().includes(q);

    return matchTab && matchSearch;
  });

  const handleUpdate = async (
    user: PlatformUserRecord,
    nextRole: 'candidate' | 'employer' | 'admin',
    nextStatus: 'Active' | 'Suspended' | 'Pending Review',
    actionLabel: string
  ) => {
    if (user.uid === currentAdminUid && (nextRole !== 'admin' || nextStatus !== 'Active')) {
      setFeedback({
        type: 'err',
        msg: 'You cannot revoke or suspend your own active administrator session.',
      });
      return;
    }
    setFeedback(null);
    setSavingUid(user.uid);
    try {
      await onUpdateUserRoleAndStatus(user.uid, nextRole, nextStatus);
      setFeedback({
        type: 'ok',
        msg: `${actionLabel} saved for ${user.displayName} (${user.email || user.uid.slice(0, 8)}).`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        msg: err instanceof Error ? err.message : 'Unable to update user access in database.',
      });
    } finally {
      setSavingUid(null);
    }
  };

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col @xl:flex-row @xl:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
              Role &amp; Company Access Control
            </span>
            <span className="text-xs text-slate-500">· {platformUsers.length} Database Accounts</span>
          </div>
          <h2 className="text-xl @xl:text-3xl font-extrabold text-slate-900 tracking-tight">
            Access Control &amp; Role Management
          </h2>
          <p className="text-xs @xl:text-sm text-slate-500 mt-1">
            Inspect every registered account, reassign database roles, and grant or revoke Enterprise company login access.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start @xl:self-auto">
          {pendingCompanyCount > 0 && (
            <button
              type="button"
              onClick={() => setActiveTab('pending_company')}
              className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{pendingCompanyCount} Pending Company Approval</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="px-3.5 py-2 bg-[#0F1E36] hover:bg-blue-950 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5"
          >
            {showCreateForm ? <X className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
            <span>{showCreateForm ? 'Close Form' : 'Create Email/Password Account'}</span>
          </button>
        </div>
      </div>

      {showCreateForm && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (newPassword.length < 6) {
              setFeedback({
                type: 'err',
                msg: 'Password must be at least 6 characters long.',
              });
              return;
            }
            setFeedback(null);
            setIsProvisioning(true);
            try {
              const res = await onProvisionUserAccount({
                fullName: newFullName.trim(),
                email: newEmail.trim(),
                phone: newPhone.trim(),
                password: newPassword,
                role: newRole,
                status: newRole === 'employer' ? newStatus : 'Active',
              });
              setFeedback({
                type: 'ok',
                msg: `Created ${newRole} account for ${res.email}. They can now sign in with Email/Password + 2FA OTP.`,
              });
              setNewFullName('');
              setNewEmail('');
              setNewPhone('');
              setNewPassword('');
              setShowCreateForm(false);
            } catch (err) {
              setFeedback({
                type: 'err',
                msg:
                  err instanceof Error
                    ? err.message
                    : 'Unable to provision Email/Password account.',
              });
            } finally {
              setIsProvisioning(false);
            }
          }}
          className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 @xl:p-5 space-y-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Provision Email &amp; Password Credential
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Creates a real Firebase Authentication credential and database role record without signing out your session.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 @lg:grid-cols-2 @3xl:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={newFullName}
                onChange={(e) => setNewFullName(e.target.value)}
                placeholder="e.g. Platform Administrator"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="admin@competia.ai"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Password (min. 6 characters)
              </label>
              <div className="relative">
                <Lock className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Set strong password"
                  className="w-full pl-8 pr-9 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((v) => !v)}
                  className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-600"
                >
                  {showNewPassword ? (
                    <EyeOff className="w-3.5 h-3.5" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Phone Number (Optional)
              </label>
              <input
                type="tel"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="+92 300 0000000"
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Assigned Database Role
              </label>
              <select
                value={newRole}
                onChange={(e) =>
                  setNewRole(e.target.value as 'admin' | 'employer' | 'candidate')
                }
                className="w-full px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              >
                <option value="admin">Admin (Governance)</option>
                <option value="employer">Employer / Enterprise</option>
                <option value="candidate">Candidate</option>
              </select>
            </div>

            {newRole === 'employer' && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Company Login Status
                </label>
                <select
                  value={newStatus}
                  onChange={(e) =>
                    setNewStatus(e.target.value as 'Active' | 'Pending Review')
                  }
                  className="w-full px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Active">Active (Immediate Access)</option>
                  <option value="Pending Review">Pending Review</option>
                </select>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isProvisioning}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-60"
            >
              {isProvisioning ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <UserPlus className="w-3.5 h-3.5" />
              )}
              <span>{isProvisioning ? 'Creating Account...' : 'Create Account'}</span>
            </button>
          </div>
        </form>
      )}

      {/* KPI Summary */}
      <div className="grid grid-cols-2 @2xl:grid-cols-4 gap-3">
        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-xs text-slate-500 block mb-1">Pending Company Approvals</span>
          <div className="text-2xl font-black text-amber-600 font-mono">{pendingCompanyCount}</div>
          <span className="text-[11px] text-slate-500 mt-1 block">Awaiting admin login grant</span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-xs text-slate-500 block mb-1">Enterprise / Employers</span>
          <div className="text-2xl font-black text-indigo-700 font-mono">{employerCount}</div>
          <span className="text-[11px] text-slate-500 mt-1 block">Corporate hiring accounts</span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-xs text-slate-500 block mb-1">Candidates</span>
          <div className="text-2xl font-black text-blue-700 font-mono">{candidateCount}</div>
          <span className="text-[11px] text-slate-500 mt-1 block">Registered job seekers</span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-xs text-slate-500 block mb-1">Administrators</span>
          <div className="text-2xl font-black text-rose-700 font-mono">{adminCount}</div>
          <span className="text-[11px] text-slate-500 mt-1 block">Governance access</span>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <span>{feedback.msg}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[11px] underline opacity-80 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Filter Tabs + Search */}
      <div className="bg-white p-3.5 @xl:p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col @3xl:flex-row gap-3 items-stretch @3xl:items-center justify-between">
        <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg text-xs font-bold">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-3 py-1.5 rounded-md transition-all whitespace-nowrap ${
              activeTab === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All ({platformUsers.length})
          </button>
          <button
            onClick={() => setActiveTab('pending_company')}
            className={`px-3 py-1.5 rounded-md transition-all whitespace-nowrap ${
              activeTab === 'pending_company'
                ? 'bg-white text-amber-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Pending Company Access ({pendingCompanyCount})
          </button>
          <button
            onClick={() => setActiveTab('employer')}
            className={`px-3 py-1.5 rounded-md transition-all whitespace-nowrap ${
              activeTab === 'employer'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Enterprise ({employerCount})
          </button>
          <button
            onClick={() => setActiveTab('candidate')}
            className={`px-3 py-1.5 rounded-md transition-all whitespace-nowrap ${
              activeTab === 'candidate'
                ? 'bg-white text-blue-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Candidates ({candidateCount})
          </button>
          <button
            onClick={() => setActiveTab('admin')}
            className={`px-3 py-1.5 rounded-md transition-all whitespace-nowrap ${
              activeTab === 'admin' ? 'bg-white text-rose-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Admins ({adminCount})
          </button>
        </div>

        <div className="relative w-full @3xl:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, company, UID..."
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Users Table / Cards */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-500">
          No user accounts match this filter yet.
        </div>
      ) : (
        <>
          {/* Mobile View */}
          <div className="@4xl:hidden space-y-3">
            {filtered.map((user) => {
              const isBusy = savingUid === user.uid;
              const isSelf = user.uid === currentAdminUid;
              return (
                <div
                  key={user.uid}
                  className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-bold text-slate-900 text-sm truncate">{user.displayName}</h3>
                        {isSelf && (
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-900 text-white">
                            You
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 truncate">{user.email || 'Email not provided'}</p>
                      {user.companyName && (
                        <p className="text-[11px] font-semibold text-indigo-700 flex items-center gap-1 mt-0.5">
                          <Building2 className="w-3 h-3" /> {user.companyName}
                        </p>
                      )}
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                        user.status === 'Active'
                          ? 'bg-emerald-100 text-emerald-800'
                          : user.status === 'Pending Review'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {user.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs py-2 border-y border-slate-100">
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Database Role</label>
                      <select
                        disabled={isBusy || isSelf}
                        value={user.role}
                        onChange={(e) => {
                          const nextRole = e.target.value as 'candidate' | 'employer' | 'admin';
                          const nextStatus =
                            nextRole === 'employer' && user.role !== 'employer'
                              ? 'Pending Review'
                              : user.status;
                          void handleUpdate(user, nextRole, nextStatus, `Role set to ${nextRole}`);
                        }}
                        className="w-full px-2 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-slate-50 disabled:opacity-60"
                      >
                        <option value="candidate">Candidate</option>
                        <option value="employer">Employer / Enterprise</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Login Access Status</label>
                      <select
                        disabled={isBusy || isSelf}
                        value={user.status}
                        onChange={(e) => {
                          const nextStatus = e.target.value as 'Active' | 'Pending Review' | 'Suspended';
                          void handleUpdate(user, user.role, nextStatus, `Access status set to ${nextStatus}`);
                        }}
                        className="w-full px-2 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-slate-50 disabled:opacity-60"
                      >
                        <option value="Active">Active (Allowed)</option>
                        <option value="Pending Review">Pending Review</option>
                        <option value="Suspended">Suspended</option>
                      </select>
                    </div>
                  </div>

                  {user.role === 'employer' && user.status === 'Pending Review' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        void handleUpdate(user, 'employer', 'Active', 'Company login access granted')
                      }
                      className="w-full py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 min-h-[42px]"
                    >
                      {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                      <span>Grant Company Login Access</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Desktop View */}
          <div className="hidden @4xl:block bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px] font-semibold">
                  <tr>
                    <th className="py-3.5 px-4">User &amp; Contact Data</th>
                    <th className="py-3.5 px-4">Company / Organization</th>
                    <th className="py-3.5 px-4">Role (Editable)</th>
                    <th className="py-3.5 px-4">Access Status</th>
                    <th className="py-3.5 px-4">2FA &amp; Joined</th>
                    <th className="py-3.5 px-4 text-right">Company Access / Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filtered.map((user) => {
                    const isBusy = savingUid === user.uid;
                    const isSelf = user.uid === currentAdminUid;
                    return (
                      <tr key={user.uid} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-slate-900 text-sm">{user.displayName}</span>
                            {isSelf && (
                              <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-900 text-white">
                                You
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-600 flex items-center gap-1 mt-0.5">
                            <Mail className="w-3 h-3 text-slate-400" />
                            <span>{user.email || 'Private email synced on profile save'}</span>
                          </div>
                          {user.phone && (
                            <div className="text-[11px] text-slate-500 font-mono flex items-center gap-1 mt-0.5">
                              <Phone className="w-3 h-3 text-slate-400" />
                              <span>{user.phone}</span>
                            </div>
                          )}
                          <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                            UID: {user.uid.slice(0, 14)}...
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          {user.companyName ? (
                            <div>
                              <div className="font-bold text-indigo-800 flex items-center gap-1">
                                <Building2 className="w-3.5 h-3.5" />
                                <span>{user.companyName}</span>
                              </div>
                              {user.industry && (
                                <div className="text-[11px] text-slate-500">{user.industry}</div>
                              )}
                              {user.planTier && (
                                <span className="inline-block mt-1 text-[10px] font-bold uppercase px-1.5 py-0.2 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                                  {user.planTier} Plan
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400 text-[11px]">
                              {user.role === 'employer' ? 'Company profile not submitted yet' : 'Individual Account'}
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="inline-flex items-center gap-1.5">
                            <UserCog className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <select
                              disabled={isBusy || isSelf}
                              value={user.role}
                              onChange={(e) => {
                                const nextRole = e.target.value as 'candidate' | 'employer' | 'admin';
                                const nextStatus =
                                  nextRole === 'employer' && user.role !== 'employer'
                                    ? 'Pending Review'
                                    : user.status;
                                void handleUpdate(user, nextRole, nextStatus, `Role updated to ${nextRole}`);
                              }}
                              className="px-2.5 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
                            >
                              <option value="candidate">Candidate</option>
                              <option value="employer">Employer (Enterprise)</option>
                              <option value="admin">Admin</option>
                            </select>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                              user.status === 'Active'
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                : user.status === 'Pending Review'
                                ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                : 'bg-rose-100 text-rose-800 border border-rose-200'
                            }`}
                          >
                            {user.status === 'Active' && <CheckCircle2 className="w-3 h-3" />}
                            {user.status === 'Pending Review' && <Clock className="w-3 h-3" />}
                            {user.status === 'Suspended' && <Ban className="w-3 h-3" />}
                            {user.status}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <div
                            className={`font-semibold inline-flex items-center gap-1 ${
                              user.otpVerified ? 'text-emerald-600' : 'text-amber-600'
                            }`}
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>{user.otpVerified ? 'OTP Verified' : 'OTP Pending'}</span>
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            Joined {user.joinedLabel || 'Recently'}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {isBusy && <Loader2 className="w-4 h-4 animate-spin text-blue-600" />}

                            {user.role === 'employer' && user.status !== 'Active' && (
                              <button
                                type="button"
                                disabled={isBusy || isSelf}
                                onClick={() =>
                                  void handleUpdate(
                                    user,
                                    'employer',
                                    'Active',
                                    'Company login access granted'
                                  )
                                }
                                className="px-3 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg shadow-2xs transition-colors disabled:opacity-50"
                              >
                                Grant Company Access
                              </button>
                            )}

                            {user.status === 'Active' ? (
                              <button
                                type="button"
                                disabled={isBusy || isSelf}
                                onClick={() =>
                                  void handleUpdate(
                                    user,
                                    user.role,
                                    'Suspended',
                                    'Login access suspended'
                                  )
                                }
                                className="px-2.5 py-1.5 text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg transition-colors disabled:opacity-50"
                              >
                                Revoke Access
                              </button>
                            ) : (
                              user.role !== 'employer' && (
                                <button
                                  type="button"
                                  disabled={isBusy || isSelf}
                                  onClick={() =>
                                    void handleUpdate(
                                      user,
                                      user.role,
                                      'Active',
                                      'Account access activated'
                                    )
                                  }
                                  className="px-2.5 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors disabled:opacity-50"
                                >
                                  Activate
                                </button>
                              )
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Footer Navigation */}
      <div className="flex items-center justify-between pt-4 border-t border-slate-200">
        <button
          onClick={() => onNavigate(32)}
          className="text-xs text-slate-600 hover:text-slate-900 font-medium inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to AI Performance &amp; Bias Audit</span>
        </button>
      </div>
    </div>
  );
};
