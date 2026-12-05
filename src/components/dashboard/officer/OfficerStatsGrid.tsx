import Link from 'next/link';
import { Users, Calendar, CheckCircle2, FileSpreadsheet, ArrowRight } from 'lucide-react';

interface OfficerStatsGridProps {
  totalStudents: number;
  totalEvents: number;
  activeEventsCount: number;
  clearedCount: number;
  clearanceRate: number;
}

export function OfficerStatsGrid({
  totalStudents,
  totalEvents,
  activeEventsCount,
  clearedCount,
  clearanceRate,
}: OfficerStatsGridProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between text-slate-500 mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider">Total Enrolled</span>
          <Users className="w-4 h-4 text-indigo-500" />
        </div>
        <div className="text-2xl font-black text-slate-900">{totalStudents}</div>
        <Link
          href="/officer/students"
          className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 mt-1"
        >
          <span>View by Program & Section</span>
          <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between text-slate-500 mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider">Campus Events</span>
          <Calendar className="w-4 h-4 text-amber-500" />
        </div>
        <div className="text-2xl font-black text-slate-900">{totalEvents}</div>
        <p className="text-xs text-slate-400 mt-1">{activeEventsCount} currently active</p>
      </div>

      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between text-slate-500 mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider">Cleared Students</span>
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
        </div>
        <div className="text-2xl font-black text-emerald-600">{clearedCount}</div>
        <p className="text-xs text-slate-400 mt-1">{clearanceRate}% compliance rate</p>
      </div>

      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between text-slate-500 mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider">Clearance Export</span>
          <FileSpreadsheet className="w-4 h-4 text-blue-500" />
        </div>
        <Link
          href="/officer/clearance"
          className="text-sm font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 mt-2"
        >
          <span>View Attendance Masterlist</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
        <p className="text-xs text-slate-400 mt-1">Download official CSV</p>
      </div>
    </div>
  );
}
