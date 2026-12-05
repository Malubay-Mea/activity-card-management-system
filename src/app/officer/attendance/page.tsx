'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  Search,
  Filter,
  Download,
  Calendar,
  Users,
  RefreshCw,
  AlertCircle,
  UserCheck,
  QrCode,
  ArrowUpDown,
  Building,
} from 'lucide-react';
import { ManualCheckInModal } from '@/components/ManualCheckInModal';
import { EventSessionMode } from '@/lib/event-session';

interface AttendanceRecord {
  id: string;
  eventId: string;
  eventTitle: string;
  eventDepartment?: string | null;
  eventDate: string;
  eventVenue: string;
  isMandatory: boolean;
  sessionMode?: EventSessionMode;
  studentId: string;
  studentNumber: string;
  studentName: string;
  studentEmail: string;
  course: string;
  yearLevel: number;
  section: string;
  timeIn: string | null;
  timeOut: string | null;
  afternoonTimeIn: string | null;
  afternoonTimeOut: string | null;
  remarks: string;
  scannedByName: string;
}

interface EventOption {
  id: string;
  title: string;
  venue?: string;
  department?: string | null;
  eventDate: string;
  isMandatory?: boolean;
  status: string;
  sessionMode?: EventSessionMode;
  scanOpenAt?: string | null;
  scanCloseAt?: string | null;
  timeOutOpenAt?: string | null;
  timeOutCloseAt?: string | null;
  afternoonInOpenAt?: string | null;
  afternoonInCloseAt?: string | null;
  afternoonOutOpenAt?: string | null;
  afternoonOutCloseAt?: string | null;
}

