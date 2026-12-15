import React, { useState } from 'react';
import {
  Home,
  Briefcase,
  FileText,
  CheckCircle2,
  TrendingUp,
  ShieldCheck,
  History,
  User,
  UploadCloud,
  QrCode,
  Menu,
  X,
  LogOut,
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  CandidateProfile,
  NotificationItem,
  ScreenId,
  SkillItem,
} from '../../types';
import { SCREENS_CONFIG } from '../../data/screensConfig';
import { NotificationBell } from '../common/NotificationBell';

interface LayoutProps {
  currentScreenId: ScreenId;
  onNavigate: (id: ScreenId) => void;
  firebaseUser?: FirebaseUser | null;
  onSignOut?: () => void;
  candidateProfile: CandidateProfile;
  skills: SkillItem[];
  applicationsCount?: number;
  notifications?: NotificationItem[];
  onMarkNotificationRead?: (id: string) => void;
  onMarkAllNotificationsRead?: () => void;
  children: React.ReactNode;
}

export const CandidateDesktopLayout: React.FC<LayoutProps> = ({
  currentScreenId,
  onNavigate,
  firebaseUser,
  onSignOut,
  candidateProfile,
  skills,
  applicationsCount = 0,
  notifications = [],
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  children,
}) => {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const currentScreen = SCREENS_CONFIG.find((s) => s.id === currentScreenId);
  const displayName =
    candidateProfile.fullName || firebaseUser?.displayName || 'Candidate';
  const displayEmail =
    firebaseUser?.email || candidateProfile.email || 'Competia Candidate';

  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('') || 'CA';

  const verifiedSkillsCount = skills.filter((s) => s.status === 'VERIFIED').length;
  const confidenceScore = Math.max(0, Math.min(100, candidateProfile.confidenceScore || 0));

  const navItems: Array<{
    id: ScreenId;
    label: string;
    icon: React.FC<{ className?: string }>;
    match?: ScreenId[];
    badge?: string;
  }> = [
    { id: 8, label: 'Dashboard', icon: Home },
    { id: 9, label: 'Jobs Marketplace', icon: Briefcase, match: [9, 10] },
    {
      id: 19,
      label: 'Applied Jobs',
      icon: FileText,
      match: [11, 19],
      badge: String(applicationsCount),
    },
    {
      id: 15,
      label: 'Skills Verification',
      icon: CheckCircle2,
      match: [12, 13, 14, 15],
      badge: String(verifiedSkillsCount),
    },
    { id: 16, label: 'Confidence Score', icon: TrendingUp },
    { id: 17, label: 'Competia Passport', icon: ShieldCheck },
    { id: 18, label: 'Skill History', icon: History },
    { id: 5, label: 'Profile Setup', icon: User },
    { id: 6, label: 'CV Upload & Parse', icon: UploadCloud, match: [6, 7] },
    { id: 27, label: 'Verify Passport (QR)', icon: QrCode },
  ];

  const renderSidebarContent = () => (
    <>
      {/* Workspace Brand Lockup */}
      <div className="p-4 border-b border-slate-800/80">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-sm shadow-md ring-1 ring-blue-400/40 shrink-0">
              <CheckCircle2 className="w-5 h-5 text-emerald-300" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="font-extrabold text-sm text-white tracking-tight truncate block">
                COMPETIA <span className="text-blue-400">AI</span>
              </span>
              <p className="text-[11px] text-slate-400 truncate">
                Candidate Skill Passport
              </p>
            </div>
          </div>
          {mobileDrawerOpen && (
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              className="xl:hidden p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
              aria-label="Close navigation"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between px-2 py-1 rounded-md bg-slate-900/80 border border-slate-800 text-[11px]">
          <span className="text-slate-400 truncate">
            {candidateProfile.preferredRole || 'Candidate Portal'}
          </span>
          <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold font-mono text-[10px] shrink-0">
            {verifiedSkillsCount} Verified
          </span>
        </div>
      </div>

      {/* Sidebar Nav Links */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <div>
          <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
            Candidate Workspace
          </div>
          <nav className="space-y-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                currentScreenId === item.id ||
                Boolean(item.match?.includes(currentScreenId));
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigate(item.id);
                    setMobileDrawerOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-semibold transition-all min-h-[40px] ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-white' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </div>

                  {item.badge !== undefined && (
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.2 rounded font-mono tabular-nums ${
                        isActive
                          ? 'bg-blue-800 text-white'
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

        {/* Confidence Score Meter */}
        <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 text-xs">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold text-slate-300">
              Confidence Score
            </span>
            <span className="font-mono tabular-nums text-emerald-400 font-bold text-xs">
              {confidenceScore} / 100
            </span>
          </div>
          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-500 transition-all"
              style={{ width: `${confidenceScore}%` }}
            ></div>
          </div>
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-800/80 text-[10px] text-slate-400">
            <span className="tabular-nums">
              {verifiedSkillsCount} / {skills.length} Skills Verified
            </span>
            <button
              type="button"
              onClick={() => {
                onNavigate(16);
                setMobileDrawerOpen(false);
              }}
              className="text-blue-400 hover:underline font-semibold"
            >
              Inspect
            </button>
          </div>
        </div>
      </div>

      {/* Candidate Profile Footer */}
      <div className="p-3 border-t border-slate-800 bg-[#070D1E] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full bg-blue-900 text-blue-200 flex items-center justify-center font-bold text-xs shrink-0 ring-1 ring-blue-500/40">
            {initials}
          </div>
          <div className="min-w-0">
            <div className="font-bold text-xs text-white truncate">
              {displayName}
            </div>
            <div className="text-[10px] text-slate-400 truncate">
              {displayEmail}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {onSignOut && (
            <button
              type="button"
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
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="xl:hidden p-1.5 -ml-1 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors shrink-0"
              aria-label="Open candidate navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-bold text-slate-900 truncate max-w-[150px]">
              {displayName}
            </span>
            <span className="hidden sm:inline">/</span>
            <span className="font-bold text-blue-600 truncate capitalize">
              {currentScreen ? currentScreen.title.toLowerCase() : 'Workspace'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate(9)}
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors shrink-0 whitespace-nowrap"
            >
              <Briefcase className="w-3.5 h-3.5" />
              <span>Browse Jobs</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate(17)}
              className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-slate-300 hover:bg-slate-50 rounded-lg text-xs font-semibold text-slate-700 transition-colors shrink-0 whitespace-nowrap"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-slate-500" />
              <span>My Passport</span>
            </button>

            <NotificationBell
              activeRole="candidate"
              onNavigate={onNavigate}
              notifications={notifications}
              onMarkRead={onMarkNotificationRead}
              onMarkAllRead={onMarkAllNotificationsRead}
            />
          </div>
        </header>

        <main className="@container flex-1 flex flex-col p-2 sm:p-4 xl:p-6 max-w-[1440px] w-full mx-auto min-w-0">
          <div className="w-full flex-1 flex flex-col">{children}</div>
        </main>
      </div>
    </div>
  );
};
