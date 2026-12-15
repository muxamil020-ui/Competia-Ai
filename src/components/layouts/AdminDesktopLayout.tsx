import React, { useState } from 'react';
import {
  Shield,
  Users,
  Layers,
  Cpu,
  AlertTriangle,
  Activity,
  Menu,
  X,
  LogOut,
  UserCog,
  Wallet,
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { NotificationItem, ScreenId } from '../../types';
import { SCREENS_CONFIG } from '../../data/screensConfig';
import { NotificationBell } from '../common/NotificationBell';

interface LayoutProps {
  currentScreenId: ScreenId;
  onNavigate: (id: ScreenId) => void;
  onRoleChange: (role: 'candidate' | 'employer' | 'admin') => void;
  firebaseUser?: FirebaseUser | null;
  onSignOut?: () => void;
  pendingReviewsCount?: number;
  pendingCompanyCount?: number;
  usersCount?: number;
  rulesCount?: number;
  totalRevenuePkr?: number;
  notifications?: NotificationItem[];
  onMarkNotificationRead?: (id: string) => void;
  onMarkAllNotificationsRead?: () => void;
  children: React.ReactNode;
}

export const AdminDesktopLayout: React.FC<LayoutProps> = ({
  currentScreenId,
  onNavigate,
  firebaseUser,
  onSignOut,
  pendingReviewsCount = 0,
  pendingCompanyCount = 0,
  usersCount = 0,
  rulesCount = 0,
  totalRevenuePkr = 0,
  notifications = [],
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  children,
}) => {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const currentScreen = SCREENS_CONFIG.find((s) => s.id === currentScreenId);

  const adminNav = [
    { id: 29 as ScreenId, label: 'Platform Health & Overview', icon: Activity },
    { id: 30 as ScreenId, label: 'User & Role Directory', icon: Users, badge: String(usersCount) },
    { id: 31 as ScreenId, label: 'Assessment Rules & Rubrics', icon: Layers, badge: String(rulesCount) },
    {
      id: 32 as ScreenId,
      label: 'AI Performance & Bias Audit',
      icon: Cpu,
      badge: `${pendingReviewsCount} Pending`,
      urgent: pendingReviewsCount > 0,
    },
    {
      id: 33 as ScreenId,
      label: 'Access Control & Roles',
      icon: UserCog,
      badge: pendingCompanyCount > 0 ? `${pendingCompanyCount} Company` : String(usersCount),
      urgent: pendingCompanyCount > 0,
    },
    {
      id: 34 as ScreenId,
      label: 'Revenue & Subscriptions',
      icon: Wallet,
      badge:
        totalRevenuePkr >= 1000
          ? `PKR ${Math.round(totalRevenuePkr / 1000)}k`
          : `PKR ${totalRevenuePkr}`,
    },
  ];

  const renderSidebarContent = () => (
    <>
      <div className="p-4 border-b border-slate-800/80 flex items-center justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center font-bold text-sm shadow-md ring-1 ring-rose-400/40 shrink-0">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="font-extrabold text-sm text-white tracking-tight truncate block">
              Competia AI Admin
            </span>
            <p className="text-[11px] text-slate-400 truncate">
              Platform Governance Console
            </p>
          </div>
        </div>
        <button
          onClick={() => setMobileDrawerOpen(false)}
          className="xl:hidden p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <div>
          <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
            Platform Governance
          </div>
          <nav className="space-y-0.5">
            {adminNav.map((item) => {
              const Icon = item.icon;
              const isActive = currentScreenId === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onNavigate(item.id);
                    setMobileDrawerOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-rose-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : item.urgent ? 'text-rose-400' : 'text-slate-400'}`} />
                    <span className="truncate">{item.label}</span>
                  </div>

                  {item.badge !== undefined && (
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.2 rounded font-mono ${
                        isActive
                          ? 'bg-rose-800 text-white'
                          : item.urgent
                          ? 'bg-rose-950 text-rose-300 border border-rose-800'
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

        <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 text-xs space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-300">
            <span>Human Review Queue</span>
            <span className="text-rose-400 font-mono">{pendingReviewsCount} Pending</span>
          </div>
          <div className="text-[11px] text-slate-400">
            Zero automated rejection policy enforced. Human moderators review all integrity escalations.
          </div>
          <button
            onClick={() => {
              onNavigate(32);
              setMobileDrawerOpen(false);
            }}
            className="w-full mt-1 py-1.5 bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 rounded text-[11px] font-semibold text-center transition-colors"
          >
            Inspect Audit Queue
          </button>
        </div>
      </div>

      <div className="p-3 border-t border-slate-800 bg-[#05070D] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full bg-rose-900 text-rose-200 flex items-center justify-center font-bold text-xs shrink-0 ring-1 ring-rose-500/40">
            AD
          </div>
          <div className="min-w-0">
            <div className="font-bold text-xs text-white truncate">
              {firebaseUser?.displayName || 'Administrator'}
            </div>
            <div className="text-[10px] text-slate-400 truncate">
              {firebaseUser?.email || 'Verified Governance'}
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
      <aside className="hidden xl:flex w-64 bg-[#090D16] text-slate-300 flex-col shrink-0 border-r border-slate-800 sticky top-0 h-dvh z-30">
        {renderSidebarContent()}
      </aside>

      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 xl:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileDrawerOpen(false)}
          ></div>
          <div className="relative w-72 max-w-[85vw] bg-[#090D16] text-slate-300 flex flex-col h-full shadow-2xl z-10">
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
              aria-label="Open administration navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-bold text-slate-900 whitespace-nowrap">Competia Admin</span>
            <span className="hidden sm:inline">/</span>
            <span className="font-bold text-rose-600 truncate capitalize">
              {currentScreen ? currentScreen.title.toLowerCase() : 'Governance'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              onClick={() => onNavigate(32)}
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-rose-50 text-rose-800 border border-rose-200 rounded-lg text-xs font-bold hover:bg-rose-100 transition-colors shrink-0"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
              <span>Review Queue: {pendingReviewsCount}</span>
            </button>

            <button
              onClick={() => onNavigate(31)}
              className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-slate-300 hover:bg-slate-50 rounded-lg text-xs font-semibold text-slate-700 transition-colors shrink-0"
            >
              <Layers className="w-3.5 h-3.5 text-slate-500" />
              <span>Rubric Rules</span>
            </button>

            <NotificationBell
              activeRole="admin"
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
