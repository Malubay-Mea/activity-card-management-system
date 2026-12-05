'use client';

import {
  IdCard,
  CalendarCheck,
  QrCode,
  FileSpreadsheet,
  MessageSquare,
  X,
  User,
  ShieldCheck,
  Bell,
  Building2,
  Megaphone,
} from 'lucide-react';

export type StudentTab =
  | 'pass'
  | 'campus-events'
  | 'dept-events'
  | 'scanner'
  | 'clearance'
  | 'announcements'
  | 'feedback';

interface StudentSidebarProps {
  isOpen: boolean;
  activeTab: StudentTab;
  onTabChange: (tab: StudentTab) => void;
  onClose: () => void;
  onLogout?: () => void;
  onOpenNotifications?: () => void;
  studentName?: string;
  studentNumber?: string;
}

export function StudentSidebar({
  isOpen,
  activeTab,
  onTabChange,
  onClose,
  onOpenNotifications,
  studentName = 'Student',
  studentNumber = '',
}: StudentSidebarProps) {
  const navItems: Array<{
    tab: StudentTab;
    label: string;
    icon: any;
    badge?: string;
  }> = [
    {
      tab: 'pass',
      label: 'Student Information',
      icon: IdCard,
    },
    {
      tab: 'campus-events',
      label: 'Whole-Campus Events',
      icon: CalendarCheck,
    },
    {
      tab: 'dept-events',
      label: 'Department Events',
      icon: Building2,
    },
    {
      tab: 'scanner',
      label: 'Scan Event QR',
      icon: QrCode,
    },
    {
      tab: 'clearance',
      label: 'Activity Card',
      icon: FileSpreadsheet,
    },
    {
      tab: 'announcements',
      label: 'Announcements',
      icon: Megaphone,
    },
    {
      tab: 'feedback',
      label: 'Suggestions & Reports',
      icon: MessageSquare,
    },
  ];

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden transition-opacity"
        />
      )}

      {/* Sidebar container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-[#500b11] text-white flex flex-col justify-between py-6 px-4 overflow-y-auto transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        <div>
          {/* Mobile close button */}
          <div className="flex justify-end lg:hidden mb-2">
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-white/70 hover:text-white hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Logo & ACTI PASS Branding */}
          <div className="flex flex-col items-center text-center pb-6 border-b border-white/10">
            <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-amber-400 shadow-md mb-3 bg-[#5c0e14] p-0.5">
              <img
                src="/tcc-seal.png"
                alt="Tagoloan Community College"
                className="w-full h-full object-contain"
              />
            </div>
            <h1 className="text-xl font-black tracking-widest text-white uppercase drop-shadow-sm font-sans">
              ACTI PASS
            </h1>
            <span className="text-[10px] uppercase font-bold tracking-widest text-amber-300/90 mt-0.5">
              Student Portal
            </span>
          </div>

          {/* Student Profile Pill */}
          <div className="my-4 p-3 rounded-2xl bg-white/10 border border-white/10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-900 font-black text-sm flex items-center justify-center shrink-0 shadow-sm">
              {studentName.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <span className="block font-bold text-xs text-white truncate">{studentName}</span>
              <span className="block text-[11px] font-mono text-amber-200/90 truncate">
                {studentNumber || 'Student'}
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5 mt-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.tab;
              return (
                <button
                  key={item.tab}
                  type="button"
                  onClick={() => {
                    onTabChange(item.tab);
                    onClose();
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-2xl text-sm font-semibold transition-all text-left ${
                    isActive
                      ? 'bg-[#faf6ed] text-[#500b11] shadow-md font-bold'
                      : 'text-white/85 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-[#500b11]' : 'text-white/80'
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}

            {/* Notification Alerts Button */}
            {onOpenNotifications && (
              <button
                type="button"
                onClick={() => {
                  onOpenNotifications();
                  onClose();
                }}
                className="w-full flex items-center justify-between px-4 py-2.5 rounded-2xl text-sm font-semibold transition-all text-left text-amber-200 bg-amber-400/10 hover:bg-amber-400/20 border border-amber-400/30 mt-3"
              >
                <div className="flex items-center gap-3">
                  <Bell className="w-4 h-4 text-amber-300 shrink-0" />
                  <span>Push Alerts</span>
                </div>
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
              </button>
            )}
          </nav>
        </div>
      </aside>
    </>
  );
}
