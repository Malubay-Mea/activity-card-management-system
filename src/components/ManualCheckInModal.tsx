'use client';

import { useState, useEffect, useRef } from 'react';
import {
  Search, X, CheckCircle2, AlertCircle, Clock, UserCheck, Sparkles,
  IdCard, ArrowDownToLine, ArrowUpFromLine, UserMinus, RotateCcw,
  Check, Filter, Sun, CloudSun
} from 'lucide-react';
import { getSlotWindowState } from '@/lib/event-time';

interface StudentSearchResult {
  id: string;
  studentNumber: string;
  fullName: string;
  email: string;
  course: string;
  yearLevel: number;
  section: string;
  isPresent: boolean;
  timeIn: string | null;
  timeOut: string | null;
  afternoonTimeIn: string | null;
  afternoonTimeOut: string | null;
  attendanceId: string | null;
}

interface ManualCheckInModalProps {
  event: {
    id: string;
    title: string;
    venue: string;
    department?: string | null;
    eventDate: string;
    isMandatory: boolean;
    scanOpenAt?: string | null;
    scanCloseAt?: string | null;
    timeOutOpenAt?: string | null;
    timeOutCloseAt?: string | null;
    afternoonInOpenAt?: string | null;
    afternoonInCloseAt?: string | null;
    afternoonOutOpenAt?: string | null;
    afternoonOutCloseAt?: string | null;
  };
  onClose: () => void;
  onAttendanceChanged?: () => void;
}

type ActionChoice = 'ALL_CHOICES' | 'TIME_IN' | 'TIME_OUT' | 'PM_TIME_IN' | 'PM_TIME_OUT' | 'ALL_PRESENT';

