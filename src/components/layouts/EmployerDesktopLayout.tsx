import React, { useState } from 'react';
import {
  Building,
  Briefcase,
  Users,
  Layers,
  FileCode,
  QrCode,
  CreditCard,
  Plus,
  Menu,
  X,
  LogOut,
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { CompanyProfile, NotificationItem, ScreenId } from '../../types';
import { SCREENS_CONFIG } from '../../data/screensConfig';
import { NotificationBell } from '../common/NotificationBell';

interface LayoutProps {
  currentScreenId: ScreenId;
  onNavigate: (id: ScreenId) => void;
  onRoleChange: (role: 'candidate' | 'employer' | 'admin') => void;
  firebaseUser?: FirebaseUser | null;
  isAdminUser?: boolean;
  onSignOut?: () => void;
  applicantsCount?: number;
  companyProfile: CompanyProfile;
  notifications?: NotificationItem[];
  onMarkNotificationRead?: (id: string) => void;
  onMarkAllNotificationsRead?: () => void;
  children: React.ReactNode;
}

export const EmployerDesktopLayout: React.FC<LayoutProps> = ({
  currentScreenId,
  onNavigate,
  firebaseUser,
  onSignOut,
  applicantsCount = 0,
  companyProfile,
  notifications = [],
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  children,
}) => {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const currentScreen = SCREENS_CONFIG.find((s) => s.id === currentScreenId);
  const initials = companyProfile.companyName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('') || 'CO';
  const contactInitials = companyProfile.hrContact
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('') || 'HR';

  const creditPct = companyProfile.monthlyCreditsLimit > 0
    ? Math.min(100, Math.round((companyProfile.creditsRemaining / companyProfile.monthlyCreditsLimit) * 100))
    : 100;

  const navItems = [
    { id: 21 as ScreenId, label: 'HR Dashboard', icon: Briefcase },
    { id: 22 as ScreenId, label: 'Post Job Vacancy', icon: Plus },
    { id: 23 as ScreenId, label: 'Job Requirements Review', icon: Layers },
    { id: 24 as ScreenId, label: 'Applicants Pool', icon: Users, badge: String(applicantsCount) },
    { id: 25 as ScreenId, label: 'Candidate Comparison', icon: Layers },
    { id: 26 as ScreenId, label: 'Evidence Code Inspector', icon: FileCode },
    { id: 27 as ScreenId, label: 'Passport Verification', icon: QrCode },
    { id: 28 as ScreenId, label: 'Subscription & Credits', icon: CreditCard },
    { id: 20 as ScreenId, label: 'Company Profile', icon: Building },
  ];

  const renderSidebarContent = () => (
    <>
      {/* Workspace Brand Lockup */}
      <div className="p-4 border-b border-slate-800/80">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-sm shadow-md ring-1 ring-indigo-400/40 shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <span className="font-extrabold text-sm text-white tracking-tight truncate block">
                {companyProfile.companyName}
              </span>
              <p className="text-[11px] text-slate-400 truncate">
                {companyProfile.location}
              </p>
            </div>
          </div>
          {mobileDrawerOpen && (
            <button
              onClick={() => setMobileDrawerOpen(false)}
              className="xl:hidden p-1.5 text-slate-400 hover:text-white rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between px-2 py-1 rounded-md bg-slate-900/80 border border-slate-800 text-[11px]">
          <span className="text-slate-400 capitalize">{companyProfile.planTier} Tier</span>
          <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold font-mono text-[10px]">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
            Active Workspace
          </span>
        </div>
      </div>

      {/* Sidebar Nav Links */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <div>
          <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
            Recruitment Workspace
          </div>
          <nav className="space-y-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentScreenId === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onNavigate(item.id);
                    setMobileDrawerOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-semibold transition-all min-h-[40px] ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                    <span className="truncate">{item.label}</span>
                  </div>

                  {item.badge !== undefined && (
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.2 rounded font-mono ${
                        isActive
                          ? 'bg-indigo-800 text-white'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Assessment Credits Meter */}
        <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 text-xs">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold text-slate-300">Assessment Credits</span>
            <span className="font-mono text-emerald-400 font-bold text-xs">
              {companyProfile.creditsRemaining} / {companyProfile.monthlyCreditsLimit}
            </span>
          </div>
          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-emerald-500 transition-all" style={{ width: `${creditPct}%` }}></div>
          </div>
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-800/80 text-[10px] text-slate-400">
            <span className="capitalize">{companyProfile.planTier} Plan</span>
            <button
              onClick={() => {
                onNavigate(28);
                setMobileDrawerOpen(false);
              }}
              className="text-indigo-400 hover:underline font-semibold"
            >
              Manage Plan
            </button>
          </div>
        </div>
      </div>

      {/* Recruiter Profile Footer */}
      <div className="p-3 border-t border-slate-800 bg-[#070D1E] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full bg-indigo-900 text-indigo-200 flex items-center justify-center font-bold text-xs shrink-0 ring-1 ring-indigo-500/40">
            {contactInitials}
          </div>
          <div className="min-w-0">
            <div className="font-bold text-xs text-white truncate">
              {firebaseUser?.displayName || companyProfile.hrContact}
            </div>
            <div className="text-[10px] text-slate-400 truncate">
              {firebaseUser?.email || companyProfile.hrEmail}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {onSignOut && (
            <button
              onClick={onSignOut}
              title="Sign Out"
              className="p-1.5 text-slate-400 hover:text-rose-300 rounded-lg hover:bg-slate-800 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen flex-1 bg-[#F8FAFC] flex text-slate-900 font-sans">
      <aside className="hidden xl:flex w-64 bg-[#0B132B] text-slate-300 flex-col shrink-0 border-r border-slate-800 sticky top-0 h-dvh z-30">
        {renderSidebarContent()}
      </aside>

      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 xl:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileDrawerOpen(false)}
          ></div>
          <div className="relative w-72 max-w-[85vw] bg-[#0B132B] text-slate-300 flex flex-col h-full shadow-2xl z-10">
            {renderSidebarContent()}
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 min-h-14 py-2 bg-white/95 backdrop-blur-md border-b border-slate-200 px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-1.5 sm:gap-2 text-xs font-medium text-slate-500 min-w-0">
            <button
              onClick={() => setMobileDrawerOpen(true)}
              className="xl:hidden p-1.5 -ml-1 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors shrink-0"
              aria-label="Open recruitment navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-bold text-slate-900 truncate max-w-[140px]">
              {companyProfile.companyName}
            </span>
            <span className="hidden sm:inline">/</span>
            <span className="font-bold text-indigo-600 truncate capitalize">
              {currentScreen ? currentScreen.title.toLowerCase() : 'Workspace'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              onClick={() => onNavigate(22)}
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Post Job</span>
            </button>

            <button
              onClick={() => onNavigate(25)}
              className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-slate-300 hover:bg-slate-50 rounded-lg text-xs font-semibold text-slate-700 transition-colors shrink-0"
            >
              <Layers className="w-3.5 h-3.5 text-slate-500" />
              <span>Compare Candidates</span>
            </button>

            <NotificationBell
              activeRole="employer"
              onNavigate={onNavigate}
              notifications={notifications}
              onMarkRead={onMarkNotificationRead}
              onMarkAllRead={onMarkAllNotificationsRead}
            />
          </div>
        </header>

        <main className="@container flex-1 flex flex-col p-3 sm:p-6 xl:p-8 max-w-[1440px] w-full mx-auto min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
};
