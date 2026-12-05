'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  GraduationCap,
  Users,
  Search,
  CheckCircle2,
  AlertCircle,
  X,
  FileSpreadsheet,
  Award,
  Layers,
  Sparkles,
  Pencil,
  Trash2,
  KeyRound,
} from 'lucide-react';

import { ProgramsManagementModal } from '@/components/dashboard/officer/ProgramsManagementModal';

interface StudentItem {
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
  attendances: Array<{
    id: string;
    eventTitle: string;
    venue: string;
    isMandatory: boolean;
    checkedInAt: string;
  }>;
}

interface SectionItem {
  section: string;
  studentCount: number;
  students: StudentItem[];
}

interface YearItem {
  yearLevel: number;
  totalStudents: number;
  sections: SectionItem[];
}

interface ProgramItem {
  name: string;
  totalStudents: number;
  clearedCount: number;
  complianceRate: number;
  years: YearItem[];
}

export default function OfficerStudentsDirectoryPage() {
  const [programs, setPrograms] = useState<ProgramItem[]>([]);
  const [selectedProgram, setSelectedProgram] = useState<string>('ALL');
  const [selectedYear, setSelectedYear] = useState<string>('ALL');
  const [selectedSection, setSelectedSection] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [showProgramsModal, setShowProgramsModal] = useState(false);

  // Edit & Delete Student Account State
  const [editingStudent, setEditingStudent] = useState<StudentItem | null>(null);
  const [editForm, setEditForm] = useState({
    fullName: '',
    studentNumber: '',
    email: '',
    course: '',
    yearLevel: '1',
    section: '',
  });
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState('');
  const [deletingStudent, setDeletingStudent] = useState<StudentItem | null>(null);
  const [deletePasscode, setDeletePasscode] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [actionBanner, setActionBanner] = useState<{ text: string; type: 'success' | 'info' } | null>(null);

  const openEditStudentModal = (student: StudentItem) => {
    setEditingStudent(student);
    setEditError('');
    setEditForm({
      fullName: student.fullName,
      studentNumber: student.studentNumber,
      email: student.email,
      course: student.course,
      yearLevel: String(student.yearLevel),
      section: student.section,
    });
  };

  const handleSaveStudentEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    setEditError('');

    const confirmed = window.confirm(
      `Save updates to "${editForm.fullName.trim()}" (${editForm.studentNumber.trim()})?`
    );
    if (!confirmed) return;

    setEditLoading(true);
    try {
      const res = await fetch(`/api/officer/students/${editingStudent.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: editForm.fullName.trim(),
          studentNumber: editForm.studentNumber.trim(),
          email: editForm.email.trim(),
          course: editForm.course.trim(),
          yearLevel: Number(editForm.yearLevel),
          section: editForm.section.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEditError(data.error || 'Failed to update student account.');
        return;
      }
      setEditingStudent(null);
      fetchHierarchy();
    } catch {
      setEditError('Network error while updating student account.');
    } finally {
      setEditLoading(false);
    }
  };

  const openDeleteStudentModal = (student: StudentItem) => {
    setDeletingStudent(student);
    setDeletePasscode('');
    setDeleteError('');
  };

  const handleConfirmDeleteStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deletingStudent) return;
    setDeleteError('');

    if (!deletePasscode.trim()) {
      setDeleteError('Please enter the Private Authorization Passcode.');
      return;
    }

    setDeleteLoading(true);
    setActionBanner(null);
    try {
      const res = await fetch(`/api/officer/students/${deletingStudent.id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: deletePasscode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setDeleteError(data.error || 'Failed to delete student account.');
        return;
      }
      setActionBanner({
        text: data.message || `Deleted student account "${deletingStudent.fullName}".`,
        type: 'success',
      });
      setDeletingStudent(null);
      setDeletePasscode('');
      fetchHierarchy();
    } catch {
      setDeleteError('Network error while deleting student account.');
    } finally {
      setDeleteLoading(false);
    }
  };

  const fetchHierarchy = () => {
    fetch('/api/officer/students/hierarchy')
      .then((res) => res.json())
      .then((data) => {
        setPrograms(data.programs || []);
        if (data.programs?.length > 0 && selectedProgram === 'ALL') {
          setSelectedProgram(data.programs[0].name);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchHierarchy();
  }, []);

  const activeProgramData = programs.find((p) => p.name === selectedProgram);

  // Available year levels for selected program
  const availableYears = activeProgramData ? activeProgramData.years : [];

  // Available sections for selected year
  const activeYearData = availableYears.find((y) => String(y.yearLevel) === selectedYear);
  const availableSections = activeYearData ? activeYearData.sections : [];

  // Aggregate students based on current selection (Program -> Year -> Section)
  let roster: StudentItem[] = [];

  if (activeProgramData) {
    if (selectedYear === 'ALL') {
      // Gather all students from all years and sections in this program
      activeProgramData.years.forEach((y) => {
        y.sections.forEach((s) => {
          roster = roster.concat(s.students);
        });
      });
    } else if (activeYearData) {
      if (selectedSection === 'ALL') {
        // Gather all students from all sections in this year
        activeYearData.sections.forEach((s) => {
          roster = roster.concat(s.students);
        });
      } else {
        const secData = activeYearData.sections.find((s) => s.section === selectedSection);
        if (secData) roster = secData.students;
      }
    }
  }

  // Filter roster by local search
  const filteredRoster = roster.filter(
    (s) =>
      s.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.studentNumber.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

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
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                Student Council Directory
              </span>
              <span className="text-slate-300">&bull;</span>
              <span className="text-xs text-slate-500 font-medium">Program & Section Masterlist</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 leading-tight mt-0.5">
              Class Roster & Degree Programs
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowProgramsModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#500b11] hover:bg-[#680f17] text-white text-xs sm:text-sm font-semibold shadow-sm transition-all"
          >
            <GraduationCap className="w-4 h-4 text-amber-300" />
            <span>Manage Programs</span>
          </button>

          <Link
            href="/officer/clearance"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-all"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Attendance Masterlist</span>
          </Link>
        </div>
      </div>

      {/* 🏛️ STEP 1: SELECT DEGREE PROGRAM CARDS */}
      <div className="space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
          Step 1: Select Academic Degree Program ({programs.length} Programs Available)
        </span>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {programs.map((p) => {
            const isSelected = selectedProgram === p.name;
            return (
              <button
                key={p.name}
                type="button"
                onClick={() => {
                  setSelectedProgram(p.name);
                  setSelectedYear('ALL');
                  setSelectedSection('ALL');
                }}
                className={`p-4 rounded-2xl text-left border transition-all flex flex-col justify-between ${
                  isSelected
                    ? 'bg-indigo-50/80 border-indigo-400 ring-2 ring-indigo-500/20 shadow-sm'
                    : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                        isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <GraduationCap className="w-4 h-4" />
                    </div>
                  </div>
                  <h3 className="font-bold text-sm text-slate-900 leading-snug">{p.name}</h3>
                </div>

                <div className="mt-4 pt-2 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between">
                  <span>{p.totalStudents} Enrolled</span>
                  <span className="font-medium text-indigo-600">{p.years.length} Year Levels</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 📚 STEP 2 & 3: SELECT GRADE / YEAR LEVEL & SECTION FILTER BAR */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
              Step 2: Filter by Grade / Year Level
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedYear('ALL');
                  setSelectedSection('ALL');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  selectedYear === 'ALL'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All Years ({activeProgramData?.totalStudents || 0})
              </button>
              {availableYears.map((y) => (
                <button
                  key={y.yearLevel}
                  type="button"
                  onClick={() => {
                    setSelectedYear(String(y.yearLevel));
                    setSelectedSection('ALL');
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    selectedYear === String(y.yearLevel)
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Year {y.yearLevel} ({y.totalStudents})
                </button>
              ))}
            </div>
          </div>

          {/* Section Selector */}
          {selectedYear !== 'ALL' && availableSections.length > 0 && (
            <div className="space-y-2 border-t md:border-t-0 pt-3 md:pt-0">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                Step 3: Filter by Section
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedSection('ALL')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    selectedSection === 'ALL'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  All Sections
                </button>
                {availableSections.map((sec) => (
                  <button
                    key={sec.section}
                    type="button"
                    onClick={() => setSelectedSection(sec.section)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      selectedSection === sec.section
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Section {sec.section} ({sec.studentCount})
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Local Search and Current View Badge */}
        <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400">Current View:</span>
            <span className="font-bold text-slate-900 bg-slate-100 px-2.5 py-1 rounded-lg">
              {selectedProgram} &bull;{' '}
              {selectedYear === 'ALL' ? 'All Year Levels' : `Year ${selectedYear}`} &bull;{' '}
              {selectedSection === 'ALL' ? 'All Sections' : `Section ${selectedSection}`}
            </span>
            <span className="text-indigo-600 font-semibold">({filteredRoster.length} students)</span>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search in this section..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
            />
          </div>
        </div>
      </div>

      {/* 👥 SECTION STUDENT ROSTER (Mobile Cards + Desktop Table) */}
      {actionBanner && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-center justify-between gap-3 ${
            actionBanner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <span>{actionBanner.text}</span>
          <button
            type="button"
            onClick={() => setActionBanner(null)}
            className="p-1 rounded-lg hover:bg-black/5 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Mobile Card View */}
        <div className="md:hidden divide-y divide-slate-100">
          {filteredRoster.length === 0 ? (
            <div className="py-12 px-4 text-center text-slate-400 text-xs">
              No students found matching this selection.
            </div>
          ) : (
            filteredRoster.map((s) => (
              <div key={s.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center shrink-0">
                      {s.fullName.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <span className="font-bold text-sm text-slate-900 block leading-tight truncate">
                        {s.fullName}
                      </span>
                      <span className="text-xs text-slate-500 font-mono block">{s.studentNumber}</span>
                    </div>
                  </div>
                  {s.stats.isCleared ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 shrink-0">
                      <CheckCircle2 className="w-3 h-3" />
                      CLEARED
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 shrink-0">
                      <AlertCircle className="w-3 h-3" />
                      DEFICIENT
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 bg-slate-50 px-3 py-2 rounded-xl border border-slate-100">
                  <span className="font-semibold">
                    {s.course} &bull; Yr {s.yearLevel}-{s.section}
                  </span>
                  <span className="font-bold text-slate-800">
                    {s.stats.mandatoryAttended}/{s.stats.totalMandatory} Mandatory
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={() => openEditStudentModal(s)}
                    className="inline-flex items-center justify-center gap-1 px-2 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold transition-all border border-amber-200"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Update</span>
                  </button>
                  <button
                    onClick={() => openDeleteStudentModal(s)}
                    className="inline-flex items-center justify-center gap-1 px-2 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition-all border border-rose-200"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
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
                <th className="py-3.5 px-4">Student ID & Name</th>
                <th className="py-3.5 px-4">Program & Year</th>
                <th className="py-3.5 px-4">Section</th>
                <th className="py-3.5 px-4">Mandatory Progress</th>
                <th className="py-3.5 px-4">Clearance Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRoster.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 text-xs">
                    No students found matching this selection.
                  </td>
                </tr>
              ) : (
                filteredRoster.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center shrink-0">
                          {s.fullName.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <span className="font-bold text-slate-900 block leading-tight">
                            {s.fullName}
                          </span>
                          <span className="text-xs text-slate-400 font-mono">{s.studentNumber}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      <span className="font-semibold block">{s.course}</span>
                      <span className="text-slate-400">Year Level {s.yearLevel}</span>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-bold text-slate-800">
                      <span className="px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200">
                        Sec {s.section}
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
                    <td className="py-3.5 px-4">
                      {s.stats.isCleared ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          CLEARED
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800">
                          <AlertCircle className="w-3.5 h-3.5" />
                          DEFICIENT
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openEditStudentModal(s)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold transition-all border border-amber-200"
                          title="Update Student Account"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Update</span>
                        </button>
                        <button
                          onClick={() => openDeleteStudentModal(s)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition-all border border-rose-200"
                          title="Delete Student Account"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Programs Management Modal */}
      <ProgramsManagementModal
        isOpen={showProgramsModal}
        onClose={() => setShowProgramsModal(false)}
        onProgramsChanged={fetchHierarchy}
      />

      {/* Update Student Account Modal */}
      {editingStudent && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEditingStudent(null)}
        >
          <div
            className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl relative border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setEditingStudent(null)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-lg font-bold text-slate-900 mb-1">Update Student Account</h2>
            <p className="text-xs text-slate-500 mb-4">
              Edit student details. A confirmation will be asked before saving.
            </p>

            {editError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                {editError}
              </div>
            )}

            <form onSubmit={handleSaveStudentEdit} className="space-y-3">
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={editForm.fullName}
                  onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Student ID *</label>
                  <input
                    type="text"
                    required
                    value={editForm.studentNumber}
                    onChange={(e) => setEditForm({ ...editForm, studentNumber: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={editForm.email}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">Course / Program *</label>
                <select
                  value={editForm.course}
                  onChange={(e) => setEditForm({ ...editForm, course: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {Array.from(new Set([...programs.map((p) => p.name), editForm.course].filter(Boolean))).map((prog) => (
                    <option key={prog} value={prog}>
                      {prog}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Year Level *</label>
                  <select
                    value={editForm.yearLevel}
                    onChange={(e) => setEditForm({ ...editForm, yearLevel: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="1">1st Year</option>
                    <option value="2">2nd Year</option>
                    <option value="3">3rd Year</option>
                    <option value="4">4th Year</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Section *</label>
                  <input
                    type="text"
                    required
                    value={editForm.section}
                    onChange={(e) => setEditForm({ ...editForm, section: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editLoading}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold disabled:opacity-50"
                >
                  {editLoading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Student Confirmation Modal (Private Authorization Passcode Required) */}
      {deletingStudent && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !deleteLoading && setDeletingStudent(null)}
        >
          <div
            className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl relative border border-rose-200"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => !deleteLoading && setDeletingStudent(null)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900 leading-tight">
                  Authorize Student Deletion
                </h2>
                <p className="text-xs text-slate-500">
                  {deletingStudent.fullName} ({deletingStudent.studentNumber})
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 mb-4 leading-relaxed">
              This will permanently delete <strong>{deletingStudent.fullName}</strong>&apos;s account and attendance records. Enter the <strong>Private Authorization Passcode</strong> to proceed.
            </div>

            {deleteError && (
              <div className="mb-3 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                {deleteError}
              </div>
            )}

            <form onSubmit={handleConfirmDeleteStudent} className="space-y-4">
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">
                  Private Authorization Passcode *
                </label>
                <input
                  type="password"
                  required
                  autoFocus
                  value={deletePasscode}
                  onChange={(e) => setDeletePasscode(e.target.value)}
                  placeholder="Enter Private Authorization Passcode"
                  disabled={deleteLoading}
                  className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={deleteLoading}
                  onClick={() => setDeletingStudent(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-semibold disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={deleteLoading}
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-50"
                >
                  {deleteLoading ? 'Deleting...' : 'Confirm Delete'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
