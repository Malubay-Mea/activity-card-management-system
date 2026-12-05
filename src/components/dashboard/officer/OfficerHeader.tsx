import Link from 'next/link';
import { GraduationCap, Calendar, FileSpreadsheet, KeyRound } from 'lucide-react';

export function OfficerHeader() {
  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
      <div>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
            Supreme Student Council
          </span>
          <span className="text-xs text-slate-400">&bull;</span>
          <span className="text-xs text-slate-500 font-medium">Logged in as Attendance Officer</span>
        </div>
        <h1 className="text-2xl font-black text-slate-900 mt-1">
          Student Government Portal
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Monitor real-time event attendance, scan student QR badges, and certify student clearances.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 w-full sm:w-auto">
        <Link
          href="/officer/students"
          className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition-all"
        >
          <GraduationCap className="w-4 h-4" />
          <span>Student Directory</span>
        </Link>

        <Link
          href="/officer/events"
          className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-sm font-semibold shadow-sm transition-all"
        >
          <Calendar className="w-4 h-4 text-indigo-600" />
          <span>Campus Events</span>
        </Link>

        <Link
          href="/officer/clearance"
          className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-sm font-semibold shadow-sm transition-all"
        >
          <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
          <span>Clearance</span>
        </Link>

        <Link
          href="/officer/settings"
          className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-sm font-semibold shadow-sm transition-all"
          title="Manage Council Security Passcode"
        >
          <KeyRound className="w-4 h-4 text-amber-600" />
          <span>Passcode</span>
        </Link>
      </div>
    </div>
  );
}
