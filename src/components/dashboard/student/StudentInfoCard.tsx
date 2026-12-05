'use client';

import {
  GraduationCap,
  Mail,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Layers,
  IdCard,
  UserCheck,
  CalendarCheck,
} from 'lucide-react';
import { StudentData } from './types';

interface StudentInfoCardProps {
  student: StudentData;
}

export function StudentInfoCard({ student }: StudentInfoCardProps) {
  const complianceRate =
    student.stats.totalMandatory > 0
      ? Math.round((student.stats.mandatoryAttended / student.stats.totalMandatory) * 100)
      : 100;

  return (
    <div className="bg-[#faf6ed] rounded-3xl border border-[#e8dbc5] shadow-sm overflow-hidden space-y-5 sm:space-y-6 p-4 sm:p-8">
      {/* Top Banner Header with Crimson & Gold */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 sm:pb-6 border-b border-[#ebdcc8]">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full overflow-hidden bg-[#500b11] border-2 border-amber-400 p-0.5 shadow-md shrink-0 flex items-center justify-center">
            <img src="/tcc-seal.png" alt="TCC Seal" className="w-full h-full object-contain" />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#500b11] block truncate">
              Tagoloan Community College &bull; Student Information
            </span>
            <h1 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight break-words">
              {student.fullName}
            </h1>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="inline-flex items-center gap-1 text-xs font-mono font-bold text-amber-900 bg-amber-100/80 px-2.5 py-0.5 rounded-lg border border-amber-200">
                <IdCard className="w-3.5 h-3.5 text-[#500b11]" />
                Student ID: {student.studentNumber}
              </span>
            </div>
          </div>
        </div>

        {/* Clearance Badge */}
        <div className="self-start sm:self-auto">
          {student.stats.isCleared ? (
            <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-emerald-100 border border-emerald-300 text-emerald-900 shadow-xs">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <div>
                <span className="block font-black text-xs uppercase tracking-wider">CLEARED</span>
                <span className="block text-[10px] text-emerald-700">All mandatory events completed</span>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-amber-100 border border-amber-300 text-amber-900 shadow-xs">
              <AlertCircle className="w-5 h-5 text-amber-700" />
              <div>
                <span className="block font-black text-xs uppercase tracking-wider">DEFICIENT</span>
                <span className="block text-[10px] text-amber-800">
                  {student.stats.totalMandatory - student.stats.mandatoryAttended} mandatory events remaining
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Grid: 3 Core Credentials Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Degree Program */}
        <div className="p-4 rounded-2xl bg-white border border-[#ebdcc8] shadow-xs space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#500b11] uppercase tracking-wider">
            <GraduationCap className="w-4 h-4 text-amber-600" />
            <span>Degree Program</span>
          </div>
          <p className="font-extrabold text-sm text-slate-900 leading-snug">
            {student.course}
          </p>
          <span className="text-[11px] text-slate-500 block">Undergraduate Studies</span>
        </div>

        {/* Year Level & Section */}
        <div className="p-4 rounded-2xl bg-white border border-[#ebdcc8] shadow-xs space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#500b11] uppercase tracking-wider">
            <Layers className="w-4 h-4 text-amber-600" />
            <span>Year & Section</span>
          </div>
          <p className="font-extrabold text-sm text-slate-900">
            Year {student.yearLevel} &bull; Section {student.section}
          </p>
          <span className="text-[11px] text-slate-500 block">Class Roster Assignment</span>
        </div>

        {/* Institutional Email */}
        <div className="p-4 rounded-2xl bg-white border border-[#ebdcc8] shadow-xs space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#500b11] uppercase tracking-wider">
            <Mail className="w-4 h-4 text-amber-600" />
            <span>Institutional Email</span>
          </div>
          <p className="font-semibold text-xs text-slate-800 truncate">
            {student.email || `${student.studentNumber}@tcc.edu.ph`}
          </p>
          <span className="text-[11px] text-slate-500 block">Active Student Account</span>
        </div>
      </div>

      {/* Progress & Verification Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Attendance Progress Meter */}
        <div className="lg:col-span-7 p-4 sm:p-5 rounded-2xl bg-white border border-[#ebdcc8] shadow-xs flex flex-col justify-between space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
            <span className="font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <CalendarCheck className="w-4 h-4 text-[#500b11]" />
              <span>Mandatory Attendance Requirement</span>
            </span>
            <span className="font-extrabold text-[#500b11]">
              {student.stats.mandatoryAttended} of {student.stats.totalMandatory} Events ({complianceRate}%)
            </span>
          </div>

          <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
            <div
              className="bg-[#500b11] h-3 rounded-full transition-all duration-500"
              style={{ width: `${complianceRate}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between text-xs text-slate-600 pt-1 border-t border-slate-100">
            <span>Total campus events attended: <strong className="text-slate-900">{student.attendances.length}</strong></span>
            <span className="text-amber-800 font-semibold">
              {student.stats.isCleared ? 'Attendance requirements satisfied' : 'Attendance needed for clearance'}
            </span>
          </div>
        </div>

        {/* Admin Student ID Check-In Guide */}
        <div className="lg:col-span-5 p-5 rounded-2xl bg-amber-50/70 border border-amber-200/80 shadow-xs flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#500b11] text-amber-300 flex items-center justify-center shrink-0 shadow-sm mt-0.5">
            <UserCheck className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h4 className="font-bold text-xs uppercase tracking-wider text-[#500b11]">
              ID-Based Check-In Verification
            </h4>
            <p className="text-xs text-slate-700 leading-relaxed">
              Admins and student council officers can search your <strong>Student ID Number ({student.studentNumber})</strong> to mark you present at the venue, or you can self-scan the official event QR code posted at the entrance.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