export default function OfficerAttendancePage() {
  const [attendances, setAttendances] = useState<AttendanceRecord[]>([]);
  const [events, setEvents] = useState<EventOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [eventScope, setEventScope] = useState<'ALL' | 'WHOLE' | 'DEPARTMENT'>('ALL');
  const [selectedYearLevel, setSelectedYearLevel] = useState<string>('ALL');
  const [selectedEventId, setSelectedEventId] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'TIMED_IN' | 'TIMED_OUT'>('ALL');

  // Manual Check-In Modal
  const [manualCheckInEvent, setManualCheckInEvent] = useState<any | null>(null);

  const fetchAttendanceData = async () => {
    setError(null);
    try {
      const params = new URLSearchParams();
      if (selectedEventId !== 'ALL') params.set('eventId', selectedEventId);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());

      const res = await fetch(`/api/attendance?${params.toString()}`);
      if (!res.ok) {
        throw new Error('Failed to load attendance records.');
      }
      const data = await res.json();
      setAttendances(data.attendances || []);
      setEvents(data.events || []);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Network error loading attendance logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendanceData();
  }, [selectedEventId]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchAttendanceData();
  };

  // Scoped event options for the Specific Event dropdown
  const scopedEvents = events.filter((ev) => {
    if (eventScope === 'WHOLE') return !ev.department;
    if (eventScope === 'DEPARTMENT') return Boolean(ev.department);
    return true;
  });

  const isRecordTimedOut = (item: AttendanceRecord) => {
    if (item.sessionMode === 'AFTERNOON') return Boolean(item.afternoonTimeOut);
    if (item.sessionMode === 'MORNING') return Boolean(item.timeOut);
    return Boolean(item.timeOut || item.afternoonTimeOut);
  };

  // Client-side filters (scope, year level, status)
  const filteredAttendances = attendances.filter((item) => {
    if (eventScope === 'WHOLE' && item.eventDepartment) return false;
    if (eventScope === 'DEPARTMENT' && !item.eventDepartment) return false;
    if (selectedYearLevel !== 'ALL' && String(item.yearLevel) !== selectedYearLevel) return false;
    if (statusFilter === 'TIMED_IN') return !isRecordTimedOut(item);
    if (statusFilter === 'TIMED_OUT') return isRecordTimedOut(item);
    return true;
  });

  // Active column visibility when filtering a specific Morning-only or Afternoon-only event
  const activeEventFilter =
    selectedEventId !== 'ALL' ? events.find((e) => e.id === selectedEventId) : null;
  const activeSessionFilter: EventSessionMode = activeEventFilter?.sessionMode || 'BOTH';
  const showAmCols = activeSessionFilter !== 'AFTERNOON';
  const showPmCols = activeSessionFilter !== 'MORNING';

  // Calculate metrics
  const totalLogs = attendances.length;
  const timedOutCount = attendances.filter(isRecordTimedOut).length;
  const pendingDepartureCount = totalLogs - timedOutCount;

  // Export to CSV
  const handleExportCSV = () => {
    if (filteredAttendances.length === 0) return;

    const headers = [
      'Student Number',
      'Student Name',
      'Course',
      'Year & Section',
      'Event Title',
      'Venue',
      ...(showAmCols ? ['AM Time-In', 'AM Time-Out'] : []),
      ...(showPmCols ? ['PM Time-In', 'PM Time-Out'] : []),
      'Remarks',
      'Scanned / Verified By',
    ];

    const rows = filteredAttendances.map((a) => [
      `"${a.studentNumber}"`,
      `"${a.studentName}"`,
      `"${a.course}"`,
      `"${a.yearLevel}-${a.section}"`,
      `"${a.eventTitle}"`,
      `"${a.eventVenue}"`,
      ...(showAmCols
        ? [
            `"${a.timeIn ? new Date(a.timeIn).toLocaleString() : 'N/A'}"`,
            `"${a.timeOut ? new Date(a.timeOut).toLocaleString() : 'N/A'}"`,
          ]
        : []),
      ...(showPmCols
        ? [
            `"${a.afternoonTimeIn ? new Date(a.afternoonTimeIn).toLocaleString() : 'N/A'}"`,
            `"${a.afternoonTimeOut ? new Date(a.afternoonTimeOut).toLocaleString() : 'N/A'}"`,
          ]
        : []),
      `"${a.remarks}"`,
      `"${a.scannedByName}"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `ACTIPASS_Attendance_${selectedEventId !== 'ALL' ? 'Event' : 'All'}_${Date.now()}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-[#500b11] text-white rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 text-xs font-bold border border-amber-300/30 mb-2">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Attendance Center</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Live Attendance Records
          </h1>
          <p className="text-xs sm:text-sm text-amber-100/90 mt-1">
            Real-time logs of student presence, arrival time-in, and departure time-out across all campus activities.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
          {events.length > 0 && (
            <button
              onClick={() => {
                const targetEvent =
                  selectedEventId !== 'ALL'
                    ? events.find((e) => e.id === selectedEventId) || events[0]
                    : events[0];
                setManualCheckInEvent({
                  id: targetEvent.id,
                  title: targetEvent.title,
                  venue: targetEvent.venue || 'Campus Venue',
                  department: targetEvent.department || null,
                  eventDate: targetEvent.eventDate,
                  isMandatory: targetEvent.isMandatory ?? true,
                  scanOpenAt: targetEvent.scanOpenAt || null,
                  scanCloseAt: targetEvent.scanCloseAt || null,
                  timeOutOpenAt: targetEvent.timeOutOpenAt || null,
                  timeOutCloseAt: targetEvent.timeOutCloseAt || null,
                  afternoonInOpenAt: targetEvent.afternoonInOpenAt || null,
                  afternoonInCloseAt: targetEvent.afternoonInCloseAt || null,
                  afternoonOutOpenAt: targetEvent.afternoonOutOpenAt || null,
                  afternoonOutCloseAt: targetEvent.afternoonOutCloseAt || null,
                });
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-900 text-xs font-extrabold shadow-md transition-all"
            >
              <UserCheck className="w-4 h-4 text-slate-900" />
              <span>Manual Check-In</span>
            </button>
          )}

          <button
            onClick={handleExportCSV}
            disabled={filteredAttendances.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all border border-white/20 shadow-sm disabled:opacity-50"
          >
            <Download className="w-4 h-4 text-amber-300" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={() => {
              setLoading(true);
              fetchAttendanceData();
            }}
            disabled={loading}
            className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all border border-white/20 shadow-sm disabled:opacity-50"
            title="Refresh Attendance Logs"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-amber-300' : ''}`} />
          </button>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs font-semibold flex items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={() => {
              setLoading(true);
              fetchAttendanceData();
            }}
            className="px-3 py-1 bg-red-600 text-white rounded-lg text-xs font-bold hover:bg-red-700 transition-colors"
          >
            Retry
          </button>
        </div>
      )}

      {/* 4 Stat Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Check-Ins */}
        <div className="bg-[#faf6ed] rounded-2xl border border-[#e8dbc5] p-5 shadow-sm flex items-center gap-4">
          <div className="w-13 h-13 rounded-2xl bg-[#500b11] text-white flex items-center justify-center shrink-0 shadow-md">
            <CheckCircle2 className="w-6 h-6 stroke-[2.2]" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500 block leading-tight">Total Check-Ins</span>
            <span className="text-2xl sm:text-3xl font-black text-slate-900 block mt-0.5">
              {totalLogs.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Timed-Out */}
        <div className="bg-[#faf6ed] rounded-2xl border border-[#e8dbc5] p-5 shadow-sm flex items-center gap-4">
          <div className="w-13 h-13 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-md">
            <Clock className="w-6 h-6 stroke-[2.2]" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500 block leading-tight">Completed Departure</span>
            <span className="text-2xl sm:text-3xl font-black text-emerald-800 block mt-0.5">
              {timedOutCount.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Pending Departure */}
        <div className="bg-[#faf6ed] rounded-2xl border border-[#e8dbc5] p-5 shadow-sm flex items-center gap-4">
          <div className="w-13 h-13 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-md">
            <Clock className="w-6 h-6 stroke-[2.2]" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500 block leading-tight">Pending Time-Out</span>
            <span className="text-2xl sm:text-3xl font-black text-amber-800 block mt-0.5">
              {pendingDepartureCount.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Monitored Activities */}
        <div className="bg-[#faf6ed] rounded-2xl border border-[#e8dbc5] p-5 shadow-sm flex items-center gap-4">
          <div className="w-13 h-13 rounded-2xl bg-[#500b11] text-white flex items-center justify-center shrink-0 shadow-md">
            <Calendar className="w-6 h-6 stroke-[2.2]" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500 block leading-tight">Monitored Events</span>
            <span className="text-2xl sm:text-3xl font-black text-slate-900 block mt-0.5">
              {events.length}
            </span>
          </div>
        </div>
      </div>

      {/* Filter and Search Controls */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          {/* Event Scope Tabs (All / Whole-School / Department) */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl text-xs font-semibold">
            {[
              { id: 'ALL', label: 'All Events' },
              { id: 'WHOLE', label: 'Whole-School Events' },
              { id: 'DEPARTMENT', label: 'Specific / Department Events' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setEventScope(tab.id as 'ALL' | 'WHOLE' | 'DEPARTMENT');
                  setSelectedEventId('ALL');
                }}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  eventScope === tab.id
                    ? 'bg-[#500b11] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Year Level & Specific Event Dropdowns */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 flex-1 sm:justify-end">
            <select
              value={selectedYearLevel}
              onChange={(e) => setSelectedYearLevel(e.target.value)}
              className="w-full sm:w-auto px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#500b11] text-slate-700 font-semibold"
              title="Filter by Year Level"
            >
              <option value="ALL">All Year Levels</option>
              <option value="1">1st Year</option>
              <option value="2">2nd Year</option>
              <option value="3">3rd Year</option>
              <option value="4">4th Year</option>
            </select>

            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="w-full sm:w-auto sm:min-w-[200px] sm:max-w-xs px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#500b11] text-slate-700 font-medium"
              title="Filter by Specific Event"
            >
              <option value="ALL">
                {eventScope === 'WHOLE'
                  ? 'All Whole-School Events'
                  : eventScope === 'DEPARTMENT'
                    ? 'All Department Events'
                    : 'All Events'}
              </option>
              {scopedEvents.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.department ? `[${ev.department}] ` : '[Whole] '}
                  {ev.title} ({new Date(ev.eventDate).toLocaleDateString()})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          {/* Status Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl text-xs font-semibold">
            <button
              onClick={() => setStatusFilter('ALL')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                statusFilter === 'ALL' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              All Check-Ins ({totalLogs})
            </button>
            <button
              onClick={() => setStatusFilter('TIMED_IN')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                statusFilter === 'TIMED_IN' ? 'bg-amber-500 text-white shadow-sm' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Time-In Only ({pendingDepartureCount})
            </button>
            <button
              onClick={() => setStatusFilter('TIMED_OUT')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                statusFilter === 'TIMED_OUT' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Timed Out ({timedOutCount})
            </button>
          </div>
        </div>

        {/* Search input */}
        <form onSubmit={handleSearchSubmit} className="relative w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by student name, student ID number, or course..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-20 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#500b11]"
          />
          <button
            type="submit"
            className="absolute right-1.5 top-1 px-3 py-1 bg-[#500b11] text-white text-[11px] font-bold rounded-lg hover:bg-[#6b0f17] transition-colors"
          >
            Search
          </button>
        </form>
      </div>

      {/* Attendance Logs Table */}
      <div className="bg-[#faf6ed] rounded-3xl border border-[#e8dbc5] overflow-hidden shadow-sm">
        <div className="bg-[#500b11] text-white px-6 py-4 flex items-center justify-between">
          <h3 className="font-bold text-sm tracking-wide flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-amber-300" />
            <span>Attendance Log Sheet</span>
          </h3>
          <span className="text-xs text-amber-200 font-semibold">
            Showing {filteredAttendances.length} records
          </span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center p-12">
            <RefreshCw className="w-8 h-8 animate-spin text-[#500b11]" />
          </div>
        ) : filteredAttendances.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <CheckCircle2 className="w-12 h-12 text-slate-300 mx-auto mb-3 stroke-1" />
            <h4 className="font-bold text-base text-slate-800">No Attendance Records</h4>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              No students have checked in for the selected filter yet. Students can scan the official event QR code using their phones.
            </p>
          </div>
        ) : (
          <>
          {/* Mobile Attendance Card List */}
          <div className="md:hidden divide-y divide-[#ebdcc8]">
            {filteredAttendances.map((item) => (
              <div key={item.id} className="p-4 space-y-2.5 bg-white/60">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-slate-900 truncate">{item.studentName}</div>
                    <div className="text-[11px] font-mono font-semibold text-slate-600">
                      {item.studentNumber} &bull; {item.course} ({item.yearLevel}-{item.section})
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-700 bg-white px-2 py-0.5 rounded border border-[#ebdcc8] shrink-0">
                    <QrCode className="w-3 h-3 text-[#500b11]" />
                    <span>{item.scannedByName}</span>
                  </span>
                </div>

                <div className="text-xs bg-[#faf6ed] px-2.5 py-1.5 rounded-lg border border-[#ebdcc8]">
                  <span className="font-bold text-slate-900 block truncate">{item.eventTitle}</span>
                  <span className="text-[10px] text-slate-500 block truncate">{item.eventVenue}</span>
                </div>

                <div className="grid grid-cols-2 gap-1.5 text-[10px] font-bold">
                  {item.sessionMode !== 'AFTERNOON' && (
                    <>
                      <div className={`px-2 py-1 rounded-md ${item.timeIn ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-400'}`}>
                        AM In: {item.timeIn ? new Date(item.timeIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                      </div>
                      <div className={`px-2 py-1 rounded-md ${item.timeOut ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-400'}`}>
                        AM Out: {item.timeOut ? new Date(item.timeOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                      </div>
                    </>
                  )}
                  {item.sessionMode !== 'MORNING' && (
                    <>
                      <div className={`px-2 py-1 rounded-md ${item.afternoonTimeIn ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-400'}`}>
                        PM In: {item.afternoonTimeIn ? new Date(item.afternoonTimeIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                      </div>
                      <div className={`px-2 py-1 rounded-md ${item.afternoonTimeOut ? 'bg-purple-100 text-purple-800' : 'bg-slate-100 text-slate-400'}`}>
                        PM Out: {item.afternoonTimeOut ? new Date(item.afternoonTimeOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                      </div>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#ebdcc8] bg-amber-50/50 text-slate-700 font-black uppercase tracking-wider text-[10px]">
                  <th className="py-3.5 px-4">Student</th>
                  <th className="py-3.5 px-4">Student ID</th>
                  <th className="py-3.5 px-4">Course & Year</th>
                  <th className="py-3.5 px-4">Event</th>
                  {showAmCols && <th className="py-3.5 px-2 text-center">AM In</th>}
                  {showAmCols && <th className="py-3.5 px-2 text-center">AM Out</th>}
                  {showPmCols && <th className="py-3.5 px-2 text-center">PM In</th>}
                  {showPmCols && <th className="py-3.5 px-2 text-center">PM Out</th>}
                  <th className="py-3.5 px-4">Verification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ebdcc8]">
                {filteredAttendances.map((item) => (
                  <tr key={item.id} className="hover:bg-white/60 transition-colors">
                    {/* Student */}
                    <td className="py-3 px-4 font-bold text-slate-900">
                      <div>{item.studentName}</div>
                      <div className="text-[10px] text-slate-500 font-normal">{item.studentEmail}</div>
                    </td>

                    {/* Student ID */}
                    <td className="py-3 px-4 font-mono font-semibold text-slate-800">
                      {item.studentNumber}
                    </td>

                    {/* Course & Year */}
                    <td className="py-3 px-4 text-slate-700">
                      <span className="font-semibold">{item.course}</span>
                      <span className="text-slate-500 block text-[10px]">
                        Year {item.yearLevel} - {item.section}
                      </span>
                    </td>

                    {/* Event */}
                    <td className="py-3 px-4">
                      <span className="font-bold text-slate-900 block truncate max-w-xs">
                        {item.eventTitle}
                      </span>
                      <span className="text-[10px] text-slate-500 block truncate max-w-xs">
                        {item.eventVenue}
                      </span>
                    </td>

                    {showAmCols && (
                      <>
                        {/* AM Time-In */}
                        <td className="py-3 px-2 text-center">
                          {item.timeIn ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                              {new Date(item.timeIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          ) : (
                            <span className="text-slate-400 font-mono text-[10px]">—</span>
                          )}
                        </td>

                        {/* AM Time-Out */}
                        <td className="py-3 px-2 text-center">
                          {item.timeOut ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 font-bold text-[10px]">
                              {new Date(item.timeOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          ) : (
                            <span className="text-slate-400 font-mono text-[10px]">—</span>
                          )}
                        </td>
                      </>
                    )}

                    {showPmCols && (
                      <>
                        {/* PM Time-In */}
                        <td className="py-3 px-2 text-center">
                          {item.afternoonTimeIn ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-800 font-bold text-[10px]">
                              {new Date(item.afternoonTimeIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          ) : (
                            <span className="text-slate-400 font-mono text-[10px]">—</span>
                          )}
                        </td>

                        {/* PM Time-Out */}
                        <td className="py-3 px-2 text-center">
                          {item.afternoonTimeOut ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-100 text-purple-800 font-bold text-[10px]">
                              {new Date(item.afternoonTimeOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          ) : (
                            <span className="text-slate-400 font-mono text-[10px]">—</span>
                          )}
                        </td>
                      </>
                    )}

                    {/* Verification Method */}
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 bg-white/80 px-2 py-0.5 rounded border border-[#ebdcc8]">
                        <QrCode className="w-3 h-3 text-[#500b11]" />
                        <span>{item.scannedByName}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      {/* Manual Check-In Modal if opened */}
      {manualCheckInEvent && (
        <ManualCheckInModal
          event={manualCheckInEvent}
          onClose={() => setManualCheckInEvent(null)}
          onAttendanceChanged={fetchAttendanceData}
        />
      )}
    </div>
  );
}
