'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  MessageSquare,
  Lightbulb,
  AlertTriangle,
  Star,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Trash2,
  Send,
  RefreshCw,
  AlertCircle,
  Eye,
  Calendar,
  User,
  ShieldCheck,
  ChevronDown,
} from 'lucide-react';

interface FeedbackItem {
  id: string;
  eventId: string;
  eventTitle: string;
  eventVenue: string;
  eventDate: string;
  type: 'SUGGESTION' | 'COMPLAINT';
  subject: string | null;
  message: string;
  rating: number | null;
  isAnonymous: boolean;
  status: 'PENDING' | 'REVIEWED' | 'RESOLVED';
  adminNote: string | null;
  createdAt: string;
  studentName: string;
  studentNumber: string;
  course: string;
  yearLevel: number | null;
  section: string;
}

interface Stats {
  total: number;
  suggestions: number;
  complaints: number;
  pending: number;
  resolved: number;
}

export default function OfficerComplaintsPage() {
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([]);
  const [stats, setStats] = useState<Stats>({
    total: 0,
    suggestions: 0,
    complaints: 0,
    pending: 0,
    resolved: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'SUGGESTION' | 'COMPLAINT'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'REVIEWED' | 'RESOLVED'>('ALL');
  const [eventFilter, setEventFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Selected for reply/admin note
  const [activeReplyId, setActiveReplyId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchFeedbacks = async () => {
    setError(null);
    try {
      const params = new URLSearchParams();
      if (typeFilter !== 'ALL') params.set('type', typeFilter);
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      if (eventFilter !== 'ALL') params.set('eventId', eventFilter);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());

      const res = await fetch(`/api/officer/feedback?${params.toString()}`);
      if (!res.ok) {
        throw new Error('Failed to load feedback records from server.');
      }
      const data = await res.json();
      setFeedbacks(data.feedbacks || []);
      if (data.stats) setStats(data.stats);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Network error loading suggestions and complaints.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeedbacks();
  }, [typeFilter, statusFilter, eventFilter]);

  // Handle Search on Submit or Debounced
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchFeedbacks();
  };

  // Unique events for dropdown
  const uniqueEvents = Array.from(
    new Map(feedbacks.map((f) => [f.eventId, { id: f.eventId, title: f.eventTitle }])).values()
  );

  const handleUpdateStatus = async (id: string, newStatus: 'PENDING' | 'REVIEWED' | 'RESOLVED') => {
    setActionLoading(true);
    try {
      const res = await fetch('/api/officer/feedback', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: newStatus }),
      });
      if (res.ok) {
        setFeedbacks((prev) =>
          prev.map((item) => (item.id === id ? { ...item, status: newStatus } : item))
        );
      }
    } catch (err) {
      console.error('Error updating status:', err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveReply = async (id: string) => {
    if (!replyText.trim()) return;
    setActionLoading(true);
    try {
      const res = await fetch('/api/officer/feedback', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          adminNote: replyText.trim(),
          status: 'REVIEWED',
        }),
      });
      if (res.ok) {
        setFeedbacks((prev) =>
          prev.map((item) =>
            item.id === id
              ? { ...item, adminNote: replyText.trim(), status: 'REVIEWED' }
              : item
          )
        );
        setActiveReplyId(null);
        setReplyText('');
      }
    } catch (err) {
      console.error('Error saving reply:', err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteFeedback = async (id: string) => {
    if (!confirm('Are you sure you want to delete this submission? This action cannot be undone.')) {
      return;
    }
    setActionLoading(true);
    try {
      const res = await fetch(`/api/officer/feedback?id=${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setFeedbacks((prev) => prev.filter((item) => item.id !== id));
      }
    } catch (err) {
      console.error('Error deleting feedback:', err);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-[#500b11] text-white rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 text-xs font-bold border border-amber-300/30 mb-2">
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Student Voice & Incident Desk</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Suggestions & Complaints
          </h1>
          <p className="text-xs sm:text-sm text-amber-100/90 mt-1">
            Review event evaluations, ideas, suggestions, and grievances submitted by students.
          </p>
        </div>

        <button
          onClick={() => {
            setLoading(true);
            fetchFeedbacks();
          }}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all border border-white/20 shadow-sm disabled:opacity-50 self-start md:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-amber-300' : ''}`} />
          <span>Refresh Records</span>
        </button>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs font-semibold flex items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={() => {
              setLoading(true);
              fetchFeedbacks();
            }}
            className="px-3 py-1 bg-red-600 text-white rounded-lg text-xs font-bold hover:bg-red-700 transition-colors"
          >
            Retry
          </button>
        </div>
      )}

      {/* 5 Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {/* Total */}
        <div className="bg-[#faf6ed] rounded-2xl border border-[#e8dbc5] p-4 shadow-sm flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#500b11] text-white flex items-center justify-center shrink-0">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-500 block">Total Submissions</span>
            <span className="text-xl font-black text-slate-900 block mt-0.5">{stats.total}</span>
          </div>
        </div>

        {/* Suggestions */}
        <div className="bg-[#faf6ed] rounded-2xl border border-[#e8dbc5] p-4 shadow-sm flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
            <Lightbulb className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-500 block">Suggestions</span>
            <span className="text-xl font-black text-amber-700 block mt-0.5">{stats.suggestions}</span>
          </div>
        </div>

        {/* Complaints */}
        <div className="bg-[#faf6ed] rounded-2xl border border-[#e8dbc5] p-4 shadow-sm flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-500 block">Complaints</span>
            <span className="text-xl font-black text-rose-700 block mt-0.5">{stats.complaints}</span>
          </div>
        </div>

        {/* Pending */}
        <div className="bg-[#faf6ed] rounded-2xl border border-[#e8dbc5] p-4 shadow-sm flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-500 block">Pending Review</span>
            <span className="text-xl font-black text-slate-900 block mt-0.5">{stats.pending}</span>
          </div>
        </div>

        {/* Resolved */}
        <div className="bg-[#faf6ed] rounded-2xl border border-[#e8dbc5] p-4 shadow-sm flex items-center gap-3 col-span-2 sm:col-span-1">
          <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-500 block">Resolved / Addressed</span>
            <span className="text-xl font-black text-emerald-700 block mt-0.5">{stats.resolved}</span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          {/* Category Pills */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl text-xs font-semibold overflow-x-auto">
            <button
              onClick={() => setTypeFilter('ALL')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                typeFilter === 'ALL' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              All Types
            </button>
            <button
              onClick={() => setTypeFilter('SUGGESTION')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                typeFilter === 'SUGGESTION'
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Suggestions ({stats.suggestions})</span>
            </button>
            <button
              onClick={() => setTypeFilter('COMPLAINT')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                typeFilter === 'COMPLAINT'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Complaints ({stats.complaints})</span>
            </button>
          </div>

          {/* Status Pills */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl text-xs font-semibold overflow-x-auto">
            <button
              onClick={() => setStatusFilter('ALL')}
              className={`px-2.5 py-1.5 rounded-lg transition-all ${
                statusFilter === 'ALL' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
              }`}
            >
              All Status
            </button>
            <button
              onClick={() => setStatusFilter('PENDING')}
              className={`px-2.5 py-1.5 rounded-lg transition-all ${
                statusFilter === 'PENDING' ? 'bg-amber-500 text-white shadow-sm' : 'text-slate-500'
              }`}
            >
              Pending
            </button>
            <button
              onClick={() => setStatusFilter('REVIEWED')}
              className={`px-2.5 py-1.5 rounded-lg transition-all ${
                statusFilter === 'REVIEWED' ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-500'
              }`}
            >
              Reviewed
            </button>
            <button
              onClick={() => setStatusFilter('RESOLVED')}
              className={`px-2.5 py-1.5 rounded-lg transition-all ${
                statusFilter === 'RESOLVED' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-500'
              }`}
            >
              Resolved
            </button>
          </div>
        </div>

        {/* Secondary row: Event Filter + Search Bar */}
        <div className="flex flex-col sm:flex-row gap-3 items-center">
          {/* Event Filter Dropdown */}
          <div className="relative w-full sm:w-64">
            <select
              value={eventFilter}
              onChange={(e) => setEventFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#500b11] text-slate-700 font-medium"
            >
              <option value="ALL">All Events</option>
              {uniqueEvents.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title}
                </option>
              ))}
            </select>
          </div>

          {/* Search Bar */}
          <form onSubmit={handleSearchSubmit} className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by student name, ID number, subject, or keywords..."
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
      </div>

      {/* Submissions List */}
      <div className="space-y-4">
        {loading ? (
          <div className="flex items-center justify-center p-12 bg-white rounded-3xl border border-slate-200">
            <RefreshCw className="w-8 h-8 animate-spin text-[#500b11]" />
          </div>
        ) : feedbacks.length === 0 ? (
          <div className="bg-[#faf6ed] rounded-3xl border border-[#e8dbc5] p-12 text-center text-slate-500">
            <MessageSquare className="w-12 h-12 text-slate-300 mx-auto mb-3 stroke-1" />
            <h3 className="font-bold text-base text-slate-800">No Submissions Found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              There are no suggestions or complaints matching your active filters. Students can submit feedback on their event presence page.
            </p>
          </div>
        ) : (
          feedbacks.map((item) => (
            <div
              key={item.id}
              className={`bg-[#faf6ed] rounded-2xl border p-5 sm:p-6 shadow-sm transition-all space-y-4 ${
                item.type === 'COMPLAINT'
                  ? 'border-red-200/80 hover:border-red-300'
                  : 'border-[#e8dbc5] hover:border-amber-300'
              }`}
            >
              {/* Header: Badges & Status */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {/* Type Badge */}
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-extrabold uppercase tracking-wider ${
                      item.type === 'SUGGESTION'
                        ? 'bg-amber-100 text-amber-900 border border-amber-200'
                        : 'bg-rose-100 text-rose-900 border border-rose-200'
                    }`}
                  >
                    {item.type === 'SUGGESTION' ? (
                      <Lightbulb className="w-3.5 h-3.5 text-amber-700" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-700" />
                    )}
                    <span>{item.type}</span>
                  </span>

                  {/* Event Title Badge */}
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-white border border-[#e8dbc5] text-slate-700">
                    <Calendar className="w-3.5 h-3.5 text-[#500b11]" />
                    <span>{item.eventTitle}</span>
                  </span>

                  {/* Rating if present */}
                  {item.rating && (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span>{item.rating}/5</span>
                    </span>
                  )}
                </div>

                {/* Right: Status Pill & Date */}
                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full ${
                      item.status === 'RESOLVED'
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        : item.status === 'REVIEWED'
                        ? 'bg-sky-100 text-sky-800 border border-sky-200'
                        : 'bg-amber-100 text-amber-800 border border-amber-200'
                    }`}
                  >
                    {item.status}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {new Date(item.createdAt).toLocaleDateString([], {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              </div>

              {/* Student Identification */}
              <div className="flex items-center gap-3 p-3 bg-white/70 rounded-xl border border-[#ebdcc8] text-xs">
                {item.isAnonymous ? (
                  <div className="flex items-center gap-2 text-slate-600 font-semibold">
                    <ShieldCheck className="w-4 h-4 text-emerald-700" />
                    <span>Submitted Anonymously (Student identity protected from public view)</span>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span className="font-bold text-slate-900 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-slate-500" />
                      {item.studentName}
                    </span>
                    <span className="text-slate-500 font-mono">ID: {item.studentNumber}</span>
                    <span className="text-slate-500">
                      {item.course} {item.yearLevel ? `Year ${item.yearLevel}` : ''} ({item.section})
                    </span>
                  </div>
                )}
              </div>

              {/* Feedback Body */}
              <div className="space-y-1.5">
                {item.subject && (
                  <h4 className="font-black text-sm sm:text-base text-slate-900">{item.subject}</h4>
                )}
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line bg-white/50 p-4 rounded-xl border border-[#ebdcc8]/60">
                  {item.message}
                </p>
              </div>

              {/* Existing Admin Note / Official Response */}
              {item.adminNote && (
                <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-black text-[#500b11] uppercase tracking-wider text-[11px] flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Official Officer Response:</span>
                    </span>
                  </div>
                  <p className="text-slate-700 leading-relaxed">{item.adminNote}</p>
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[#e8dbc5]">
                {/* Status action buttons */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() =>
                      handleUpdateStatus(
                        item.id,
                        item.status === 'RESOLVED' ? 'REVIEWED' : 'RESOLVED'
                      )
                    }
                    disabled={actionLoading}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      item.status === 'RESOLVED'
                        ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{item.status === 'RESOLVED' ? 'Reopen as Reviewed' : 'Mark as Resolved'}</span>
                  </button>

                  <button
                    onClick={() => {
                      if (activeReplyId === item.id) {
                        setActiveReplyId(null);
                      } else {
                        setActiveReplyId(item.id);
                        setReplyText(item.adminNote || '');
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#500b11] hover:bg-[#680f17] text-white shadow-sm transition-all"
                  >
                    <Send className="w-3.5 h-3.5 text-amber-300" />
                    <span>{item.adminNote ? 'Edit Response' : 'Add Response'}</span>
                  </button>
                </div>

                {/* Delete button */}
                <button
                  onClick={() => handleDeleteFeedback(item.id)}
                  disabled={actionLoading}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                  title="Delete feedback"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Inline Reply Box if active */}
              {activeReplyId === item.id && (
                <div className="mt-3 p-4 bg-white rounded-2xl border border-amber-300 shadow-sm space-y-3 animate-fadeIn">
                  <label className="block text-xs font-bold text-[#500b11] uppercase tracking-wider">
                    Write Official Response / Action Taken
                  </label>
                  <textarea
                    rows={3}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Enter the officer or committee response to this suggestion or complaint..."
                    className="w-full p-3 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#500b11] text-slate-800"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveReplyId(null)}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-100"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={actionLoading || !replyText.trim()}
                      onClick={() => handleSaveReply(item.id)}
                      className="px-4 py-1.5 rounded-xl text-xs font-bold bg-[#500b11] hover:bg-[#680f17] text-white flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5 text-amber-300" />
                      <span>Publish Response</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
