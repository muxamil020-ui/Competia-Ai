import React, { useState } from 'react';
import {
  Search,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { ScreenId, PlatformUserRecord } from '../types';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  platformUsers: PlatformUserRecord[];
  onToggleUserStatus: (
    uid: string,
    nextStatus: 'Active' | 'Suspended' | 'Pending Review'
  ) => Promise<void>;
}

export const Screen30UserManagement: React.FC<ScreenProps> = ({
  onNavigate,
  platformUsers,
  onToggleUserStatus,
}) => {
  const [activeTab, setActiveTab] = useState<'all' | 'candidate' | 'employer' | 'admin'>('all');
  const [search, setSearch] = useState('');

  const handleToggle = (user: PlatformUserRecord) => {
    const nextStatus = user.status === 'Active' ? 'Suspended' : 'Active';
    void onToggleUserStatus(user.uid, nextStatus);
  };

  const candidatesCount = platformUsers.filter((u) => u.role === 'candidate').length;
  const employersCount = platformUsers.filter((u) => u.role === 'employer').length;
  const adminsCount = platformUsers.filter((u) => u.role === 'admin').length;

  const filtered = platformUsers.filter((u) => {
    const matchTab = activeTab === 'all' ? true : u.role === activeTab;
    const matchSearch =
      u.displayName.toLowerCase().includes(search.toLowerCase()) ||
      u.uid.toLowerCase().includes(search.toLowerCase());
    return matchTab && matchSearch;
  });

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col @xl:flex-row @xl:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200">
              User Directory Governance
            </span>
            <span className="text-xs text-slate-500">· {platformUsers.length} Firestore Accounts</span>
          </div>
          <h2 className="text-xl @xl:text-3xl font-extrabold text-slate-900 tracking-tight">
            User Management &amp; Role Access Control
          </h2>
          <p className="text-xs @xl:text-sm text-slate-500 mt-1">
            Monitor live registered Candidates and Employer organizations across Competia AI.
          </p>
        </div>

        <button
          onClick={() => onNavigate(33)}
          className="px-4 py-2 bg-[#0F1E36] hover:bg-blue-950 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-2 self-start @xl:self-auto"
        >
          <span>Manage Roles &amp; Company Access</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Tabs and Search Bar */}
      <div className="bg-white p-3.5 @xl:p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col @2xl:flex-row gap-3 @xl:gap-4 items-stretch @2xl:items-center justify-between">
        <div className="flex flex-wrap @xl:inline-flex p-1 bg-slate-100 rounded-lg text-xs font-bold w-full @2xl:w-auto gap-1">
          <button
            onClick={() => setActiveTab('all')}
            className={`flex-1 @xl:flex-initial px-3 py-1.5 rounded-md transition-all whitespace-nowrap ${
              activeTab === 'all'
                ? 'bg-white text-blue-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Accounts ({platformUsers.length})
          </button>
          <button
            onClick={() => setActiveTab('candidate')}
            className={`flex-1 @xl:flex-initial px-3 py-1.5 rounded-md transition-all whitespace-nowrap ${
              activeTab === 'candidate'
                ? 'bg-white text-blue-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Candidates ({candidatesCount})
          </button>
          <button
            onClick={() => setActiveTab('employer')}
            className={`flex-1 @xl:flex-initial px-3 py-1.5 rounded-md transition-all whitespace-nowrap ${
              activeTab === 'employer'
                ? 'bg-white text-blue-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Employers ({employersCount})
          </button>
          <button
            onClick={() => setActiveTab('admin')}
            className={`flex-1 @xl:flex-initial px-3 py-1.5 rounded-md transition-all whitespace-nowrap ${
              activeTab === 'admin'
                ? 'bg-white text-rose-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Admins ({adminsCount})
          </button>
        </div>

        <div className="relative w-full @2xl:w-72">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or UID..."
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
          No registered user accounts match your filter yet.
        </div>
      ) : (
        <>
          {/* Mobile View */}
          <div className="@3xl:hidden space-y-3">
            {filtered.map((user) => (
              <div
                key={user.uid}
                className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-bold text-slate-900 text-sm truncate">{user.displayName}</h3>
                    <p className="font-mono text-[11px] text-slate-500 truncate">{user.uid}</p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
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

                <div className="grid grid-cols-3 gap-2 text-[11px] py-2 border-y border-slate-100 text-slate-600">
                  <div>
                    <span className="text-slate-400 block text-[10px]">Role:</span>
                    <span className="font-bold text-slate-800 capitalize">{user.role}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Joined:</span>
                    <span className="text-slate-700">{user.joinedLabel || 'Recent'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">2FA OTP:</span>
                    <span className={`font-semibold ${user.otpVerified ? 'text-emerald-600' : 'text-amber-600'}`}>
                      {user.otpVerified ? 'Verified' : 'Pending'}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => handleToggle(user)}
                  className={`w-full py-2 text-xs font-bold rounded-lg text-center transition-colors min-h-[44px] ${
                    user.status === 'Active'
                      ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  }`}
                >
                  {user.status === 'Active' ? 'Suspend Account' : 'Activate Account'}
                </button>
              </div>
            ))}
          </div>

          {/* Desktop View */}
          <div className="hidden @3xl:block bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px] font-semibold">
                  <tr>
                    <th className="py-3 px-4">User Name</th>
                    <th className="py-3 px-4">User ID</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Account Status</th>
                    <th className="py-3 px-4">Joined</th>
                    <th className="py-3 px-4">OTP 2FA</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filtered.map((user) => (
                    <tr key={user.uid} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        {user.displayName}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[11px] text-slate-500">
                        {user.uid.slice(0, 14)}...
                      </td>
                      <td className="py-3.5 px-4 capitalize">
                        <span className="font-semibold text-slate-800">{user.role}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            user.status === 'Active'
                              ? 'bg-emerald-100 text-emerald-800'
                              : user.status === 'Pending Review'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {user.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-500">{user.joinedLabel || 'Recent'}</td>
                      <td className="py-3.5 px-4">
                        <span className={`font-semibold inline-flex items-center gap-1 ${user.otpVerified ? 'text-emerald-600' : 'text-amber-600'}`}>
                          <ShieldCheck className="w-3.5 h-3.5" />
                          {user.otpVerified ? 'Verified' : 'Pending'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => handleToggle(user)}
                          className="px-2.5 py-1 text-[11px] font-bold border border-slate-300 rounded hover:bg-slate-50"
                        >
                          {user.status === 'Active' ? 'Suspend' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Footer Navigation */}
      <div className="flex flex-col-reverse @xl:flex-row items-stretch @xl:items-center justify-between gap-3 pt-4 border-t border-slate-200">
        <button
          onClick={() => onNavigate(29)}
          className="text-xs text-slate-600 hover:text-slate-900 font-medium text-center @xl:text-left py-2 @xl:py-0"
        >
          ← Back to Platform Governance
        </button>

        <button
          onClick={() => onNavigate(31)}
          className="w-full @xl:w-auto px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 group"
        >
          <span>Configure Assessment Rules &amp; Categories</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>
    </div>
  );
};
