import React, { useState, useRef, useEffect } from 'react';
import { Bell, CheckCircle2, Briefcase, ShieldCheck, AlertTriangle, Check, Award } from 'lucide-react';
import { NotificationItem, ScreenId } from '../../types';

interface NotificationBellProps {
  activeRole: 'candidate' | 'employer' | 'admin';
  onNavigate: (id: ScreenId) => void;
  notifications?: NotificationItem[];
  onMarkRead?: (id: string) => void;
  onMarkAllRead?: () => void;
}

export const NotificationBell: React.FC<NotificationBellProps> = ({
  activeRole,
  onNavigate,
  notifications: externalNotifications = [],
  onMarkRead,
  onMarkAllRead,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [localReadIds, setLocalReadIds] = useState<Record<string, boolean>>({});
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const items = externalNotifications.map((n) => ({
    ...n,
    unread: localReadIds[n.id] ? false : n.unread,
  }));

  const unreadCount = items.filter((n) => n.unread).length;

  const handleMarkAll = () => {
    const map: Record<string, boolean> = {};
    items.forEach((n) => {
      map[n.id] = true;
    });
    setLocalReadIds((prev) => ({ ...prev, ...map }));
    onMarkAllRead?.();
  };

  const handleSelectItem = (item: NotificationItem) => {
    setLocalReadIds((prev) => ({ ...prev, [item.id]: true }));
    onMarkRead?.(item.id);
    setIsOpen(false);
    onNavigate(item.targetScreen);
  };

  const renderIcon = (category: NotificationItem['category']) => {
    switch (category) {
      case 'assessment':
        return <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />;
      case 'application':
        return <Briefcase className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />;
      case 'audit':
        return <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />;
      case 'hiring':
        return <Award className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />;
      default:
        return <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />;
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="p-1.5 sm:p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg relative transition-colors"
        aria-label="Notifications"
        aria-expanded={isOpen}
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 bg-emerald-600 text-white text-[9px] font-extrabold rounded-full flex items-center justify-center ring-2 ring-white">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label="Status Updates"
          className="absolute right-0 mt-2 w-[min(21rem,calc(100vw-1.5rem))] bg-white border border-slate-200 rounded-xl shadow-xl p-3 z-50 text-xs"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900">Notifications</span>
              {unreadCount > 0 && (
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-full">
                  {unreadCount} New
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAll}
                className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 inline-flex items-center gap-1"
              >
                <Check className="w-3 h-3" />
                Mark read
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100 mt-1 max-h-72 overflow-y-auto">
            {items.length === 0 ? (
              <div className="py-6 text-center text-slate-400 text-[11px]">
                No notifications yet for your {activeRole} workspace.
              </div>
            ) : (
              items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectItem(item)}
                  className={`w-full text-left py-2.5 px-2 rounded-lg hover:bg-slate-50 transition-colors flex items-start gap-2.5 ${
                    item.unread ? 'bg-blue-50/40' : ''
                  }`}
                >
                  {renderIcon(item.category)}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-slate-900 truncate">
                        {item.title}
                      </p>
                      {item.unread && (
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0"></span>
                      )}
                    </div>
                    <p className="text-slate-500 text-[11px] mt-0.5 leading-snug">
                      {item.description}
                    </p>
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      {item.timestamp}
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
