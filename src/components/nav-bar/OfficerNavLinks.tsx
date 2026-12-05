import Link from 'next/link';
import { ShieldCheck, GraduationCap, Calendar, FileSpreadsheet } from 'lucide-react';

interface OfficerNavLinksProps {
  pathname: string;
}

export function OfficerNavLinks({ pathname }: OfficerNavLinksProps) {
  return (
    <div className="flex items-center gap-1 sm:gap-2">
      <Link
        href="/officer"
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
          pathname === '/officer'
            ? 'bg-amber-50 text-amber-800 border border-amber-200'
            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
        }`}
      >
        <ShieldCheck className="w-4 h-4 text-amber-600" />
        <span className="hidden sm:inline">Overview</span>
      </Link>

      <Link
        href="/officer/students"
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
          pathname.startsWith('/officer/students')
            ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
        }`}
      >
        <GraduationCap className="w-4 h-4 text-indigo-600" />
        <span className="hidden md:inline">Directory</span>
      </Link>

      <Link
        href="/officer/events"
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
          pathname.startsWith('/officer/events')
            ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
        }`}
      >
        <Calendar className="w-4 h-4" />
        <span className="hidden md:inline">Events</span>
      </Link>

      <Link
        href="/officer/clearance"
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
          pathname.startsWith('/officer/clearance')
            ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
        }`}
      >
        <FileSpreadsheet className="w-4 h-4" />
        <span className="hidden md:inline">Clearance</span>
      </Link>
    </div>
  );
}
