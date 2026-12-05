'use client';

import { useState, useEffect, useRef } from 'react';
import {
  Search, X, CheckCircle2, AlertCircle, Clock, UserCheck, Sparkles,
  IdCard, ArrowDownToLine, ArrowUpFromLine, UserMinus, RotateCcw,
  Check, Filter
} from 'lucide-react';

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
  attendanceId: string | null;
}

interface ManualCheckInModalProps {
  event: {
    id: string;
    title: string;
    venue: string;
    eventDate: string;
    isMandatory: boolean;
  };
  onClose: () => void;
  onAttendanceChanged?: () => void;
}

export function ManualCheckInModal({ event, onClose, onAttendanceChanged }: ManualCheckInModalProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<StudentSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [activeChoiceMode, setActiveChoiceMode] = useState<'BOTH' | 'TIME_IN' | 'TIME_OUT'>('BOTH');
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' | null }>({
    text: '',
    type: null,
  });
  const [processingId, setProcessingId] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Auto-focus search input on mount
  useEffect(() => {
    searchInputRef.current?.focus();
  }, []);

  // Web Audio tone feedback
  const playSound = (isSuccess: boolean, isTimeOut: boolean = false) => {
    try {
      const audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      if (isSuccess) {
        // High pleasant ding for Time-In (880Hz), lower warm tone for Time-Out (659Hz)
        osc.frequency.setValueAtTime(isTimeOut ? 659 : 880, audioCtx.currentTime);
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

  const markStudentTimeIn = async (student: StudentSearchResult) => {
    setProcessingId(`${student.id}-in`);
    setStatusMessage({ text: '', type: null });

    try {
      const res = await fetch('/api/students/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: event.id,
          studentId: student.id,
          studentNumber: student.studentNumber,
          action: 'TIME_IN',
        }),
      });

      const data = await res.json();
      if (res.ok) {
        playSound(true, false);
        setStatusMessage({ text: data.message, type: 'success' });
        handleSearch(query);
        onAttendanceChanged?.();
      } else {
        playSound(false);
        setStatusMessage({ text: data.error || 'Failed to mark Time-In', type: 'error' });
      }
    } catch (err) {
      playSound(false);
      setStatusMessage({ text: 'Network error recording Time-In.', type: 'error' });
    } finally {
      setProcessingId(null);
    }
  };

  const markStudentTimeOut = async (student: StudentSearchResult) => {
    setProcessingId(`${student.id}-out`);
    setStatusMessage({ text: '', type: null });

    try {
      const res = await fetch('/api/students/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: event.id,
          studentId: student.id,
          studentNumber: student.studentNumber,
          action: 'TIME_OUT',
        }),
      });

      const data = await res.json();
      if (res.ok) {
        playSound(true, true);
        setStatusMessage({ text: data.message, type: 'success' });
        handleSearch(query);
        onAttendanceChanged?.();
      } else {
        playSound(false);
        setStatusMessage({ text: data.error || 'Failed to mark Time-Out', type: 'error' });
      }
    } catch (err) {
      playSound(false);
      setStatusMessage({ text: 'Network error recording Time-Out.', type: 'error' });
    } finally {
      setProcessingId(null);
    }
  };

  const handleUndoAttendance = async (student: StudentSearchResult) => {
    if (!confirm(`Clear all attendance records for ${student.fullName}?`)) return;
    setProcessingId(`${student.id}-del`);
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
      setProcessingId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl relative my-8 border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <span className="text-xs font-black uppercase tracking-widest text-indigo-600">
              Student Government Attendance Hub
            </span>
            <span className="text-slate-300">&bull;</span>
            <span className="text-xs font-semibold text-slate-500">ID Search & Identification</span>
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
            className={`mt-4 p-3.5 rounded-2xl border text-xs flex items-center gap-2.5 animate-in fade-in duration-150 ${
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

        {/* Mode Selector Tabs (Time-In vs Time-Out vs Both) */}
        <div className="mt-4 p-2 bg-slate-100 rounded-2xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 px-2 flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5" />
            <span>Target Action:</span>
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveChoiceMode('BOTH')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activeChoiceMode === 'BOTH'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Show Both Choices
            </button>
            <button
              type="button"
              onClick={() => setActiveChoiceMode('TIME_IN')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 ${
                activeChoiceMode === 'TIME_IN'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-emerald-800 hover:bg-emerald-50'
              }`}
            >
              <ArrowDownToLine className="w-3.5 h-3.5" />
              <span>Time-In Only</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveChoiceMode('TIME_OUT')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 ${
                activeChoiceMode === 'TIME_OUT'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-amber-800 hover:bg-amber-50'
              }`}
            >
              <ArrowUpFromLine className="w-3.5 h-3.5" />
              <span>Time-Out Only</span>
            </button>
          </div>
        </div>

        {/* Search Bar Input */}
        <div className="mt-4 space-y-1.5">
          <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
            Search Student ID Number or Name:
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="e.g. 2024-10023, 2026, or student name..."
              value={query}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full pl-10 pr-10 py-3 text-sm bg-slate-50 border-2 border-slate-200 rounded-2xl focus:bg-white focus:border-indigo-500 focus:outline-none font-medium transition-all"
            />
            {query && (
              <button
                type="button"
                onClick={() => handleSearch('')}
                className="absolute right-3 top-3 p-0.5 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <p className="text-[11px] text-slate-400">
            Identify any student instantly by searching their ID number, then choose whether to log their Time-In or Time-Out.
          </p>
        </div>

        {/* Search Results List */}
        <div className="mt-4 space-y-3 max-h-80 overflow-y-auto pr-1">
          {searching && (
            <div className="text-center py-8 text-xs text-slate-400">
              <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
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
              Type a student's ID number or name above to identify them and mark Time-In or Time-Out.
            </div>
          )}

          {!searching &&
            results.map((student) => {
              const isInProcessing = processingId === `${student.id}-in`;
              const isOutProcessing = processingId === `${student.id}-out`;
              const isDelProcessing = processingId === `${student.id}-del`;

              const hasTimeIn = Boolean(student.timeIn);
              const hasTimeOut = Boolean(student.timeOut);

              return (
                <div
                  key={student.id}
                  className={`p-4 rounded-2xl border transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${
                    hasTimeIn && hasTimeOut
                      ? 'bg-emerald-50/70 border-emerald-300'
                      : hasTimeIn
                      ? 'bg-indigo-50/60 border-indigo-200'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {/* Student Details & Live Status Badges */}
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-2xl font-black text-xs flex items-center justify-center shrink-0 ${
                        hasTimeIn && hasTimeOut
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : hasTimeIn
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {student.fullName.slice(0, 2).toUpperCase()}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold text-sm text-slate-900 leading-tight">
                          {student.fullName}
                        </span>
                        <span className="font-mono font-bold text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md border border-slate-200">
                          {student.studentNumber}
                        </span>
                      </div>

                      <div className="text-xs text-slate-500 mt-1 truncate">
                        <span>{student.course}</span> &bull; <span>Year {student.yearLevel}-{student.section}</span>
                      </div>

                      {/* Explicit Live Time Badges */}
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        {/* Time-In Badge */}
                        {hasTimeIn ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                            <ArrowDownToLine className="w-3.5 h-3.5 text-emerald-600" />
                            <span>In: {new Date(student.timeIn!).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-medium bg-slate-100 text-slate-500 border border-slate-200">
                            <span>⚪ No Time-In</span>
                          </span>
                        )}

                        {/* Time-Out Badge */}
                        {hasTimeOut ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-200">
                            <ArrowUpFromLine className="w-3.5 h-3.5 text-amber-600" />
                            <span>Out: {new Date(student.timeOut!).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-medium bg-slate-100 text-slate-500 border border-slate-200">
                            <span>⚪ No Time-Out</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* 🎯 EXPLICIT CHOICES: [ Mark Time-In ] & [ Mark Time-Out ] */}
                  <div className="flex flex-wrap items-center gap-2 self-stretch md:self-auto justify-end border-t md:border-t-0 pt-3 md:pt-0 border-slate-200">
                    {/* CHOICE 1: TIME-IN BUTTON */}
                    {(activeChoiceMode === 'BOTH' || activeChoiceMode === 'TIME_IN') && (
                      <button
                        type="button"
                        disabled={isInProcessing}
                        onClick={() => markStudentTimeIn(student)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 disabled:opacity-50 ${
                          hasTimeIn
                            ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-300'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        }`}
                        title={hasTimeIn ? 'Re-stamp Time-In arrival time' : 'Record Time-In arrival'}
                      >
                        <ArrowDownToLine className="w-3.5 h-3.5" />
                        <span>
                          {isInProcessing
                            ? 'Logging...'
                            : hasTimeIn
                            ? 'Update In'
                            : 'Mark Time-In'}
                        </span>
                      </button>
                    )}

                    {/* CHOICE 2: TIME-OUT BUTTON */}
                    {(activeChoiceMode === 'BOTH' || activeChoiceMode === 'TIME_OUT') && (
                      <button
                        type="button"
                        disabled={isOutProcessing}
                        onClick={() => markStudentTimeOut(student)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 disabled:opacity-50 ${
                          hasTimeOut
                            ? 'bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-300'
                            : 'bg-amber-600 hover:bg-amber-700 text-white'
                        }`}
                        title={hasTimeOut ? 'Re-stamp Time-Out departure time' : 'Record Time-Out departure'}
                      >
                        <ArrowUpFromLine className="w-3.5 h-3.5" />
                        <span>
                          {isOutProcessing
                            ? 'Logging...'
                            : hasTimeOut
                            ? 'Update Out'
                            : 'Mark Time-Out'}
                        </span>
                      </button>
                    )}

                    {/* Undo / Reset Button (only shown if student has records) */}
                    {student.isPresent && (
                      <button
                        type="button"
                        disabled={isDelProcessing}
                        onClick={() => handleUndoAttendance(student)}
                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors border border-transparent hover:border-rose-200"
                        title="Clear attendance records for this student"
                      >
                        <UserMinus className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
        </div>

        {/* Modal Footer */}
        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>Time-In = Arrival</span>
            <span className="text-slate-300">&bull;</span>
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            <span>Time-Out = Departure</span>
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