export function ManualCheckInModal({ event, onClose, onAttendanceChanged }: ManualCheckInModalProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<StudentSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [activeChoiceMode, setActiveChoiceMode] = useState<ActionChoice>('ALL_CHOICES');
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' | null }>({
    text: '',
    type: null,
  });
  const [processingKey, setProcessingKey] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const amInWin = getSlotWindowState(event.scanOpenAt, event.scanCloseAt);
  const amOutWin = getSlotWindowState(event.timeOutOpenAt, event.timeOutCloseAt);
  const pmInWin = getSlotWindowState(event.afternoonInOpenAt, event.afternoonInCloseAt);
  const pmOutWin = getSlotWindowState(event.afternoonOutOpenAt, event.afternoonOutCloseAt);
  const hasAnyAm = Boolean(event.scanOpenAt || event.scanCloseAt || event.timeOutOpenAt || event.timeOutCloseAt);
  const hasAnyPm = Boolean(
    event.afternoonInOpenAt || event.afternoonInCloseAt || event.afternoonOutOpenAt || event.afternoonOutCloseAt
  );
  const showAmSession = hasAnyAm || !hasAnyPm;
  const showPmSession = hasAnyPm || !hasAnyAm;
  const anyWindowOpen = amInWin.open || amOutWin.open || pmInWin.open || pmOutWin.open;

  // Auto-focus search input on mount
  useEffect(() => {
    searchInputRef.current?.focus();
  }, []);

  // Web Audio tone feedback
  const playSound = (isSuccess: boolean, toneType: 'in' | 'out' | 'all' = 'in') => {
    try {
      const audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      if (isSuccess) {
        const freq = toneType === 'in' ? 880 : toneType === 'out' ? 660 : 1046;
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.18);
        osc.start(audioCtx.currentTime);
        osc.stop(audioCtx.currentTime + 0.18);
      } else {
        osc.frequency.setValueAtTime(220, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.25);
        osc.start(audioCtx.currentTime);
        osc.stop(audioCtx.currentTime + 0.25);
      }
    } catch {}
  };

  const handleSearch = async (searchTerm: string) => {
    setQuery(searchTerm);
    if (!searchTerm.trim()) {
      setResults([]);
      return;
    }

    setSearching(true);
    try {
      const res = await fetch(
        `/api/students/search?query=${encodeURIComponent(searchTerm.trim())}&eventId=${event.id}`
      );
      if (res.ok) {
        const data = await res.json();
        setResults(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSearching(false);
    }
  };

  const markStudentAction = async (
    student: StudentSearchResult,
    action: 'TIME_IN' | 'TIME_OUT' | 'PM_TIME_IN' | 'PM_TIME_OUT' | 'ALL_PRESENT'
  ) => {
    const key = `${student.id}-${action}`;
    setProcessingKey(key);
    setStatusMessage({ text: '', type: null });

    try {
      const res = await fetch('/api/students/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: event.id,
          studentId: student.id,
          studentNumber: student.studentNumber,
          action,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        const tone = action.includes('IN') ? 'in' : action === 'ALL_PRESENT' ? 'all' : 'out';
        playSound(true, tone);
        setStatusMessage({ text: data.message, type: 'success' });
        handleSearch(query);
        onAttendanceChanged?.();
      } else {
        playSound(false);
        setStatusMessage({ text: data.error || 'Failed to record attendance', type: 'error' });
      }
    } catch {
      playSound(false);
      setStatusMessage({ text: 'Network error recording attendance.', type: 'error' });
    } finally {
      setProcessingKey(null);
    }
  };

  const handleUndoAttendance = async (student: StudentSearchResult) => {
    if (!confirm(`Clear all attendance records for ${student.fullName}?`)) return;
    setProcessingKey(`${student.id}-del`);
    try {
      const res = await fetch('/api/students/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: event.id,
          studentId: student.id,
          studentNumber: student.studentNumber,
          action: 'DELETE',
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setStatusMessage({ text: data.message, type: 'success' });
        handleSearch(query);
        onAttendanceChanged?.();
      }
    } catch {} finally {
      setProcessingKey(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl p-6 sm:p-8 max-w-3xl w-full shadow-2xl relative my-8 border border-slate-200 max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="pb-3 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-black uppercase tracking-widest text-[#500b11]">
              Student Government Attendance Hub
            </span>
            <span className="text-slate-300">&bull;</span>
            <span className="text-xs font-semibold text-slate-500">Morning & Afternoon Sessions</span>
          </div>
          <h2 className="text-xl font-black text-slate-900 mt-1">{event.title}</h2>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
            <span>{event.venue}</span>
            <span>&bull;</span>
            <span>{new Date(event.eventDate).toLocaleDateString()}</span>
            <span>&bull;</span>
            <span className="font-semibold text-slate-700">
              {event.isMandatory ? 'Mandatory' : 'Optional'}
            </span>
          </div>
        </div>

        {/* Status Notification Toast */}
        {statusMessage.text && (
          <div
            className={`mt-3 p-3 rounded-2xl border text-xs flex items-center gap-2.5 animate-in fade-in duration-150 shrink-0 ${
              statusMessage.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span className="font-bold flex-1">{statusMessage.text}</span>
            <button
              onClick={() => setStatusMessage({ text: '', type: null })}
              className="text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Mode Selector Filters */}
        <div className="mt-3 p-1.5 bg-slate-100 rounded-2xl flex flex-wrap items-center gap-1.5 text-xs font-semibold shrink-0">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 px-2 flex items-center gap-1">
            <Filter className="w-3 h-3" /> Filter:
          </span>
          <button
            type="button"
            onClick={() => setActiveChoiceMode('ALL_CHOICES')}
            className={`px-2.5 py-1 rounded-xl transition-all ${
              activeChoiceMode === 'ALL_CHOICES'
                ? 'bg-white text-slate-900 shadow-sm font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Buttons
          </button>
          {showAmSession && (
            <>
              <button
                type="button"
                onClick={() => setActiveChoiceMode('TIME_IN')}
                className={`px-2.5 py-1 rounded-xl transition-all ${
                  activeChoiceMode === 'TIME_IN'
                    ? 'bg-emerald-600 text-white shadow-sm font-bold'
                    : 'text-emerald-800 hover:bg-emerald-50'
                }`}
              >
                ☀️ AM In Only
              </button>
              <button
                type="button"
                onClick={() => setActiveChoiceMode('TIME_OUT')}
                className={`px-2.5 py-1 rounded-xl transition-all ${
                  activeChoiceMode === 'TIME_OUT'
                    ? 'bg-amber-600 text-white shadow-sm font-bold'
                    : 'text-amber-800 hover:bg-amber-50'
                }`}
              >
                ☀️ AM Out Only
              </button>
            </>
          )}
          {showPmSession && (
            <>
              <button
                type="button"
                onClick={() => setActiveChoiceMode('PM_TIME_IN')}
                className={`px-2.5 py-1 rounded-xl transition-all ${
                  activeChoiceMode === 'PM_TIME_IN'
                    ? 'bg-indigo-600 text-white shadow-sm font-bold'
                    : 'text-indigo-800 hover:bg-indigo-50'
                }`}
              >
                🌤️ PM In Only
              </button>
              <button
                type="button"
                onClick={() => setActiveChoiceMode('PM_TIME_OUT')}
                className={`px-2.5 py-1 rounded-xl transition-all ${
                  activeChoiceMode === 'PM_TIME_OUT'
                    ? 'bg-purple-600 text-white shadow-sm font-bold'
                    : 'text-purple-800 hover:bg-purple-50'
                }`}
              >
                🌤️ PM Out Only
              </button>
            </>
          )}
        </div>

        {/* Search Bar Input */}
        <div className="mt-3 space-y-1 shrink-0">
          <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
            Search Student ID Number or Name:
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="e.g. 2024-10023, 2026, or student name..."
              value={query}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full pl-10 pr-10 py-2.5 text-sm bg-slate-50 border-2 border-slate-200 rounded-2xl focus:bg-white focus:border-indigo-500 focus:outline-none font-medium transition-all"
            />
            {query && (
              <button
                type="button"
                onClick={() => handleSearch('')}
                className="absolute right-3 top-2.5 p-0.5 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Search Results List */}
        <div className="mt-3 space-y-3 overflow-y-auto pr-1 flex-1 min-h-[220px]">
          {searching && (
            <div className="text-center py-8 text-xs text-slate-400">
              <div className="w-6 h-6 border-2 border-[#500b11] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              Searching student roster...
            </div>
          )}

          {!searching && query && results.length === 0 && (
            <div className="text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              <IdCard className="w-8 h-8 text-slate-300 mx-auto mb-1.5" />
              <p className="text-xs font-semibold text-slate-600">No student found matching "{query}"</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Please verify the ID number and try again.</p>
            </div>
          )}

          {!searching && !query && (
            <div className="text-center py-8 text-slate-400 text-xs">
              Type a student's ID number or name above to identify them and mark AM or PM attendance.
            </div>
          )}

          {!searching &&
            results.map((student) => {
              const hasAmIn = Boolean(student.timeIn);
              const hasAmOut = Boolean(student.timeOut);
              const hasPmIn = Boolean(student.afternoonTimeIn);
              const hasPmOut = Boolean(student.afternoonTimeOut);
              const isAllPresent = hasAmIn && hasAmOut && hasPmIn && hasPmOut;

              const isDelProcessing = processingKey === `${student.id}-del`;
              const isAllProcessing = processingKey === `${student.id}-ALL_PRESENT`;

              return (
                <div
                  key={student.id}
                  className={`p-3.5 rounded-2xl border transition-all flex flex-col gap-3 ${
                    isAllPresent
                      ? 'bg-emerald-50/70 border-emerald-300'
                      : student.isPresent
                      ? 'bg-indigo-50/50 border-indigo-200'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {/* Top: Student Details & Live Badges */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl font-black text-xs flex items-center justify-center shrink-0 ${
                          isAllPresent
                            ? 'bg-emerald-600 text-white'
                            : student.isPresent
                            ? 'bg-[#500b11] text-amber-200'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {student.fullName.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-extrabold text-sm text-slate-900 leading-tight">
                            {student.fullName}
                          </span>
                          <span className="font-mono font-bold text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md border border-slate-200">
                            {student.studentNumber}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          <span>{student.course}</span> &bull; <span>Year {student.yearLevel}-{student.section}</span>
                        </div>
                      </div>
                    </div>

                    {/* Undo Attendance Button */}
                    {student.isPresent && (
                      <button
                        type="button"
                        disabled={isDelProcessing}
                        onClick={() => handleUndoAttendance(student)}
                        className="self-end sm:self-center p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors border border-transparent hover:border-rose-200 text-xs font-semibold flex items-center gap-1"
                        title="Clear attendance records for this student"
                      >
                        <UserMinus className="w-3.5 h-3.5" />
                        <span>Clear</span>
                      </button>
                    )}
                  </div>

                  {/* Middle: Session Badges */}
                  <div className={`grid gap-1.5 text-xs ${showAmSession && showPmSession ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2'}`}>
                    {showAmSession && (
                      <>
                        {/* AM In */}
                        <div className={`p-1.5 rounded-lg border flex flex-col ${
                          hasAmIn ? 'bg-emerald-50 border-emerald-300 text-emerald-900' : 'bg-slate-50 border-slate-200 text-slate-400'
                        }`}>
                          <span className="text-[9px] uppercase font-bold text-emerald-700">☀️ AM In</span>
                          <span className="font-mono font-bold text-[11px]">
                            {hasAmIn ? new Date(student.timeIn!).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                          </span>
                        </div>

                        {/* AM Out */}
                        <div className={`p-1.5 rounded-lg border flex flex-col ${
                          hasAmOut ? 'bg-amber-50 border-amber-300 text-amber-900' : 'bg-slate-50 border-slate-200 text-slate-400'
                        }`}>
                          <span className="text-[9px] uppercase font-bold text-amber-700">☀️ AM Out</span>
                          <span className="font-mono font-bold text-[11px]">
                            {hasAmOut ? new Date(student.timeOut!).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                          </span>
                        </div>
                      </>
                    )}

                    {showPmSession && (
                      <>
                        {/* PM In */}
                        <div className={`p-1.5 rounded-lg border flex flex-col ${
                          hasPmIn ? 'bg-indigo-50 border-indigo-300 text-indigo-900' : 'bg-slate-50 border-slate-200 text-slate-400'
                        }`}>
                          <span className="text-[9px] uppercase font-bold text-indigo-700">🌤️ PM In</span>
                          <span className="font-mono font-bold text-[11px]">
                            {hasPmIn ? new Date(student.afternoonTimeIn!).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                          </span>
                        </div>

                        {/* PM Out */}
                        <div className={`p-1.5 rounded-lg border flex flex-col ${
                          hasPmOut ? 'bg-purple-50 border-purple-300 text-purple-900' : 'bg-slate-50 border-slate-200 text-slate-400'
                        }`}>
                          <span className="text-[9px] uppercase font-bold text-purple-700">🌤️ PM Out</span>
                          <span className="font-mono font-bold text-[11px]">
                            {hasPmOut ? new Date(student.afternoonTimeOut!).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Bottom: Action Buttons */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                    {/* AM IN */}
                    {showAmSession && (activeChoiceMode === 'ALL_CHOICES' || activeChoiceMode === 'TIME_IN') && (
                      <button
                        type="button"
                        disabled={!amInWin.open || processingKey === `${student.id}-TIME_IN`}
                        onClick={() => markStudentAction(student, 'TIME_IN')}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all shadow-xs flex items-center gap-1 disabled:opacity-45 disabled:cursor-not-allowed ${
                          hasAmIn
                            ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-300'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        }`}
                        title={!amInWin.open ? amInWin.reason : 'Log Morning Time-In arrival'}
                      >
                        <ArrowDownToLine className="w-3 h-3" />
                        <span>
                          {!amInWin.open
                            ? `AM In (${amInWin.status === 'ENDED' ? 'Ended' : 'Not Open'})`
                            : hasAmIn
                              ? 'Update AM In'
                              : 'Mark AM In'}
                        </span>
                      </button>
                    )}

                    {/* AM OUT */}
                    {showAmSession && (activeChoiceMode === 'ALL_CHOICES' || activeChoiceMode === 'TIME_OUT') && (
                      <button
                        type="button"
                        disabled={!amOutWin.open || processingKey === `${student.id}-TIME_OUT`}
                        onClick={() => markStudentAction(student, 'TIME_OUT')}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all shadow-xs flex items-center gap-1 disabled:opacity-45 disabled:cursor-not-allowed ${
                          hasAmOut
                            ? 'bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-300'
                            : 'bg-amber-600 hover:bg-amber-700 text-white'
                        }`}
                        title={!amOutWin.open ? amOutWin.reason : 'Log Morning Time-Out lunch release'}
                      >
                        <ArrowUpFromLine className="w-3 h-3" />
                        <span>
                          {!amOutWin.open
                            ? `AM Out (${amOutWin.status === 'ENDED' ? 'Ended' : 'Not Open'})`
                            : hasAmOut
                              ? 'Update AM Out'
                              : 'Mark AM Out'}
                        </span>
                      </button>
                    )}

                    {/* PM IN */}
                    {showPmSession && (activeChoiceMode === 'ALL_CHOICES' || activeChoiceMode === 'PM_TIME_IN') && (
                      <button
                        type="button"
                        disabled={!pmInWin.open || processingKey === `${student.id}-PM_TIME_IN`}
                        onClick={() => markStudentAction(student, 'PM_TIME_IN')}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all shadow-xs flex items-center gap-1 disabled:opacity-45 disabled:cursor-not-allowed ${
                          hasPmIn
                            ? 'bg-indigo-50 text-indigo-900 hover:bg-indigo-100 border border-indigo-300'
                            : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                        }`}
                        title={!pmInWin.open ? pmInWin.reason : 'Log Afternoon Time-In return'}
                      >
                        <ArrowDownToLine className="w-3 h-3" />
                        <span>
                          {!pmInWin.open
                            ? `PM In (${pmInWin.status === 'ENDED' ? 'Ended' : 'Not Open'})`
                            : hasPmIn
                              ? 'Update PM In'
                              : 'Mark PM In'}
                        </span>
                      </button>
                    )}

                    {/* PM OUT */}
                    {showPmSession && (activeChoiceMode === 'ALL_CHOICES' || activeChoiceMode === 'PM_TIME_OUT') && (
                      <button
                        type="button"
                        disabled={!pmOutWin.open || processingKey === `${student.id}-PM_TIME_OUT`}
                        onClick={() => markStudentAction(student, 'PM_TIME_OUT')}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all shadow-xs flex items-center gap-1 disabled:opacity-45 disabled:cursor-not-allowed ${
                          hasPmOut
                            ? 'bg-purple-50 text-purple-900 hover:bg-purple-100 border border-purple-300'
                            : 'bg-purple-600 hover:bg-purple-700 text-white'
                        }`}
                        title={!pmOutWin.open ? pmOutWin.reason : 'Log Afternoon Time-Out dismissal'}
                      >
                        <ArrowUpFromLine className="w-3 h-3" />
                        <span>
                          {!pmOutWin.open
                            ? `PM Out (${pmOutWin.status === 'ENDED' ? 'Ended' : 'Not Open'})`
                            : hasPmOut
                              ? 'Update PM Out'
                              : 'Mark PM Out'}
                        </span>
                      </button>
                    )}

                    {/* ALL PRESENT */}
                    <button
                      type="button"
                      disabled={!anyWindowOpen || isAllProcessing}
                      onClick={() => markStudentAction(student, 'ALL_PRESENT')}
                      className={`ml-auto px-2.5 py-1 rounded-lg text-xs font-extrabold transition-all shadow-xs flex items-center gap-1 disabled:opacity-45 disabled:cursor-not-allowed ${
                        isAllPresent
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-[#500b11] hover:bg-[#680f17] text-white'
                      }`}
                      title={
                        !anyWindowOpen
                          ? 'No attendance session window is currently open'
                          : 'Mark all currently open sessions present'
                      }
                    >
                      <Sparkles className="w-3 h-3 text-amber-300" />
                      <span>{isAllPresent ? 'Full Day Present ✓' : 'Mark Open Sessions'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
        </div>

        {/* Modal Footer */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1 text-emerald-700 font-bold">🟢 AM In</span>
            <span className="text-slate-300">&bull;</span>
            <span className="flex items-center gap-1 text-amber-700 font-bold">🟡 AM Out</span>
            <span className="text-slate-300">&bull;</span>
            <span className="flex items-center gap-1 text-indigo-700 font-bold">🟢 PM In</span>
            <span className="text-slate-300">&bull;</span>
            <span className="flex items-center gap-1 text-purple-700 font-bold">🟡 PM Out</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl transition-all shadow-sm"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
