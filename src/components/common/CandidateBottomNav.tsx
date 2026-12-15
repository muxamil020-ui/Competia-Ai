import React from 'react';
import {
  Home,
  Briefcase,
  FileText,
  ShieldCheck,
  User,
  Users,
  Layers,
  Cpu,
  QrCode,
  Wallet,
} from 'lucide-react';
import { ScreenId } from '../../types';

interface Props {
  currentScreenId: ScreenId;
  onNavigate: (id: ScreenId) => void;
  activeRole?: 'candidate' | 'employer' | 'admin';
}

export const CandidateBottomNav: React.FC<Props> = ({
  currentScreenId,
  onNavigate,
  activeRole = 'candidate',
}) => {
  const isEmployer = activeRole === 'employer';
  const isAdmin = activeRole === 'admin';

  const navTabs = isEmployer
    ? [
        { id: 21 as ScreenId, label: 'Home', icon: Home, match: [21] },
        { id: 22 as ScreenId, label: 'Post Job', icon: Briefcase, match: [22, 23] },
        { id: 24 as ScreenId, label: 'Applicants', icon: Users, match: [24, 25, 26] },
        { id: 27 as ScreenId, label: 'Verify', icon: QrCode, match: [27, 28] },
        { id: 20 as ScreenId, label: 'Company', icon: User, match: [20] },
      ]
    : isAdmin
    ? [
        { id: 29 as ScreenId, label: 'Home', icon: Home, match: [29] },
        { id: 30 as ScreenId, label: 'Directory', icon: Users, match: [30, 31] },
        { id: 32 as ScreenId, label: 'AI Audit', icon: Cpu, match: [32] },
        { id: 33 as ScreenId, label: 'Access', icon: ShieldCheck, match: [33] },
        { id: 34 as ScreenId, label: 'Revenue', icon: Wallet, match: [34] },
      ]
    : [
        { id: 8 as ScreenId, label: 'Home', icon: Home, match: [8, 15, 16] },
        { id: 9 as ScreenId, label: 'Jobs', icon: Briefcase, match: [9, 10] },
        { id: 19 as ScreenId, label: 'Applied Jobs', icon: FileText, match: [11, 19] },
        { id: 17 as ScreenId, label: 'Passport', icon: ShieldCheck, match: [12, 13, 14, 17, 18] },
        { id: 5 as ScreenId, label: 'Profile', icon: User, match: [5, 6, 7] },
      ];

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="md:hidden bg-white/95 backdrop-blur-md border-t border-slate-200 px-1.5 py-1 shadow-lg"
    >
      <div className="flex items-center justify-around gap-0.5">
        {navTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = currentScreenId === tab.id || tab.match.includes(currentScreenId);

          return (
            <button
              key={tab.label}
              type="button"
              onClick={() => onNavigate(tab.id)}
              className={`flex-1 min-w-0 flex flex-col items-center justify-center py-1.5 px-1 rounded-lg transition-colors min-h-[42px] ${
                isActive
                  ? 'text-blue-600 font-bold bg-blue-50/70'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
              <span className="text-[10px] mt-0.5 leading-none truncate max-w-full">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
