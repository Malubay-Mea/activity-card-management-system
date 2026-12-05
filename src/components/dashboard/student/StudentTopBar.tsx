'use client';

import { Menu, LogOut, CheckCircle2, AlertCircle, Bell } from 'lucide-react';

interface StudentTopBarProps {
  onToggleSidebar: () => void;
  studentName?: string;
  isCleared?: boolean;
  onLogout: () => void;
  onOpenNotifications?: () => void;
}

export function StudentTopBar({
  onToggleSidebar,
  studentName = 'Student',
  isCleared = false,
  onLogout,
  onOpenNotifications,
}: StudentTopBarProps) {
  // Generate 2-letter uppercase initials
  const initials = studentName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('') || 'ST';

  return (
    <header className="sticky top-0 z-30 bg-[#faf6ed]/95 backdrop-blur-md border-b border-[#e8dbc5] px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 shadow-xs">
      {/* Left: Mobile Toggle & Brand Text */}
      <div className="flex items-center gap-2 sm:gap-3.5 min-w-0 flex-1">
        <button
          onClick={onToggleSidebar}
          className="p-2 rounded-xl text-[#500b11] hover:bg-amber-100/60 transition-colors lg:hidden shrink-0"
          title="Toggle Navigation Menu"
          aria-label="Toggle Navigation Menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Brand Identity & Text Placement */}
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full overflow-hidden bg-[#500b11] border border-amber-400 p-0.5 shadow-xs shrink-0 flex items-center justify-center">
            <img
              src="/tcc-seal.png"
              alt="TCC Seal"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="flex flex-col justify-center min-w-0">
            <span className="font-extrabold text-xs sm:text-sm text-[#500b11] leading-tight tracking-tight block truncate">
              <span className="sm:hidden">TCC ActiPass</span>
              <span className="hidden sm:inline">Tagoloan Community College</span>
            </span>
            <span className="text-[9px] sm:text-[11px] text-amber-800 font-bold uppercase tracking-wider leading-none mt-0.5 block truncate">
              Student Portal<span className="hidden sm:inline"> &bull; Attendance &amp; Clearance</span>
            </span>
          </div>
        </div>
      </div>

      {/* Right: Clearance Pill, Notification Bell, Profile, & Logout */}
      <div className="flex items-center gap-1.5 sm:gap-3.5 shrink-0">
        {/* Push Notification Bell */}
        {onOpenNotifications && (
          <button
            onClick={onOpenNotifications}
            className="relative p-2 rounded-xl text-[#500b11] hover:bg-amber-100/60 transition-colors shrink-0"
            title="Push Notifications & Event Alerts"
            aria-label="Push Notifications & Event Alerts"
          >
            <Bell className="w-4 h-4 sm:w-5 sm:h-5 text-[#500b11]" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-500 animate-pulse ring-2 ring-white" />
          </button>
        )}

        {/* Status Badge */}
        {isCleared ? (
          <span className="inline-flex items-center gap-1 px-2 sm:px-3 py-1 rounded-full text-[10px] sm:text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-300 shadow-2xs">
            <CheckCircle2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-600 shrink-0" />
            <span className="hidden sm:inline">Status:</span> CLEARED
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2 sm:px-3 py-1 rounded-full text-[10px] sm:text-xs font-black bg-amber-100 text-amber-900 border border-amber-300 shadow-2xs">
            <AlertCircle className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-700 shrink-0" />
            <span className="hidden sm:inline">Status:</span> DEFICIENT
          </span>
        )}

        {/* Student Profile Info & Logout */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 pl-1.5 sm:pl-3 border-l border-[#e8dbc5]">
          <div className="hidden sm:flex w-8 h-8 rounded-full bg-[#500b11] text-amber-300 items-center justify-center font-bold text-xs shadow-xs shrink-0">
            {initials}
          </div>

          <div className="hidden md:flex flex-col text-left">
            <span className="font-bold text-xs sm:text-sm text-slate-900 leading-tight block truncate max-w-[140px] lg:max-w-[180px]">
              {studentName}
            </span>
            <span className="text-[10px] text-slate-500 font-medium leading-none mt-0.5 block">
              Enrolled Student
            </span>
          </div>

          <button
            onClick={onLogout}
            className="p-1.5 sm:p-2 rounded-xl text-slate-500 hover:text-rose-700 hover:bg-rose-50 transition-colors shrink-0"
            title="Log Out"
            aria-label="Log Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
