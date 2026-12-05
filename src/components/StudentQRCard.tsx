'use client';

import { CheckCircle2, AlertCircle, Sparkles, GraduationCap, Award, IdCard, CalendarCheck, ShieldCheck } from 'lucide-react';

export interface StudentProfileData {
  id: string;
  studentNumber: string;
  fullName: string;
  course: string;
  yearLevel: number;
  section: string;
  qrToken?: string;
  stats: {
    attendedCount?: number;
    totalEventsAttended?: number;
    mandatoryAttended: number;
    totalMandatory: number;
    isCleared: boolean;
  };
}

export function StudentQRCard({ student }: { student: StudentProfileData }) {
  const complianceRate =
    student.stats.totalMandatory > 0
      ? Math.round((student.stats.mandatoryAttended / student.stats.totalMandatory) * 100)
      : 100;

  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-950 via-indigo-900 to-slate-950 text-white p-6 sm:p-8 shadow-2xl border border-indigo-700/40">
      {/* Decorative backdrop elements */}
      <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-indigo-500/15 blur-3xl pointer-events-none" />
      <div className="absolute -left-12 -bottom-12 w-48 h-48 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />

      {/* Card Header: Official Seal & Clearance Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-indigo-700/50 pb-5 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full overflow-hidden bg-[#5c0e14] border-2 border-amber-400 p-0.5 flex items-center justify-center text-white shadow-md">
            <img src="/tcc-seal-clean.png" alt="TCC Seal" className="w-full h-full object-contain" />
          </div>
          <div>
            <span className="text-[10px] tracking-widest uppercase font-extrabold text-amber-300 block">
              Tagoloan Community College &bull; Official Digital Pass
            </span>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              Student Activity Card
            </h1>
            <span className="text-[11px] text-indigo-300/80 font-medium">Vincit Omnia Veritas &bull; Academic Year 2026–2027</span>
          </div>
        </div>

        <div>
          {student.stats.isCleared ? (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-black bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 shadow-sm shadow-emerald-950/20">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              CLEARED
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-black bg-rose-500/20 text-rose-300 border border-rose-400/30 shadow-sm shadow-rose-950/20">
              <AlertCircle className="w-4 h-4 text-rose-400" />
              DEFICIENT
            </span>
          )}
        </div>
      </div>

      {/* Card Body: Student Credentials & Attendance Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        {/* Left Side: Student Avatar & Core Credentials */}
        <div className="md:col-span-5 flex flex-col items-center md:items-start text-center md:text-left space-y-3 border-b md:border-b-0 md:border-r border-indigo-800/60 pb-6 md:pb-0 md:pr-6">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-indigo-600 to-indigo-400 text-white font-black text-2xl flex items-center justify-center shadow-lg shadow-indigo-950/40 border-2 border-indigo-300/30">
            {student.fullName.slice(0, 2).toUpperCase()}
          </div>

          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-300">Student Name</span>
            <h2 className="text-xl font-black text-white leading-tight mt-0.5">{student.fullName}</h2>
            <div className="mt-1 inline-block bg-indigo-900/80 border border-indigo-600/40 px-3 py-1 rounded-lg text-xs font-mono font-bold text-indigo-200">
              ID: {student.studentNumber}
            </div>
          </div>

          <div className="w-full pt-2 space-y-1.5 text-xs text-indigo-200">
            <div className="flex items-center justify-center md:justify-start gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
              <span className="font-semibold">{student.course}</span>
            </div>
            <div className="flex items-center justify-center md:justify-start gap-2 text-[11px] text-indigo-300">
              <span className="bg-indigo-950/60 px-2 py-0.5 rounded border border-indigo-800">
                Year Level {student.yearLevel}
              </span>
              <span>&bull;</span>
              <span className="bg-indigo-950/60 px-2 py-0.5 rounded border border-indigo-800">
                Section {student.section}
              </span>
            </div>
          </div>
        </div>

        {/* Right Side: Clearance & Metrics */}
        <div className="md:col-span-7 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-indigo-950/60 p-4 rounded-2xl border border-indigo-700/40">
              <div className="flex items-center justify-between text-indigo-300 text-[11px] font-bold uppercase">
                <span>Mandatory Attendance</span>
                <CalendarCheck className="w-3.5 h-3.5 text-indigo-400" />
              </div>
              <div className="text-xl font-black text-white flex items-baseline gap-1 mt-1">
                <span>{student.stats.mandatoryAttended}</span>
                <span className="text-xs text-indigo-400 font-normal">/ {student.stats.totalMandatory} events</span>
              </div>
              <div className="w-full bg-indigo-900/80 rounded-full h-1.5 mt-2">
                <div
                  className="bg-emerald-400 h-1.5 rounded-full transition-all"
                  style={{ width: `${complianceRate}%` }}
                />
              </div>
              <span className="text-[10px] text-indigo-400 mt-1 block font-medium">
                {complianceRate}% completed
              </span>
            </div>

            <div className="bg-indigo-950/60 p-4 rounded-2xl border border-indigo-700/40">
              <div className="flex items-center justify-between text-indigo-300 text-[11px] font-bold uppercase">
                <span>Total Attended</span>
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              </div>
              <div className="text-xl font-black text-amber-300 flex items-center gap-1 mt-1">
                <span>{student.stats.totalEventsAttended || student.stats.mandatoryAttended} Events</span>
              </div>
              <span className="text-[10px] text-indigo-300 mt-2 block font-medium">
                {student.stats.isCleared ? (
                  <span className="text-emerald-400 font-semibold">Eligible for Clearance</span>
                ) : (
                  <span className="text-amber-300 font-medium">Attendance Pending</span>
                )}
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-indigo-900/40 border border-indigo-700/30 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-indigo-300 shrink-0 mt-0.5" />
            <p className="text-xs text-indigo-200 leading-relaxed">
              <strong>How attendance works:</strong> Campus assemblies and events display an official event QR code at the venue. Use the <strong>"Open Scanner"</strong> button below to scan the event's QR code upon arrival (Time-In) and departure (Time-Out).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
