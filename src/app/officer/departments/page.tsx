'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Building2,
  Calendar,
  MessageSquare,
  Plus,
  MapPin,
  Clock,
  Users,
  X,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  Send,
  QrCode,
  Megaphone,
  Pin,
  Trash2,
  UserCheck,
  Printer,
  TimerIcon,
  Settings2,
  FileText,
  PlayCircle,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { SearchableSelect } from '@/components/SearchableSelect';
import { ManualCheckInModal } from '@/components/ManualCheckInModal';
import { EventReceiptModal } from '@/components/EventReceiptModal';
import {
  EventSessionSelector,
  EventSessionMode,
  DEFAULT_AM_TIMES,
  DEFAULT_PM_TIMES,
  detectEventSessionMode,
  buildSessionWindowPayloads,
} from '@/components/dashboard/officer/EventSessionSelector';
import { DEFAULT_DEPARTMENTS } from '@/lib/departments-constants';
import { isEventTimeExpired } from '@/lib/event-time';

function combineDateTime(dateStr: string, timeStr: string): string | null {
  if (!dateStr || !timeStr) return null;
  const trimmed = timeStr.trim();
  if (!trimmed) return null;
  const [hh, mm] = trimmed.split(':');
  if (!hh || !mm) return null;
  const d = new Date(`${dateStr}T${hh.padStart(2, '0')}:${mm.padStart(2, '0')}:00`);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

function extractTime(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

interface DeptEvent {
  id: string;
  title: string;
  description: string | null;
  venue: string;
  academicTerm?: string;
  department: string | null;
  eventDate: string;
  startTime: string;
  endTime: string;
  isMandatory: boolean;
  status: string;
  qrToken: string;
  scanOpenAt: string | null;
  scanCloseAt: string | null;
  timeOutOpenAt: string | null;
  timeOutCloseAt: string | null;
  afternoonInOpenAt: string | null;
  afternoonInCloseAt: string | null;
  afternoonOutOpenAt: string | null;
  afternoonOutCloseAt: string | null;
  attendeeCount: number;
  totalStudents?: number;
  turnoutRate?: number;
}

interface DeptFeedback {
  id: string;
  eventId: string;
  eventTitle: string;
  type: string;
  subject: string | null;
  message: string;
  rating: number | null;
  isAnonymous: boolean;
  status: string;
  adminNote: string | null;
  createdAt: string;
  studentName: string;
  studentNumber: string;
  course: string;
}

interface DeptAnnouncement {
  id: string;
  title: string;
  content: string;
  category: string;
  department: string | null;
  isPinned: boolean;
  createdAt: string;
  author: {
    name: string;
    role: string;
  };
}

export default function OfficerDepartmentsPage() {
  const [departments, setDepartments] = useState<string[]>(DEFAULT_DEPARTMENTS);
  const [selectedDepartment, setSelectedDepartment] = useState<string>(DEFAULT_DEPARTMENTS[0]);
  const [activeTab, setActiveTab] = useState<'EVENTS' | 'ANNOUNCEMENTS' | 'FEEDBACK'>('EVENTS');

  const [events, setEvents] = useState<DeptEvent[]>([]);
  const [announcements, setAnnouncements] = useState<DeptAnnouncement[]>([]);
  const [feedbacks, setFeedbacks] = useState<DeptFeedback[]>([]);
  const [loading, setLoading] = useState(true);

  // Create Event Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [eventForm, setEventForm] = useState({
    title: '',
    description: '',
    venue: '',
    eventDate: new Date().toISOString().slice(0, 10),
    startTime: '08:00 AM',
    endTime: '05:00 PM',
    isMandatory: true,
    sessionMode: 'BOTH' as EventSessionMode,
    ...DEFAULT_AM_TIMES,
    ...DEFAULT_PM_TIMES,
  });

  // Manual Check-In, QR, Receipt & Update Event Modals
  const [manualCheckInEvent, setManualCheckInEvent] = useState<DeptEvent | null>(null);
  const [qrModalEvent, setQrModalEvent] = useState<DeptEvent | null>(null);
  const [selectedReceiptEventId, setSelectedReceiptEventId] = useState<string | null>(null);
  const [editEvent, setEditEvent] = useState<DeptEvent | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    venue: '',
    eventDate: '',
    startTime: '',
    endTime: '',
    isMandatory: true,
    sessionMode: 'BOTH' as EventSessionMode,
    timeInOpen: '',
    timeInClose: '',
    timeOutOpen: '',
    timeOutClose: '',
    pmTimeInOpen: '',
    pmTimeInClose: '',
    pmTimeOutOpen: '',
    pmTimeOutClose: '',
  });

  // Feedback reply state
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savingFeedbackId, setSavingFeedbackId] = useState<string | null>(null);

  // Create Announcement Modal
  const [showAnnouncementModal, setShowAnnouncementModal] = useState(false);
  const [postingAnnouncement, setPostingAnnouncement] = useState(false);
  const [announcementError, setAnnouncementError] = useState('');
  const [announcementForm, setAnnouncementForm] = useState({
    title: '',
    content: '',
    category: 'GENERAL',
    isPinned: false,
  });

  // Load departments list and default to officer's own department if it matches
  useEffect(() => {
    Promise.all([
      fetch('/api/departments').then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch('/api/auth/me').then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]).then(([deptData, meData]) => {
      const list: string[] =
        Array.isArray(deptData?.departments) && deptData.departments.length > 0
          ? deptData.departments
          : DEFAULT_DEPARTMENTS;
      setDepartments(list);

      const officerDept = meData?.user?.officerProfile?.department;
      if (officerDept) {
        const match = list.find((d) => d.toLowerCase() === officerDept.toLowerCase());
        if (match) {
          setSelectedDepartment(match);
          return;
        }
      }
      setSelectedDepartment(list[0]);
    });
  }, []);

  const fetchDepartmentData = useCallback(async () => {
    setLoading(true);
    try {
      const encoded = encodeURIComponent(selectedDepartment);
      const [eventsRes, announcementsRes, feedbackRes] = await Promise.all([
        fetch(`/api/events?department=${encoded}`),
        fetch(`/api/announcements?department=${encoded}`),
        fetch(`/api/officer/feedback?department=${encoded}`),
      ]);

      if (eventsRes.ok) {
        const evData = await eventsRes.json();
        setEvents(Array.isArray(evData) ? evData : []);
      }
      if (announcementsRes.ok) {
        const annData = await announcementsRes.json();
        setAnnouncements(annData.announcements || []);
      }
      if (feedbackRes.ok) {
        const fbData = await feedbackRes.json();
        const list: DeptFeedback[] = fbData.feedbacks || [];
        setFeedbacks(list);
        const drafts: Record<string, string> = {};
        list.forEach((f) => {
          drafts[f.id] = f.adminNote || '';
        });
        setNoteDrafts(drafts);
      }
    } catch (err) {
      console.error('Failed to load department workspace:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedDepartment]);

  useEffect(() => {
    fetchDepartmentData();
  }, [fetchDepartmentData]);

  const openEditEvent = (ev: DeptEvent) => {
    setEditEvent(ev);
    setEditForm({
      title: ev.title || '',
      description: ev.description || '',
      venue: ev.venue || '',
      eventDate: ev.eventDate ? new Date(ev.eventDate).toISOString().split('T')[0] : '',
      startTime: ev.startTime || '',
      endTime: ev.endTime || '',
      isMandatory: Boolean(ev.isMandatory),
      sessionMode: detectEventSessionMode(ev),
      timeInOpen: extractTime(ev.scanOpenAt),
      timeInClose: extractTime(ev.scanCloseAt),
      timeOutOpen: extractTime(ev.timeOutOpenAt),
      timeOutClose: extractTime(ev.timeOutCloseAt),
      pmTimeInOpen: extractTime(ev.afternoonInOpenAt),
      pmTimeInClose: extractTime(ev.afternoonInCloseAt),
      pmTimeOutOpen: extractTime(ev.afternoonOutOpenAt),
      pmTimeOutClose: extractTime(ev.afternoonOutCloseAt),
    });
  };

  const handleDeptCreateSessionModeChange = (mode: EventSessionMode) => {
    const startTime = mode === 'AFTERNOON' ? '01:00 PM' : '08:00 AM';
    const endTime = mode === 'MORNING' ? '12:00 PM' : '05:00 PM';
    setEventForm((prev) => ({
      ...prev,
      sessionMode: mode,
      startTime,
      endTime,
      timeInOpen: prev.timeInOpen || DEFAULT_AM_TIMES.timeInOpen,
      timeInClose: prev.timeInClose || DEFAULT_AM_TIMES.timeInClose,
      timeOutOpen: prev.timeOutOpen || DEFAULT_AM_TIMES.timeOutOpen,
      timeOutClose: prev.timeOutClose || DEFAULT_AM_TIMES.timeOutClose,
      pmTimeInOpen: prev.pmTimeInOpen || DEFAULT_PM_TIMES.pmTimeInOpen,
      pmTimeInClose: prev.pmTimeInClose || DEFAULT_PM_TIMES.pmTimeInClose,
      pmTimeOutOpen: prev.pmTimeOutOpen || DEFAULT_PM_TIMES.pmTimeOutOpen,
      pmTimeOutClose: prev.pmTimeOutClose || DEFAULT_PM_TIMES.pmTimeOutClose,
    }));
  };

  const handleDeptEditSessionModeChange = (mode: EventSessionMode) => {
    setEditForm((prev) => ({
      ...prev,
      sessionMode: mode,
      timeInOpen: prev.timeInOpen || DEFAULT_AM_TIMES.timeInOpen,
      timeInClose: prev.timeInClose || DEFAULT_AM_TIMES.timeInClose,
      timeOutOpen: prev.timeOutOpen || DEFAULT_AM_TIMES.timeOutOpen,
      timeOutClose: prev.timeOutClose || DEFAULT_AM_TIMES.timeOutClose,
      pmTimeInOpen: prev.pmTimeInOpen || DEFAULT_PM_TIMES.pmTimeInOpen,
      pmTimeInClose: prev.pmTimeInClose || DEFAULT_PM_TIMES.pmTimeInClose,
      pmTimeOutOpen: prev.pmTimeOutOpen || DEFAULT_PM_TIMES.pmTimeOutOpen,
      pmTimeOutClose: prev.pmTimeOutClose || DEFAULT_PM_TIMES.pmTimeOutClose,
    }));
  };

  const handleSaveEdit = async () => {
    if (!editEvent) return;
    if (!editForm.title.trim() || !editForm.venue.trim() || !editForm.eventDate) {
      alert('Please provide event title, venue, and date.');
      return;
    }
    setSavingEdit(true);
    try {
      const evDateStr = editForm.eventDate;
      const res = await fetch(`/api/events/${editEvent.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editForm.title.trim(),
          description: editForm.description,
          venue: editForm.venue.trim(),
          eventDate: editForm.eventDate,
          startTime: editForm.startTime,
          endTime: editForm.endTime,
          isMandatory: editForm.isMandatory,
          ...buildSessionWindowPayloads(editForm.sessionMode, evDateStr, editForm, combineDateTime),
        }),
      });
      if (res.ok) {
        setEditEvent(null);
        fetchDepartmentData();
      } else {
        alert('Failed to update event');
      }
    } catch {
      alert('Network error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleMarkDone = async (ev: DeptEvent) => {
    const confirmed = window.confirm(
      `Mark "${ev.title}" as DONE?\n\nOnce marked DONE, students can include this event in their Activity Card / Clearance.`
    );
    if (!confirmed) return;
    try {
      const res = await fetch(`/api/events/${ev.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'DONE' }),
      });
      if (res.ok) fetchDepartmentData();
    } catch {
      /* no-op */
    }
  };

  const handleMarkActive = async (ev: DeptEvent) => {
    try {
      const res = await fetch(`/api/events/${ev.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'ACTIVE' }),
      });
      if (res.ok) fetchDepartmentData();
    } catch {
      /* no-op */
    }
  };

  const handleDeleteEvent = async (id: string, title: string) => {
    const confirmed = window.confirm(`Delete "${title}"?`);
    if (!confirmed) return;
    try {
      const res = await fetch(`/api/events/${id}`, { method: 'DELETE' });
      if (res.ok) fetchDepartmentData();
      else {
        const d = await res.json();
        alert(d.error || 'Failed to delete');
      }
    } catch {
      alert('Network error');
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');

    if (!eventForm.title.trim() || !eventForm.venue.trim() || !eventForm.eventDate) {
      setCreateError('Title, venue, and date are required.');
      return;
    }

    setCreating(true);
    try {
      const res = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: eventForm.title.trim(),
          description: eventForm.description.trim(),
          venue: eventForm.venue.trim(),
          eventDate: eventForm.eventDate,
          startTime: eventForm.startTime,
          endTime: eventForm.endTime,
          isMandatory: eventForm.isMandatory,
          department: selectedDepartment,
          ...buildSessionWindowPayloads(eventForm.sessionMode, eventForm.eventDate, eventForm, combineDateTime),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCreateError(data.error || 'Failed to create event.');
        return;
      }
      setShowCreateModal(false);
      setEventForm({
        title: '',
        description: '',
        venue: '',
        eventDate: new Date().toISOString().slice(0, 10),
        startTime: '08:00 AM',
        endTime: '05:00 PM',
        isMandatory: true,
        sessionMode: 'BOTH',
        ...DEFAULT_AM_TIMES,
        ...DEFAULT_PM_TIMES,
      });
      fetchDepartmentData();
    } catch {
      setCreateError('Network error while creating event.');
    } finally {
      setCreating(false);
    }
  };

  const handleUpdateFeedback = async (id: string, status: string) => {
    setSavingFeedbackId(id);
    try {
      const res = await fetch('/api/officer/feedback', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          status,
          adminNote: noteDrafts[id] ?? '',
        }),
      });
      if (res.ok) {
        fetchDepartmentData();
      }
    } catch (err) {
      console.error('Failed to update feedback:', err);
    } finally {
      setSavingFeedbackId(null);
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setAnnouncementError('');

    if (!announcementForm.title.trim() || !announcementForm.content.trim()) {
      setAnnouncementError('Title and content are required.');
      return;
    }

    setPostingAnnouncement(true);
    try {
      const res = await fetch('/api/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...announcementForm,
          title: announcementForm.title.trim(),
          content: announcementForm.content.trim(),
          department: selectedDepartment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAnnouncementError(data.error || 'Failed to publish announcement.');
        return;
      }
      setShowAnnouncementModal(false);
      setAnnouncementForm({
        title: '',
        content: '',
        category: 'GENERAL',
        isPinned: false,
      });
      fetchDepartmentData();
    } catch {
      setAnnouncementError('Network error while publishing announcement.');
    } finally {
      setPostingAnnouncement(false);
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    try {
      const res = await fetch(`/api/announcements?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        fetchDepartmentData();
      }
    } catch (err) {
      console.error('Failed to delete announcement:', err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Department Selector */}
      <div className="bg-[#faf6ed] rounded-3xl border border-[#e8dbc5] p-4 sm:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#500b11]">
              <Building2 className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Department Workspace</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 mt-1 break-words">
              {selectedDepartment}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Create events, post announcements, and review suggestions &amp; complaints for this department.
            </p>
          </div>

          <div className="w-full lg:w-80">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#500c14] mb-1">
              Choose Department
            </label>
            <SearchableSelect
              options={departments}
              value={selectedDepartment}
              onChange={setSelectedDepartment}
              placeholder="Select department..."
              searchPlaceholder="Search department..."
              icon={<Building2 className="w-4 h-4" />}
            />
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 mt-5 pt-4 border-t border-[#e8dbc5]">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('EVENTS')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                activeTab === 'EVENTS'
                  ? 'bg-[#500b11] text-white shadow-sm'
                  : 'bg-white text-slate-700 border border-[#d8c5b0] hover:bg-amber-50'
              }`}
            >
              <Calendar className="w-4 h-4" />
              <span>Activities ({events.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ANNOUNCEMENTS')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                activeTab === 'ANNOUNCEMENTS'
                  ? 'bg-[#500b11] text-white shadow-sm'
                  : 'bg-white text-slate-700 border border-[#d8c5b0] hover:bg-amber-50'
              }`}
            >
              <Megaphone className="w-4 h-4" />
              <span>Announcements ({announcements.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('FEEDBACK')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                activeTab === 'FEEDBACK'
                  ? 'bg-[#500b11] text-white shadow-sm'
                  : 'bg-white text-slate-700 border border-[#d8c5b0] hover:bg-amber-50'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>Suggestions &amp; Complaints ({feedbacks.length})</span>
            </button>
          </div>

          {activeTab === 'EVENTS' && (
            <button
              type="button"
              onClick={() => {
                setCreateError('');
                setShowCreateModal(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs sm:text-sm font-bold shadow-sm transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Create Department Event</span>
            </button>
          )}

          {activeTab === 'ANNOUNCEMENTS' && (
            <button
              type="button"
              onClick={() => {
                setAnnouncementError('');
                setShowAnnouncementModal(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs sm:text-sm font-bold shadow-sm transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Post Announcement</span>
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          Loading {selectedDepartment} workspace...
        </div>
      ) : activeTab === 'EVENTS' ? (
        events.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center">
            <Calendar className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-700">
              No events created for {selectedDepartment} yet.
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Click &ldquo;Create Department Event&rdquo; above to add one.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between hover:border-slate-300 transition-all"
              >
                <div>
                  {/* Top badges */}
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {ev.academicTerm || '1st Sem 2026-2027'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {ev.isMandatory ? (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-rose-100 text-rose-700">
                          Mandatory
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-slate-100 text-slate-600">
                          Optional
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase ${
                          ev.status === 'ACTIVE'
                            ? 'bg-emerald-100 text-emerald-800'
                            : ev.status === 'DONE'
                            ? 'bg-indigo-100 text-indigo-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {ev.status}
                      </span>
                    </div>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 leading-snug">{ev.title}</h3>
                  {ev.description && (
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{ev.description}</p>
                  )}

                  <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{ev.venue}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{new Date(ev.eventDate).toLocaleDateString()}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>
                        {ev.startTime} – {ev.endTime}
                      </span>
                    </div>
                    {ev.scanOpenAt && (
                      <div className="flex items-center gap-2">
                        <TimerIcon className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <span className="text-emerald-700 font-medium">
                          AM In: {new Date(ev.scanOpenAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} –{' '}
                          {ev.scanCloseAt
                            ? new Date(ev.scanCloseAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                            : 'Open'}
                        </span>
                      </div>
                    )}
                    {ev.timeOutOpenAt && (
                      <div className="flex items-center gap-2">
                        <TimerIcon className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <span className="text-amber-700 font-medium">
                          AM Out: {new Date(ev.timeOutOpenAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} –{' '}
                          {ev.timeOutCloseAt
                            ? new Date(ev.timeOutCloseAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                            : 'Open'}
                        </span>
                      </div>
                    )}
                    {ev.afternoonInOpenAt && (
                      <div className="flex items-center gap-2">
                        <TimerIcon className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                        <span className="text-indigo-700 font-medium">
                          PM In: {new Date(ev.afternoonInOpenAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} –{' '}
                          {ev.afternoonInCloseAt
                            ? new Date(ev.afternoonInCloseAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                            : 'Open'}
                        </span>
                      </div>
                    )}
                    {ev.afternoonOutOpenAt && (
                      <div className="flex items-center gap-2">
                        <TimerIcon className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                        <span className="text-purple-700 font-medium">
                          PM Out: {new Date(ev.afternoonOutOpenAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} –{' '}
                          {ev.afternoonOutCloseAt
                            ? new Date(ev.afternoonOutCloseAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                            : 'Open'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 space-y-3">
                  {/* Turnout bar */}
                  <div className="flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-slate-800">
                        {ev.attendeeCount} / {ev.totalStudents ?? ev.attendeeCount}
                      </span>
                      <span className="text-[10px] text-slate-400 block">
                        Turnout ({ev.turnoutRate ?? 0}%)
                      </span>
                    </div>
                    <div className="w-24 bg-slate-100 rounded-full h-1.5">
                      <div
                        className="bg-indigo-600 h-1.5 rounded-full"
                        style={{ width: `${ev.turnoutRate ?? 0}%` }}
                      />
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="grid grid-cols-2 gap-1.5">
                    {/* 1. Mark Present by Student ID */}
                    {(() => {
                      const expired = isEventTimeExpired({
                        status: ev.status,
                        eventDate: new Date(ev.eventDate),
                        endTime: ev.endTime,
                      });
                      return (
                        <button
                          type="button"
                          onClick={() => setManualCheckInEvent(ev)}
                          disabled={expired}
                          className="col-span-2 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center justify-center gap-1.5"
                          title={
                            expired
                              ? 'Event time has ended — marking present is closed'
                              : 'Search student by ID number or name and mark present'
                          }
                        >
                          <UserCheck className="w-4 h-4" />
                          <span>{expired ? 'Event Time Ended' : 'Mark Present by Student ID'}</span>
                        </button>
                      );
                    })()}

                    {/* 2. Event QR */}
                    <button
                      type="button"
                      onClick={() => setQrModalEvent(ev)}
                      className="py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>Event QR</span>
                    </button>

                    {/* 3. Update Event */}
                    <button
                      type="button"
                      onClick={() => openEditEvent(ev)}
                      disabled={ev.status === 'DONE'}
                      className="py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold rounded-lg border border-amber-200 transition-all flex items-center justify-center gap-1 disabled:opacity-40"
                      title="Update event details and scan windows"
                    >
                      <Settings2 className="w-3.5 h-3.5" />
                      <span>Update Event</span>
                    </button>

                    {/* 4. Mark Done / Reopen */}
                    {ev.status !== 'DONE' ? (
                      <button
                        type="button"
                        onClick={() => handleMarkDone(ev)}
                        className="py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-all flex items-center justify-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Mark Done</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleMarkActive(ev)}
                        className="py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg border border-slate-200 transition-all flex items-center justify-center gap-1"
                      >
                        <PlayCircle className="w-3.5 h-3.5" />
                        <span>Reopen</span>
                      </button>
                    )}

                    {/* 5. Receipt */}
                    <button
                      type="button"
                      onClick={() => setSelectedReceiptEventId(ev.id)}
                      className="py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg border border-slate-200 transition-all flex items-center justify-center gap-1"
                    >
                      <FileText className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Receipt</span>
                    </button>

                    {/* 6. Delete */}
                    <button
                      type="button"
                      onClick={() => handleDeleteEvent(ev.id, ev.title)}
                      className="col-span-2 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded-lg border border-rose-200 transition-all flex items-center justify-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Event</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : activeTab === 'ANNOUNCEMENTS' ? (
        announcements.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center">
            <Megaphone className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-700">
              No announcements posted for {selectedDepartment} yet.
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Click &ldquo;Post Announcement&rdquo; above to publish one.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {announcements.map((ann) => (
              <div
                key={ann.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {ann.isPinned && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 uppercase">
                        <Pin className="w-3 h-3" />
                        Pinned
                      </span>
                    )}
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 uppercase">
                      {ann.category}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {new Date(ann.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteAnnouncement(ann.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    title="Delete announcement"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <h3 className="text-base font-bold text-slate-900">{ann.title}</h3>
                <p className="text-xs sm:text-sm text-slate-700 whitespace-pre-line">{ann.content}</p>
                <p className="text-[11px] text-slate-400">
                  Posted by {ann.author?.name || 'Officer'}
                </p>
              </div>
            ))}
          </div>
        )
      ) : feedbacks.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center">
          <MessageSquare className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-700">
            No suggestions or complaints for {selectedDepartment} yet.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {feedbacks.map((fb) => (
            <div
              key={fb.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      fb.type === 'COMPLAINT'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {fb.type === 'COMPLAINT' ? (
                      <AlertTriangle className="w-3 h-3" />
                    ) : (
                      <Lightbulb className="w-3 h-3" />
                    )}
                    {fb.type}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    {fb.eventTitle}
                  </span>
                </div>
                <span className="text-[11px] text-slate-400">
                  {new Date(fb.createdAt).toLocaleString()}
                </span>
              </div>

              <div>
                {fb.subject && (
                  <h4 className="text-sm font-bold text-slate-900">{fb.subject}</h4>
                )}
                <p className="text-xs sm:text-sm text-slate-700 mt-1">{fb.message}</p>
                <p className="text-[11px] text-slate-500 mt-2">
                  From:{' '}
                  <span className="font-semibold">
                    {fb.isAnonymous ? 'Anonymous Student' : `${fb.studentName} (${fb.studentNumber})`}
                  </span>{' '}
                  &bull; {fb.course}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={noteDrafts[fb.id] ?? ''}
                  onChange={(e) =>
                    setNoteDrafts((prev) => ({ ...prev, [fb.id]: e.target.value }))
                  }
                  placeholder="Write an officer note / response..."
                  className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#500b11]"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={savingFeedbackId === fb.id}
                    onClick={() => handleUpdateFeedback(fb.id, 'REVIEWED')}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Mark Reviewed
                  </button>
                  <button
                    type="button"
                    disabled={savingFeedbackId === fb.id}
                    onClick={() => handleUpdateFeedback(fb.id, 'RESOLVED')}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Resolve
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Department Event Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowCreateModal(false)}
        >
          <div
            className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-slate-200 relative max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-base font-black text-[#500b11]">
              Create Event for {selectedDepartment}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              This event will be tagged under {selectedDepartment}.
            </p>

            {createError && (
              <div className="mt-3 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateEvent} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Event Title *
                </label>
                <input
                  type="text"
                  required
                  value={eventForm.title}
                  onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                  placeholder="e.g. Department General Assembly"
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#500b11]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Venue *
                </label>
                <input
                  type="text"
                  required
                  value={eventForm.venue}
                  onChange={(e) => setEventForm({ ...eventForm, venue: e.target.value })}
                  placeholder="e.g. TCC Gymnasium"
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#500b11]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Event Date *
                </label>
                <input
                  type="date"
                  required
                  value={eventForm.eventDate}
                  onChange={(e) => setEventForm({ ...eventForm, eventDate: e.target.value })}
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#500b11]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Start Time
                  </label>
                  <input
                    type="text"
                    value={eventForm.startTime}
                    onChange={(e) => setEventForm({ ...eventForm, startTime: e.target.value })}
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#500b11]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    End Time
                  </label>
                  <input
                    type="text"
                    value={eventForm.endTime}
                    onChange={(e) => setEventForm({ ...eventForm, endTime: e.target.value })}
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#500b11]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={eventForm.description}
                  onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                  placeholder="Optional details..."
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#500b11]"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={eventForm.isMandatory}
                  onChange={(e) => setEventForm({ ...eventForm, isMandatory: e.target.checked })}
                  className="w-4 h-4 rounded text-[#500b11]"
                />
                Mandatory for clearance
              </label>

              {/* Morning (AM) / Afternoon (PM) / Both Session Selector & Windows */}
              <div className="p-3.5 rounded-2xl bg-[#faf6ed] border border-[#e8dbc5] space-y-3">
                <EventSessionSelector
                  value={eventForm.sessionMode}
                  onChange={handleDeptCreateSessionModeChange}
                />

                {(eventForm.sessionMode === 'MORNING' || eventForm.sessionMode === 'BOTH') && (
                  <div className="p-3 rounded-xl bg-white border border-amber-200 space-y-2.5">
                    <span className="text-[11px] font-black uppercase text-amber-900 tracking-wider block">
                      ☀️ Morning Session (AM)
                    </span>
                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">AM Time-In Start</label>
                        <input
                          type="time"
                          value={eventForm.timeInOpen}
                          onChange={(e) => setEventForm({ ...eventForm, timeInOpen: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">AM Time-In End</label>
                        <input
                          type="time"
                          value={eventForm.timeInClose}
                          onChange={(e) => setEventForm({ ...eventForm, timeInClose: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">AM Time-Out Start</label>
                        <input
                          type="time"
                          value={eventForm.timeOutOpen}
                          onChange={(e) => setEventForm({ ...eventForm, timeOutOpen: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">AM Time-Out End</label>
                        <input
                          type="time"
                          value={eventForm.timeOutClose}
                          onChange={(e) => setEventForm({ ...eventForm, timeOutClose: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {(eventForm.sessionMode === 'AFTERNOON' || eventForm.sessionMode === 'BOTH') && (
                  <div className="p-3 rounded-xl bg-white border border-indigo-200 space-y-2.5">
                    <span className="text-[11px] font-black uppercase text-indigo-900 tracking-wider block">
                      🌤️ Afternoon Session (PM)
                    </span>
                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">PM Time-In Start</label>
                        <input
                          type="time"
                          value={eventForm.pmTimeInOpen}
                          onChange={(e) => setEventForm({ ...eventForm, pmTimeInOpen: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">PM Time-In End</label>
                        <input
                          type="time"
                          value={eventForm.pmTimeInClose}
                          onChange={(e) => setEventForm({ ...eventForm, pmTimeInClose: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">PM Time-Out Start</label>
                        <input
                          type="time"
                          value={eventForm.pmTimeOutOpen}
                          onChange={(e) => setEventForm({ ...eventForm, pmTimeOutOpen: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">PM Time-Out End</label>
                        <input
                          type="time"
                          value={eventForm.pmTimeOutClose}
                          onChange={(e) => setEventForm({ ...eventForm, pmTimeOutClose: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={creating}
                className="w-full py-2.5 bg-[#500b11] hover:bg-[#3e080e] disabled:opacity-60 text-white text-xs font-bold rounded-xl shadow-md transition-all"
              >
                {creating ? 'Creating Event...' : 'Create Event'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Post Department Announcement Modal */}
      {showAnnouncementModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowAnnouncementModal(false)}
        >
          <div
            className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowAnnouncementModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-base font-black text-[#500b11]">
              Post Announcement for {selectedDepartment}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              This announcement will be tagged under {selectedDepartment}.
            </p>

            {announcementError && (
              <div className="mt-3 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                {announcementError}
              </div>
            )}

            <form onSubmit={handleCreateAnnouncement} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Title *
                </label>
                <input
                  type="text"
                  required
                  value={announcementForm.title}
                  onChange={(e) => setAnnouncementForm({ ...announcementForm, title: e.target.value })}
                  placeholder="e.g. Important Schedule Update"
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#500b11]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Category
                </label>
                <select
                  value={announcementForm.category}
                  onChange={(e) => setAnnouncementForm({ ...announcementForm, category: e.target.value })}
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#500b11]"
                >
                  <option value="GENERAL">General</option>
                  <option value="URGENT">Urgent</option>
                  <option value="EVENT">Event</option>
                  <option value="CLEARANCE">Clearance</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Content *
                </label>
                <textarea
                  rows={4}
                  required
                  value={announcementForm.content}
                  onChange={(e) => setAnnouncementForm({ ...announcementForm, content: e.target.value })}
                  placeholder="Write your announcement message..."
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#500b11]"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={announcementForm.isPinned}
                  onChange={(e) => setAnnouncementForm({ ...announcementForm, isPinned: e.target.checked })}
                  className="w-4 h-4 rounded text-[#500b11]"
                />
                Pin announcement to top
              </label>

              <button
                type="submit"
                disabled={postingAnnouncement}
                className="w-full py-2.5 bg-[#500b11] hover:bg-[#3e080e] disabled:opacity-60 text-white text-xs font-bold rounded-xl shadow-md transition-all"
              >
                {postingAnnouncement ? 'Publishing...' : 'Publish Announcement'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Manual Check-In Modal (scoped to department students) */}
      {manualCheckInEvent && (
        <ManualCheckInModal
          event={manualCheckInEvent}
          onClose={() => setManualCheckInEvent(null)}
          onAttendanceChanged={fetchDepartmentData}
        />
      )}

      {/* Department Event QR Modal */}
      {qrModalEvent && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setQrModalEvent(null)}
        >
          <div
            className="bg-white rounded-3xl p-6 sm:p-7 max-w-sm w-full shadow-2xl border border-slate-200 relative text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setQrModalEvent(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>

            <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#500b11]">
              {qrModalEvent.department || selectedDepartment}
            </span>
            <h3 className="text-lg font-black text-slate-900 mt-1">{qrModalEvent.title}</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {qrModalEvent.venue} &bull; {new Date(qrModalEvent.eventDate).toLocaleDateString()}
            </p>

            <div className="mt-4 flex justify-center p-4 bg-white border-2 border-slate-200 rounded-2xl shadow-inner">
              <QRCodeSVG value={qrModalEvent.qrToken} size={220} level="H" includeMargin={true} />
            </div>

            <p className="text-[11px] text-slate-400 font-mono mt-2">{qrModalEvent.qrToken}</p>

            <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3">
              {qrModalEvent.scanOpenAt && (
                <span className="text-[11px] text-emerald-800 font-semibold bg-emerald-50 border border-emerald-200 rounded-lg px-2 py-0.5">
                  AM In: {new Date(qrModalEvent.scanOpenAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              )}
              {qrModalEvent.timeOutOpenAt && (
                <span className="text-[11px] text-amber-800 font-semibold bg-amber-50 border border-amber-200 rounded-lg px-2 py-0.5">
                  AM Out: {new Date(qrModalEvent.timeOutOpenAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              )}
              {qrModalEvent.afternoonInOpenAt && (
                <span className="text-[11px] text-indigo-800 font-semibold bg-indigo-50 border border-indigo-200 rounded-lg px-2 py-0.5">
                  PM In: {new Date(qrModalEvent.afternoonInOpenAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              )}
              {qrModalEvent.afternoonOutOpenAt && (
                <span className="text-[11px] text-purple-800 font-semibold bg-purple-50 border border-purple-200 rounded-lg px-2 py-0.5">
                  PM Out: {new Date(qrModalEvent.afternoonOutOpenAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="mt-5 w-full py-2.5 rounded-xl bg-[#500b11] hover:bg-[#3e080e] text-white text-xs font-bold flex items-center justify-center gap-2 transition-all"
            >
              <Printer className="w-4 h-4" />
              Print QR Poster
            </button>
          </div>
        </div>
      )}

      {/* Event Receipt Modal */}
      {selectedReceiptEventId && (
        <EventReceiptModal
          eventId={selectedReceiptEventId}
          onClose={() => setSelectedReceiptEventId(null)}
        />
      )}

      {/* Update Event Modal */}
      {editEvent && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEditEvent(null)}
        >
          <div
            className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl relative max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setEditEvent(null)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-lg font-bold text-slate-900 mb-3">Update Event</h2>

            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 block mb-1">Event Title *</label>
                  <input
                    type="text"
                    value={editForm.title}
                    onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm font-medium"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">Venue *</label>
                    <input
                      type="text"
                      value={editForm.venue}
                      onChange={(e) => setEditForm({ ...editForm, venue: e.target.value })}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">Event Date *</label>
                    <input
                      type="date"
                      value={editForm.eventDate}
                      onChange={(e) => setEditForm({ ...editForm, eventDate: e.target.value })}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">Start Time</label>
                    <input
                      type="text"
                      value={editForm.startTime}
                      onChange={(e) => setEditForm({ ...editForm, startTime: e.target.value })}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">End Time</label>
                    <input
                      type="text"
                      value={editForm.endTime}
                      onChange={(e) => setEditForm({ ...editForm, endTime: e.target.value })}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 block mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={editForm.description}
                    onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm"
                  />
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editForm.isMandatory}
                    onChange={(e) => setEditForm({ ...editForm, isMandatory: e.target.checked })}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span>Mandatory Event (required for clearance)</span>
                </label>
              </div>

              {/* Session Schedule Mode (Morning / Afternoon / Both) */}
              <EventSessionSelector
                value={editForm.sessionMode}
                onChange={handleDeptEditSessionModeChange}
              />

              {/* Morning Scan Windows */}
              {(editForm.sessionMode === 'MORNING' || editForm.sessionMode === 'BOTH') && (
              <div className="p-3.5 rounded-2xl bg-amber-50/50 border border-amber-200 space-y-3">
                <span className="text-xs font-black uppercase tracking-wider text-amber-900">
                  Morning Session (AM)
                </span>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">AM In Opens</label>
                    <input
                      type="time"
                      value={editForm.timeInOpen}
                      onChange={(e) => setEditForm({ ...editForm, timeInOpen: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">AM In Closes</label>
                    <input
                      type="time"
                      value={editForm.timeInClose}
                      onChange={(e) => setEditForm({ ...editForm, timeInClose: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">AM Out Opens</label>
                    <input
                      type="time"
                      value={editForm.timeOutOpen}
                      onChange={(e) => setEditForm({ ...editForm, timeOutOpen: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">AM Out Closes</label>
                    <input
                      type="time"
                      value={editForm.timeOutClose}
                      onChange={(e) => setEditForm({ ...editForm, timeOutClose: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                </div>
              </div>
              )}

              {/* Afternoon Scan Windows */}
              {(editForm.sessionMode === 'AFTERNOON' || editForm.sessionMode === 'BOTH') && (
              <div className="p-3.5 rounded-2xl bg-indigo-50/50 border border-indigo-200 space-y-3">
                <span className="text-xs font-black uppercase tracking-wider text-indigo-900">
                  Afternoon Session (PM)
                </span>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">PM In Opens</label>
                    <input
                      type="time"
                      value={editForm.pmTimeInOpen}
                      onChange={(e) => setEditForm({ ...editForm, pmTimeInOpen: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">PM In Closes</label>
                    <input
                      type="time"
                      value={editForm.pmTimeInClose}
                      onChange={(e) => setEditForm({ ...editForm, pmTimeInClose: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">PM Out Opens</label>
                    <input
                      type="time"
                      value={editForm.pmTimeOutOpen}
                      onChange={(e) => setEditForm({ ...editForm, pmTimeOutOpen: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">PM Out Closes</label>
                    <input
                      type="time"
                      value={editForm.pmTimeOutClose}
                      onChange={(e) => setEditForm({ ...editForm, pmTimeOutClose: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                </div>
              </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 mt-6 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditEvent(null)}
                className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-medium text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                disabled={savingEdit}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm disabled:opacity-50"
              >
                {savingEdit ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
