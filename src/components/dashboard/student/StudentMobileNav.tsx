'use client';

import { IdCard, CalendarCheck, QrCode, FileSpreadsheet, Menu } from 'lucide-react';
import { StudentTab } from './StudentSidebar';

interface StudentMobileNavProps {
  activeTab: StudentTab;
  onTabChange: (tab: StudentTab) => void;
  onOpenScanner: () => void;
  onOpenMenu: () => void;
}

/**
 * Fixed bottom navigation bar on mobile/tablet screens for one-thumb student access.
 */
export function StudentMobileNav({
  activeTab,
  onTabChange,
  onOpenScanner,
  onOpenMenu,
}: StudentMobileNavProps) {
  const isEventsTab = activeTab === 'campus-events' || activeTab === 'dept-events';

  return (
    <nav
      aria-label="Student mobile navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#faf6ed]/95 backdrop-blur-md border-t border-[#e8dbc5] shadow-[0_-4px_20px_rgba(80,11,17,0.08)] pb-safe print:hidden"
    >
      <div className="grid grid-cols-5 items-end px-1 pt-1.5 pb-1">
        <button
          type="button"
          onClick={() => onTabChange('pass')}
          className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-bold transition-colors ${
            activeTab === 'pass' ? 'text-[#500b11]' : 'text-slate-500'
          }`}
        >
          <IdCard className="w-5 h-5" />
          <span>Info</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('campus-events')}
          className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-bold transition-colors ${
            isEventsTab ? 'text-[#500b11]' : 'text-slate-500'
          }`}
        >
          <CalendarCheck className="w-5 h-5" />
          <span>Events</span>
        </button>

        <button
          type="button"
          onClick={onOpenScanner}
          className="flex flex-col items-center justify-center -mt-4"
        >
          <span className="w-12 h-12 rounded-2xl bg-[#500b11] text-amber-300 border-2 border-[#faf6ed] shadow-lg flex items-center justify-center active:scale-95 transition-transform">
            <QrCode className="w-6 h-6" />
          </span>
          <span className="text-[10px] font-extrabold text-[#500b11] mt-0.5">Scan QR</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('clearance')}
          className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-bold transition-colors ${
            activeTab === 'clearance' ? 'text-[#500b11]' : 'text-slate-500'
          }`}
        >
          <FileSpreadsheet className="w-5 h-5" />
          <span>Card</span>
        </button>

        <button
          type="button"
          onClick={onOpenMenu}
          className="flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-bold text-slate-500 hover:text-[#500b11] transition-colors"
        >
          <Menu className="w-5 h-5" />
          <span>More</span>
        </button>
      </div>
    </nav>
  );
}
