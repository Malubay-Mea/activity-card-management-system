'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Menu, ChevronDown, User, ShieldCheck, KeyRound, LogOut } from 'lucide-react';

interface OfficerTopBarProps {
  onToggleSidebar: () => void;
  userName?: string;
  onLogout: () => void;
}

export function OfficerTopBar({
  onToggleSidebar,
  userName = 'Admin',
  onLogout,
}: OfficerTopBarProps) {
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  return (
    <header className="sticky top-0 z-30 bg-[#faf6ed]/95 backdrop-blur-md border-b border-[#e8dbc5] px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 shadow-xs">
      {/* Left: Mobile menu toggle & Brand Typography */}
      <div className="flex items-center gap-2 sm:gap-3.5 min-w-0 flex-1">
        <button
          onClick={onToggleSidebar}
          className="p-2 rounded-xl text-[#500b11] hover:bg-amber-100/60 transition-colors lg:hidden shrink-0"
          title="Toggle Navigation Menu"
          aria-label="Toggle Navigation Menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Brand Text Block */}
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
              Council Admin<span className="hidden sm:inline"> &bull; Student Government</span>
            </span>
          </div>
        </div>
      </div>

      {/* Right: User Profile Dropdown */}
      <div className="flex items-center gap-1.5 sm:gap-4 shrink-0">
        {/* User Profile Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowUserDropdown((v) => !v)}
            className="flex items-center gap-2 p-1.5 rounded-2xl hover:bg-amber-100/60 transition-all text-left"
          >
            <div className="w-8 h-8 rounded-full bg-[#500b11] text-amber-300 flex items-center justify-center shadow-sm shrink-0">
              <User className="w-4 h-4" />
            </div>
            <div className="hidden sm:flex flex-col text-left">
              <span className="font-bold text-xs sm:text-sm text-slate-900 leading-tight block truncate max-w-[140px]">
                {userName}
              </span>
              <span className="text-[10px] text-amber-800 font-semibold uppercase leading-none mt-0.5 block">
                Council Admin
              </span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          </button>

          {/* User profile dropdown menu */}
          {showUserDropdown && (
            <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 z-50 text-xs space-y-1">
              <div className="px-3 py-2 border-b border-slate-100">
                <span className="font-bold text-slate-900 block">{userName}</span>
                <span className="text-[10px] text-amber-800 font-semibold uppercase">
                  Council Administrator
                </span>
              </div>
              <Link
                href="/officer/students"
                onClick={() => setShowUserDropdown(false)}
                className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-slate-50 text-slate-700 font-medium"
              >
                <ShieldCheck className="w-4 h-4 text-amber-700" />
                <span>Student Directory</span>
              </Link>
              <Link
                href="/officer/settings"
                onClick={() => setShowUserDropdown(false)}
                className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-slate-50 text-slate-700 font-medium"
              >
                <KeyRound className="w-4 h-4 text-amber-700" />
                <span>Passcode Settings</span>
              </Link>
              <button
                onClick={() => {
                  setShowUserDropdown(false);
                  onLogout();
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-rose-50 text-rose-700 font-medium text-left"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
