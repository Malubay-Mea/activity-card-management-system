'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ChevronLeft, Download, Search, CheckCircle2, AlertCircle, FileSpreadsheet, Filter } from 'lucide-react';

interface StudentReport {
  id: string;
  studentNumber: string;
  fullName: string;
  email: string;
  course: string;
  yearLevel: number;
  section: string;
  qrToken: string;
  stats: {
    totalEventsAttended: number;
    mandatoryAttended: number;
    totalMandatory: number;
    missedCount: number;
    isCleared: boolean;
  };
}

export default function OfficerClearancePage() {
  const [students, setStudents] = useState<StudentReport[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'CLEARED' | 'DEFICIENT'>('ALL');
  const [courseFilter, setCourseFilter] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/students')
      .then((res) => res.json())
      .then((data) => {
        setStudents(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  const courses = Array.from(new Set(students.map((s) => s.course)));

  const filteredStudents = students.filter((s) => {
    const matchesSearch =
      s.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.studentNumber.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'CLEARED' && s.stats.isCleared) ||
      (statusFilter === 'DEFICIENT' && !s.stats.isCleared);

    const matchesCourse = courseFilter === 'ALL' || s.course === courseFilter;

    return matchesSearch && matchesStatus && matchesCourse;
  });

  const exportCSV = () => {
    const headers = [
      'Student Number',
      'Full Name',
      'Course',
      'Year',
      'Section',
      'Mandatory Attended',
      'Total Mandatory',
      'Clearance Status',
    ];

    const rows = filteredStudents.map((s) => [
      `"${s.studentNumber}"`,
      `"${s.fullName}"`,
      `"${s.course}"`,
      s.yearLevel,
      `"${s.section}"`,
      s.stats.mandatoryAttended,
      s.stats.totalMandatory,
      s.stats.isCleared ? 'CLEARED' : 'DEFICIENT',
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Student_Clearance_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const clearedTotal = students.filter((s) => s.stats.isCleared).length;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/officer"
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-slate-900 leading-tight">
              Student Activity Card Attendance Masterlist
            </h1>
          </div>
        </div>

        <button
          onClick={exportCSV}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition-all"
        >
          <Download className="w-4 h-4" />
          <span>Export to CSV</span>
        </button>
      </div>

      {/* Filters & Search Controls */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search student by name or student number..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Status Filter */}
          <div className="grid grid-cols-3 sm:flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold w-full sm:w-auto">
            <button
              onClick={() => setStatusFilter('ALL')}
              className={`px-2 sm:px-3 py-1.5 rounded-lg transition-all text-center ${
                statusFilter === 'ALL' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'
              }`}
            >
              All ({students.length})
            </button>
            <button
              onClick={() => setStatusFilter('CLEARED')}
              className={`px-2 sm:px-3 py-1.5 rounded-lg transition-all text-center ${
                statusFilter === 'CLEARED' ? 'bg-white shadow-sm text-emerald-700' : 'text-slate-500'
              }`}
            >
              Cleared ({clearedTotal})
            </button>
            <button
              onClick={() => setStatusFilter('DEFICIENT')}
              className={`px-2 sm:px-3 py-1.5 rounded-lg transition-all text-center ${
                statusFilter === 'DEFICIENT' ? 'bg-white shadow-sm text-rose-700' : 'text-slate-500'
              }`}
            >
              Deficient ({students.length - clearedTotal})
            </button>
          </div>

          {/* Course Filter */}
          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="w-full sm:w-auto bg-slate-50 border border-slate-200 text-xs font-semibold rounded-xl px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="ALL">All Departments</option>
            {courses.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Clearance Table (Mobile Cards + Desktop Table) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Mobile Card View */}
        <div className="md:hidden divide-y divide-slate-100">
          {filteredStudents.length === 0 ? (
            <div className="py-12 px-4 text-center text-slate-400 text-xs">
              No student records matching your search query.
            </div>
          ) : (
            filteredStudents.map((s) => (
              <div key={s.id} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-bold text-sm text-slate-900 block truncate">{s.fullName}</span>
                    <span className="text-xs text-slate-500 font-mono block">{s.studentNumber}</span>
                  </div>
                  {s.stats.isCleared ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 shrink-0">
                      <CheckCircle2 className="w-3 h-3" />
                      CLEARED
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 shrink-0">
                      <AlertCircle className="w-3 h-3" />
                      DEFICIENT
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 bg-slate-50 px-3 py-2 rounded-xl border border-slate-100">
                  <span>
                    <strong className="text-slate-800">{s.course}</strong> &bull; Year {s.yearLevel}-{s.section}
                  </span>
                  <span className="font-bold text-slate-800">
                    {s.stats.mandatoryAttended} / {s.stats.totalMandatory} ({s.stats.missedCount > 0 ? `${s.stats.missedCount} missed` : 'All attended'})
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-4">Student Details</th>
                <th className="py-3.5 px-4">Course & Year</th>
                <th className="py-3.5 px-4">Mandatory Progress</th>
                <th className="py-3.5 px-4 text-center">Clearance Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-slate-400 text-xs">
                    No student records matching your search query.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-slate-900 block">{s.fullName}</span>
                      <span className="text-xs text-slate-400 font-mono">{s.studentNumber}</span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      <span className="font-semibold block">{s.course}</span>
                      <span className="text-slate-400">
                        Year {s.yearLevel} - Sec {s.section}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <span className="font-bold text-slate-800">
                        {s.stats.mandatoryAttended} / {s.stats.totalMandatory}
                      </span>
                      <span className="text-slate-400 block text-[10px]">
                        {s.stats.missedCount > 0 ? `${s.stats.missedCount} missed` : 'All attended'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {s.stats.isCleared ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          CLEARED
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
                          <AlertCircle className="w-3.5 h-3.5" />
                          DEFICIENT
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
