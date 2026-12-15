import React, { useState } from 'react';
import {
  CheckCircle2,
  Menu,
  X,
  LogOut,
  LogIn,
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { NotificationItem, ScreenId } from '../../types';
import { NotificationBell } from './NotificationBell';

interface HeaderProps {
  currentScreenId: ScreenId;
  onNavigate: (id: ScreenId) => void;
  activeRole: 'candidate' | 'employer' | 'admin';
  onRoleChange: (role: 'candidate' | 'employer' | 'admin') => void;
  firebaseUser?: FirebaseUser | null;
  isAuthenticated?: boolean;
  isAdminUser?: boolean;
  onSignOut?: () => void;
  notifications?: NotificationItem[];
  onMarkNotificationRead?: (id: string) => void;
  onMarkAllNotificationsRead?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentScreenId,
  onNavigate,
  activeRole,
  firebaseUser,
  isAuthenticated = false,
  onSignOut,
  notifications = [],
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const renderNavLinks = () => {
    if (!isAuthenticated) {
      return (
        <nav className="hidden md:flex items-center gap-5 text-xs font-semibold text-slate-600">
          <button
            onClick={() => onNavigate(1)}
            className={`hover:text-blue-700 transition-colors ${currentScreenId === 1 ? 'text-blue-700 font-bold' : ''}`}
          >
            Platform
          </button>
          <button
            onClick={() => onNavigate(27)}
            className={`hover:text-blue-700 transition-colors ${currentScreenId === 27 ? 'text-blue-700 font-bold' : ''}`}
          >
            Verify Passport
          </button>
          <button
            onClick={() => onNavigate(2)}
            className={`hover:text-blue-700 transition-colors ${currentScreenId === 2 ? 'text-blue-700 font-bold' : ''}`}
          >
            Sign In
          </button>
          <button
            onClick={() => onNavigate(3)}
            className={`hover:text-blue-700 transition-colors ${currentScreenId === 3 ? 'text-blue-700 font-bold' : ''}`}
          >
            Create Account
          </button>
        </nav>
      );
    }

    if (activeRole === 'candidate') {
      return (
        <nav className="hidden xl:flex items-center gap-4 text-xs font-semibold text-slate-600 whitespace-nowrap">
          <button
            onClick={() => onNavigate(8)}
            className="hover:text-blue-700 transition-colors shrink-0"
          >
            Open Candidate Workspace
          </button>
        </nav>
      );
    }

    if (activeRole === 'employer') {
      return (
        <nav className="hidden xl:flex items-center gap-4 2xl:gap-5 text-xs font-semibold text-slate-600 whitespace-nowrap">
          <button
            onClick={() => onNavigate(21)}
            className={`hover:text-blue-700 transition-colors shrink-0 ${currentScreenId === 21 ? 'text-blue-700 font-bold border-b-2 border-blue-700 pb-0.5' : ''}`}
          >
            HR Dashboard
          </button>
          <button
            onClick={() => onNavigate(22)}
            className={`hover:text-blue-700 transition-colors shrink-0 ${currentScreenId === 22 || currentScreenId === 23 ? 'text-blue-700 font-bold border-b-2 border-blue-700 pb-0.5' : ''}`}
          >
            Post Job
          </button>
          <button
            onClick={() => onNavigate(24)}
            className={`hover:text-blue-700 transition-colors shrink-0 ${currentScreenId === 24 || currentScreenId === 26 ? 'text-blue-700 font-bold border-b-2 border-blue-700 pb-0.5' : ''}`}
          >
            Applicants
          </button>
          <button
            onClick={() => onNavigate(25)}
            className={`hover:text-blue-700 transition-colors shrink-0 ${currentScreenId === 25 ? 'text-blue-700 font-bold border-b-2 border-blue-700 pb-0.5' : ''}`}
          >
            Comparison
          </button>
          <button
            onClick={() => onNavigate(27)}
            className={`hover:text-blue-700 transition-colors shrink-0 ${currentScreenId === 27 ? 'text-blue-700 font-bold border-b-2 border-blue-700 pb-0.5' : ''}`}
          >
            Verify Passport
          </button>
          <button
            onClick={() => onNavigate(28)}
            className={`hover:text-blue-700 transition-colors shrink-0 ${currentScreenId === 28 ? 'text-blue-700 font-bold border-b-2 border-blue-700 pb-0.5' : ''}`}
          >
            Billing
          </button>
        </nav>
      );
    }

    return (
      <nav className="hidden xl:flex items-center gap-4 2xl:gap-5 text-xs font-semibold text-slate-600 whitespace-nowrap">
        <button
          onClick={() => onNavigate(29)}
          className={`hover:text-blue-700 transition-colors shrink-0 ${currentScreenId === 29 ? 'text-blue-700 font-bold border-b-2 border-blue-700 pb-0.5' : ''}`}
        >
          Platform Health
        </button>
        <button
          onClick={() => onNavigate(30)}
          className={`hover:text-blue-700 transition-colors shrink-0 ${currentScreenId === 30 ? 'text-blue-700 font-bold border-b-2 border-blue-700 pb-0.5' : ''}`}
        >
          User Directory
        </button>
        <button
          onClick={() => onNavigate(31)}
          className={`hover:text-blue-700 transition-colors shrink-0 ${currentScreenId === 31 ? 'text-blue-700 font-bold border-b-2 border-blue-700 pb-0.5' : ''}`}
        >
          Assessment Rules
        </button>
        <button
          onClick={() => onNavigate(32)}
          className={`hover:text-blue-700 transition-colors shrink-0 ${currentScreenId === 32 ? 'text-blue-700 font-bold border-b-2 border-blue-700 pb-0.5' : ''}`}
        >
          Audit &amp; Review Queue
        </button>
        <button
          onClick={() => onNavigate(33)}
          className={`hover:text-blue-700 transition-colors shrink-0 ${currentScreenId === 33 ? 'text-blue-700 font-bold border-b-2 border-blue-700 pb-0.5' : ''}`}
        >
          Access Control
        </button>
      </nav>
    );
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 min-h-14 sm:min-h-16 py-2 flex items-center justify-between gap-2 sm:gap-4">
        {/* Brand Zone */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={() => onNavigate(isAuthenticated ? (activeRole === 'employer' ? 21 : activeRole === 'admin' ? 29 : 8) : 1)}
            className="flex items-center gap-2 text-left group min-w-0"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#0F1E36] flex items-center justify-center text-white shadow-xs group-hover:bg-blue-900 transition-colors shrink-0">
              <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-sm sm:text-base tracking-tight text-slate-900 font-sans whitespace-nowrap">
                  COMPETIA <span className="text-blue-600 font-black">AI</span>
                </span>
              </div>
              <p className="text-[11px] text-slate-500 hidden 2xl:block leading-none mt-0.5 truncate">
                From Claimed Skills to Verified Evidence
              </p>
            </div>
          </button>
        </div>

        {/* Navigation Links */}
        {renderNavLinks()}

        {/* Actions & Account Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {isAuthenticated ? (
            <>
              {/* Role Badge (Strictly derived from database role) */}
              <span
                className={`hidden sm:inline-flex items-center px-2.5 py-1 rounded-lg border text-[11px] font-bold capitalize ${
                  activeRole === 'admin'
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : activeRole === 'employer'
                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                    : 'bg-blue-50 text-blue-700 border-blue-200'
                }`}
              >
                {activeRole === 'employer' ? 'Enterprise' : activeRole}
              </span>

              {/* Notifications */}
              <NotificationBell
                activeRole={activeRole}
                onNavigate={onNavigate}
                notifications={notifications}
                onMarkRead={onMarkNotificationRead}
                onMarkAllRead={onMarkAllNotificationsRead}
              />

              {/* Signed-In User & Sign Out */}
              {firebaseUser && (
                <button
                  onClick={onSignOut}
                  title={`Signed in as ${firebaseUser.email || firebaseUser.displayName}. Click to sign out.`}
                  className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-800 hover:bg-slate-200 text-xs font-semibold transition-colors shrink-0"
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  <span className="max-w-[110px] truncate">{firebaseUser.displayName?.split(' ')[0] || 'Account'}</span>
                  <LogOut className="w-3.5 h-3.5 text-slate-500 ml-0.5" />
                </button>
              )}

              {/* Mobile / Tablet Hamburger Menu Toggle */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="xl:hidden p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors ml-0.5"
                aria-label="Open navigation menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => onNavigate(2)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
              <button
                onClick={() => onNavigate(3)}
                className="inline-flex items-center px-3 py-1.5 rounded-lg bg-[#0F1E36] hover:bg-blue-950 text-white text-xs font-bold transition-colors"
              >
                Get Started
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Responsive Slide-Out Navigation Drawer */}
      {isAuthenticated && mobileMenuOpen && (
        <div className="xl:hidden border-t border-slate-200 bg-white/98 backdrop-blur-md px-4 py-4 space-y-4 shadow-xl max-h-[calc(100dvh-4rem)] overflow-y-auto">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Navigation
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 capitalize">
              {activeRole} Workspace
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
            {activeRole === 'candidate' && (
              <>
                <button
                  onClick={() => { onNavigate(8); setMobileMenuOpen(false); }}
                  className="p-2.5 rounded-lg border border-slate-200 hover:bg-blue-50 text-left text-slate-800"
                >
                  Dashboard
                </button>
                <button
                  onClick={() => { onNavigate(9); setMobileMenuOpen(false); }}
                  className="p-2.5 rounded-lg border border-slate-200 hover:bg-blue-50 text-left text-slate-800"
                >
                  Jobs Marketplace
                </button>
                <button
                  onClick={() => { onNavigate(5); setMobileMenuOpen(false); }}
                  className="p-2.5 rounded-lg border border-slate-200 hover:bg-blue-50 text-left text-slate-800"
                >
                  Profile Setup
                </button>
                <button
                  onClick={() => { onNavigate(6); setMobileMenuOpen(false); }}
                  className="p-2.5 rounded-lg border border-slate-200 hover:bg-blue-50 text-left text-slate-800"
                >
                  CV Upload &amp; Parse
                </button>
                <button
                  onClick={() => { onNavigate(15); setMobileMenuOpen(false); }}
                  className="p-2.5 rounded-lg border border-slate-200 hover:bg-blue-50 text-left text-slate-800"
                >
                  Skill Verification
                </button>
                <button
                  onClick={() => { onNavigate(16); setMobileMenuOpen(false); }}
                  className="p-2.5 rounded-lg border border-slate-200 hover:bg-blue-50 text-left text-slate-800"
                >
                  Confidence Score
                </button>
                <button
                  onClick={() => { onNavigate(17); setMobileMenuOpen(false); }}
                  className="p-2.5 rounded-lg border border-slate-200 hover:bg-blue-50 text-left text-slate-800"
                >
                  Competia Passport
                </button>
                <button
                  onClick={() => { onNavigate(19); setMobileMenuOpen(false); }}
                  className="p-2.5 rounded-lg border border-slate-200 hover:bg-blue-50 text-left text-slate-800"
                >
                  Applied Jobs
                </button>
              </>
            )}

            {activeRole === 'employer' && (
              <>
                <button
                  onClick={() => { onNavigate(21); setMobileMenuOpen(false); }}
                  className="p-2.5 rounded-lg border border-slate-200 hover:bg-indigo-50 text-left text-slate-800"
                >
                  HR Dashboard
                </button>
                <button
                  onClick={() => { onNavigate(22); setMobileMenuOpen(false); }}
                  className="p-2.5 rounded-lg border border-slate-200 hover:bg-indigo-50 text-left text-slate-800"
                >
                  Post Job
                </button>
                <button
                  onClick={() => { onNavigate(24); setMobileMenuOpen(false); }}
                  className="p-2.5 rounded-lg border border-slate-200 hover:bg-indigo-50 text-left text-slate-800"
                >
                  Applicants Pool
                </button>
                <button
                  onClick={() => { onNavigate(25); setMobileMenuOpen(false); }}
                  className="p-2.5 rounded-lg border border-slate-200 hover:bg-indigo-50 text-left text-slate-800"
                >
                  Candidate Compare
                </button>
                <button
                  onClick={() => { onNavigate(27); setMobileMenuOpen(false); }}
                  className="p-2.5 rounded-lg border border-slate-200 hover:bg-indigo-50 text-left text-slate-800"
                >
                  Verify Passport
                </button>
                <button
                  onClick={() => { onNavigate(28); setMobileMenuOpen(false); }}
                  className="p-2.5 rounded-lg border border-slate-200 hover:bg-indigo-50 text-left text-slate-800"
                >
                  Subscription &amp; Billing
                </button>
              </>
            )}

            {activeRole === 'admin' && (
              <>
                <button
                  onClick={() => { onNavigate(29); setMobileMenuOpen(false); }}
                  className="p-2.5 rounded-lg border border-slate-200 hover:bg-rose-50 text-left text-slate-800"
                >
                  Platform Health
                </button>
                <button
                  onClick={() => { onNavigate(30); setMobileMenuOpen(false); }}
                  className="p-2.5 rounded-lg border border-slate-200 hover:bg-rose-50 text-left text-slate-800"
                >
                  User Directory
                </button>
                <button
                  onClick={() => { onNavigate(31); setMobileMenuOpen(false); }}
                  className="p-2.5 rounded-lg border border-slate-200 hover:bg-rose-50 text-left text-slate-800"
                >
                  Rules &amp; Rubrics
                </button>
                <button
                  onClick={() => { onNavigate(32); setMobileMenuOpen(false); }}
                  className="p-2.5 rounded-lg border border-slate-200 hover:bg-rose-50 text-left text-slate-800"
                >
                  AI Audit Queue
                </button>
                <button
                  onClick={() => { onNavigate(33); setMobileMenuOpen(false); }}
                  className="p-2.5 rounded-lg border border-slate-200 hover:bg-rose-50 text-left text-slate-800 col-span-2"
                >
                  Access Control &amp; Roles
                </button>
              </>
            )}
          </div>

          {firebaseUser && (
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
              <span className="text-xs text-slate-500 truncate">
                {firebaseUser.email}
              </span>
              <button
                onClick={() => {
                  onSignOut?.();
                  setMobileMenuOpen(false);
                }}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-bold shrink-0"
              >
                Sign Out
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
