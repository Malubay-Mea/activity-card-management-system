'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { EventReceiptModal } from '@/components/EventReceiptModal';
import { ManualCheckInModal } from '@/components/ManualCheckInModal';
import { DeleteDoneEventsModal } from '@/components/dashboard/officer/DeleteDoneEventsModal';
import {
  EventSessionSelector,
  EventSessionMode,
  DEFAULT_AM_TIMES,
  DEFAULT_PM_TIMES,
  detectEventSessionMode,
  buildSessionWindowPayloads,
} from '@/components/dashboard/officer/EventSessionSelector';
import { isEventTimeExpired } from '@/lib/event-time';
import { QRCodeSVG } from 'qrcode.react';
import {
  ChevronLeft, Plus, Calendar, MapPin, Clock, Award, Trash2, FileText,
  QrCode, CheckCircle2, Settings2, X, Eye, Download, Printer,
  TimerIcon, AlertTriangle, PlayCircle, UserCheck, Search, RotateCcw, MessageSquare, Megaphone,
} from 'lucide-react';

interface EventItem {
  id: string;
  title: string;
  description: string;
  venue: string;
  academicTerm: string;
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
  totalStudents: number;
  turnoutRate: number;
  deletedAt?: string | null;
}

// Combine a Date string (YYYY-MM-DD) and a Time string (HH:mm) into an ISO string
function combineDateTime(dateStr: string, timeStr: string): string | null {
  if (!dateStr || !timeStr) return null;
  const trimmed = timeStr.trim();
  if (!trimmed) return null;
  const [hh, mm] = trimmed.split(':');
  if (!hh || !mm) return null;
  const d = new Date(`${dateStr}T${hh.padStart(2, '0')}:${mm.padStart(2, '0')}:00`);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

// Extract HH:mm from an ISO string for time input
function extractTime(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// Format 24h time "08:00" to "08:00 AM" for presentation
function formatTime12h(timeStr: string): string {
  if (!timeStr) return '';
  if (timeStr.includes('AM') || timeStr.includes('PM')) return timeStr;
  const [hStr, mStr] = timeStr.split(':');
  const h = parseInt(hStr, 10);
  if (isNaN(h)) return timeStr;
  const m = mStr || '00';
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${String(h12).padStart(2, '0')}:${m} ${ampm}`;
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    UPCOMING: 'bg-slate-100 text-slate-700',
    ACTIVE: 'bg-emerald-100 text-emerald-800',
    DONE: 'bg-indigo-100 text-indigo-800',
    CANCELLED: 'bg-rose-100 text-rose-700',
  };
  return (
    <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase ${styles[status] || 'bg-slate-100 text-slate-600'}`}>
      {status}
    </span>
  );
}

export default function OfficerEventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteDoneModal, setShowDeleteDoneModal] = useState(false);
  const [showDeletedModal, setShowDeletedModal] = useState(false);
  const [deletedEvents, setDeletedEvents] = useState<EventItem[]>([]);
  const [loadingDeleted, setLoadingDeleted] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [purgingId, setPurgingId] = useState<string | null>(null);
  const [selectedReceiptEventId, setSelectedReceiptEventId] = useState<string | null>(null);
  const [qrDisplayEvent, setQrDisplayEvent] = useState<EventItem | null>(null);
  const [settingsEvent, setSettingsEvent] = useState<EventItem | null>(null);
  const [checkInEvent, setCheckInEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showAnnounceModal, setShowAnnounceModal] = useState(false);
  const [postingAnnounce, setPostingAnnounce] = useState(false);
  const [announceError, setAnnounceError] = useState('');
  const [announceForm, setAnnounceForm] = useState({
    title: '',
    content: '',
    category: 'EVENT',
    isPinned: false,
  });
  const [wholeAnnouncements, setWholeAnnouncements] = useState<
    Array<{
      id: string;
      title: string;
      content: string;
      category: string;
      department: string | null;
      isPinned: boolean;
      createdAt: string;
      author?: { name: string };
    }>
  >([]);
  const qrRef = useRef<HTMLDivElement>(null);

  // Create Event Form State (clean simple time inputs auto-linked to eventDate)
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    venue: '',
    academicTerm: '1st Sem 2026-2027',
    eventDate: new Date().toISOString().split('T')[0],
    startTime: '08:00',
    endTime: '17:00',
    isMandatory: true,
    sessionMode: 'BOTH' as EventSessionMode,
    ...DEFAULT_AM_TIMES,
    ...DEFAULT_PM_TIMES,
  });

  // Update Event & Scan Window Form
  const [scanSettings, setScanSettings] = useState({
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

  const loadEvents = () => {
    fetch('/api/events?department=WHOLE_SCHOOL')
      .then((res) => res.json())
      .then((data) => { setEvents(data); setLoading(false); })
      .catch((err) => { console.error(err); setLoading(false); });
  };

  const loadDeletedEvents = async () => {
    setLoadingDeleted(true);
    try {
      const res = await fetch('/api/events?department=WHOLE_SCHOOL&deleted=true');
      if (res.ok) {
        const data = await res.json();
        setDeletedEvents(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingDeleted(false);
    }
  };

  const loadWholeAnnouncements = async () => {
    try {
      const res = await fetch('/api/announcements?department=ALL', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data.announcements) ? data.announcements : [];
        setWholeAnnouncements(list.filter((a: any) => !a.department));
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadEvents();
    loadWholeAnnouncements();
  }, []);

  // Open Update Event modal and prefill event details & scan times
  const openSettings = (ev: EventItem) => {
    setSettingsEvent(ev);
    setScanSettings({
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

  const handleCreateSessionModeChange = (mode: EventSessionMode) => {
    const startTime = mode === 'AFTERNOON' ? '13:00' : '08:00';
    const endTime = mode === 'MORNING' ? '12:00' : '17:00';
    setFormData((prev) => ({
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

  const handleEditSessionModeChange = (mode: EventSessionMode) => {
    setScanSettings((prev) => ({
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

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formData.title,
          description: formData.description,
          venue: formData.venue,
          academicTerm: formData.academicTerm,
          eventDate: formData.eventDate,
          startTime: formatTime12h(formData.startTime),
          endTime: formatTime12h(formData.endTime),
          isMandatory: formData.isMandatory,
          ...buildSessionWindowPayloads(formData.sessionMode, formData.eventDate, formData, combineDateTime),
        }),
      });
      if (res.ok) {
        setShowCreateModal(false);
        setFormData({
          title: '', description: '', venue: '',
          academicTerm: '1st Sem 2026-2027',
          eventDate: new Date().toISOString().split('T')[0],
          startTime: '08:00', endTime: '17:00',
          isMandatory: true,
          sessionMode: 'BOTH',
          ...DEFAULT_AM_TIMES,
          ...DEFAULT_PM_TIMES,
        });
        loadEvents();
      } else {
        alert('Failed to create event');
      }
    } catch (err) {
      alert('Error connecting to server');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveSettings = async () => {
    if (!settingsEvent) return;
    if (!scanSettings.title.trim() || !scanSettings.venue.trim() || !scanSettings.eventDate) {
      alert('Please provide event title, venue, and date.');
      return;
    }
    setSubmitting(true);
    const evDateStr = scanSettings.eventDate;
    try {
      const res = await fetch(`/api/events/${settingsEvent.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: scanSettings.title.trim(),
          description: scanSettings.description,
          venue: scanSettings.venue.trim(),
          eventDate: scanSettings.eventDate,
          startTime: scanSettings.startTime,
          endTime: scanSettings.endTime,
          isMandatory: scanSettings.isMandatory,
          ...buildSessionWindowPayloads(scanSettings.sessionMode, evDateStr, scanSettings, combineDateTime),
        }),
      });
      if (res.ok) {
        setSettingsEvent(null);
        loadEvents();
      } else {
        alert('Failed to update event');
      }
    } catch {
      alert('Network error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkDone = async (ev: EventItem) => {
    const confirmed = window.confirm(
      `Mark "${ev.title}" as DONE?\n\nOnce marked done:\n• No more student check-ins will be allowed\n• Students can print their attendance clearance sheet`
    );
    if (!confirmed) return;
    try {
      const res = await fetch(`/api/events/${ev.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'DONE' }),
      });
      if (res.ok) loadEvents();
      else alert('Failed to mark event as done');
    } catch {
      alert('Network error');
    }
  };

  const handleMarkActive = async (ev: EventItem) => {
    try {
      const res = await fetch(`/api/events/${ev.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'ACTIVE' }),
      });
      if (res.ok) loadEvents();
    } catch { /* no-op */ }
  };

  const handleDeleteEvent = async (id: string, title: string) => {
    const confirmed = window.confirm(
      `Move "${title}" to Deleted Events?\n\nYou can retrieve it later (along with its attendance records) from Deleted Events.`
    );
    if (!confirmed) return;
    try {
      const res = await fetch(`/api/events/${id}`, { method: 'DELETE' });
      if (res.ok) {
        loadEvents();
        if (showDeletedModal) loadDeletedEvents();
      } else {
        const d = await res.json();
        alert(d.error || 'Failed to delete');
      }
    } catch {
      alert('Network error');
    }
  };

  const handleRestoreEvent = async (id: string) => {
    setRestoringId(id);
    try {
      const res = await fetch(`/api/events/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restore: true }),
      });
      if (res.ok) {
        loadEvents();
        await loadDeletedEvents();
      } else {
        const d = await res.json();
        alert(d.error || 'Failed to retrieve event');
      }
    } catch {
      alert('Network error');
    } finally {
      setRestoringId(null);
    }
  };

  const handlePermanentDeleteEvent = async (id: string, title: string) => {
    const confirmed = window.confirm(
      `Permanently delete "${title}"?\n\nThis cannot be undone and will permanently remove ALL attendance records for this event.`
    );
    if (!confirmed) return;
    setPurgingId(id);
    try {
      const res = await fetch(`/api/events/${id}?permanent=true`, { method: 'DELETE' });
      if (res.ok) {
        await loadDeletedEvents();
      } else {
        const d = await res.json();
        alert(d.error || 'Failed to permanently delete event');
      }
    } catch {
      alert('Network error');
    } finally {
      setPurgingId(null);
    }
  };

  // Download event QR as PNG
  const handleDownloadQR = () => {
    if (!qrRef.current || !qrDisplayEvent) return;
    const svg = qrRef.current.querySelector('svg');
    if (!svg) return;
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    canvas.width = 400; canvas.height = 480;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, 400, 480);
    const img = new Image();
    const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const blobUrl = URL.createObjectURL(blob);
    img.onload = () => {
      ctx.drawImage(img, 50, 30, 300, 300);
      URL.revokeObjectURL(blobUrl);
      ctx.fillStyle = '#1e293b';
      ctx.font = 'bold 14px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(qrDisplayEvent.title, 200, 360);
      ctx.font = '12px Arial';
      ctx.fillStyle = '#64748b';
      ctx.fillText(qrDisplayEvent.venue, 200, 380);
      ctx.fillText(new Date(qrDisplayEvent.eventDate).toLocaleDateString(), 200, 400);
      ctx.font = 'bold 10px monospace';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(qrDisplayEvent.qrToken, 200, 460);
      const link = document.createElement('a');
      link.download = `event-qr-${qrDisplayEvent.title.replace(/\s+/g, '-')}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };
    img.src = blobUrl;
  };

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setAnnounceError('');
    if (!announceForm.title.trim() || !announceForm.content.trim()) {
      setAnnounceError('Title and message are required.');
      return;
    }
    setPostingAnnounce(true);
    try {
      const res = await fetch('/api/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: announceForm.title.trim(),
          content: announceForm.content.trim(),
          category: announceForm.category,
          isPinned: announceForm.isPinned,
          department: null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAnnounceError(data.error || 'Failed to post announcement.');
        return;
      }
      setAnnounceForm({ title: '', content: '', category: 'EVENT', isPinned: false });
      setShowAnnounceModal(false);
      await loadWholeAnnouncements();
      alert('Whole-campus announcement published!');
    } catch {
      setAnnounceError('Network error posting announcement.');
    } finally {
      setPostingAnnounce(false);
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    if (!window.confirm('Delete this whole-campus announcement?')) return;
    try {
      const res = await fetch(`/api/announcements?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        await loadWholeAnnouncements();
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-4 border-amber-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/officer" className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors">
            <ChevronLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-slate-900 leading-tight">Event & Assembly Management</h1>
            <p className="text-xs text-slate-500">Each event has a unique QR code — display it at the venue for students to scan.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => {
              setAnnounceError('');
              setShowAnnounceModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs sm:text-sm font-semibold transition-all shadow-xs"
            title="Post a whole-campus announcement to all students"
          >
            <Megaphone className="w-4 h-4 text-emerald-700" />
            <span>Announce</span>
          </button>

          <Link
            href="/officer/complaints"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs sm:text-sm font-semibold transition-all shadow-xs"
            title="View student suggestions and complaints"
          >
            <MessageSquare className="w-4 h-4 text-indigo-700" />
            <span>Suggestions & Complaints</span>
          </Link>

          <button
            onClick={() => {
              setShowDeletedModal(true);
              loadDeletedEvents();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs sm:text-sm font-semibold transition-all shadow-xs"
            title="View and retrieve deleted whole-school events"
          >
            <RotateCcw className="w-4 h-4 text-amber-700" />
            <span>Deleted Events</span>
          </button>

          <button
            onClick={() => setShowDeleteDoneModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs sm:text-sm font-semibold transition-all shadow-xs"
            title="Purge completed events that are marked as DONE"
          >
            <Trash2 className="w-4 h-4 text-rose-600" />
            <span>Delete Done Events</span>
          </button>

          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#500b11] hover:bg-[#680f17] text-white text-xs sm:text-sm font-semibold shadow-sm transition-all"
          >
            <Plus className="w-4 h-4 text-amber-300" />
            <span>New Campus Event</span>
          </button>
        </div>
      </div>

      {/* Events Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {events.length === 0 && (
          <div className="col-span-full text-center py-16 text-slate-400 text-sm">
            No events yet. Click "New Campus Event" to create one.
          </div>
        )}
        {events.map((ev) => (
          <div key={ev.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between hover:border-slate-300 transition-all">
            <div>
              {/* Top badges */}
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{ev.academicTerm}</span>
                <div className="flex items-center gap-1.5">
                  {ev.isMandatory ? (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-rose-100 text-rose-700">Mandatory</span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-slate-100 text-slate-600">Optional</span>
                  )}
                  <StatusBadge status={ev.status} />
                </div>
              </div>

              <h2 className="text-base font-bold text-slate-900 leading-snug">{ev.title}</h2>
              {ev.description && <p className="text-xs text-slate-500 mt-1 line-clamp-2">{ev.description}</p>}

              <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                <div className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" /><span className="truncate">{ev.venue}</span></div>
                <div className="flex items-center gap-2"><Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" /><span>{new Date(ev.eventDate).toLocaleDateString()}</span></div>
                <div className="flex items-center gap-2"><Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" /><span>{ev.startTime} – {ev.endTime}</span></div>
                {ev.scanOpenAt && (
                  <div className="flex items-center gap-2"><TimerIcon className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span className="text-emerald-700 font-medium">AM In: {new Date(ev.scanOpenAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} – {ev.scanCloseAt ? new Date(ev.scanCloseAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Open'}</span>
                  </div>
                )}
                {ev.timeOutOpenAt && (
                  <div className="flex items-center gap-2"><TimerIcon className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span className="text-amber-700 font-medium">AM Out: {new Date(ev.timeOutOpenAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} – {ev.timeOutCloseAt ? new Date(ev.timeOutCloseAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Open'}</span>
                  </div>
                )}
                {ev.afternoonInOpenAt && (
                  <div className="flex items-center gap-2"><TimerIcon className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                    <span className="text-indigo-700 font-medium">PM In: {new Date(ev.afternoonInOpenAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} – {ev.afternoonInCloseAt ? new Date(ev.afternoonInCloseAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Open'}</span>
                  </div>
                )}
                {ev.afternoonOutOpenAt && (
                  <div className="flex items-center gap-2"><TimerIcon className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                    <span className="text-purple-700 font-medium">PM Out: {new Date(ev.afternoonOutOpenAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} – {ev.afternoonOutCloseAt ? new Date(ev.afternoonOutCloseAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Open'}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100 space-y-3">
              {/* Turnout bar */}
              <div className="flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-slate-800">{ev.attendeeCount} / {ev.totalStudents}</span>
                  <span className="text-[10px] text-slate-400 block">Turnout ({ev.turnoutRate}%)</span>
                </div>
                <div className="w-24 bg-slate-100 rounded-full h-1.5">
                  <div className="bg-indigo-600 h-1.5 rounded-full" style={{ width: `${ev.turnoutRate}%` }} />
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
                      onClick={() => setCheckInEvent(ev)}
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

                {/* 2. Show Event QR */}
                <button
                  onClick={() => setQrDisplayEvent(ev)}
                  className="py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>Event QR</span>
                </button>

                {/* 3. Update Event */}
                <button
                  onClick={() => openSettings(ev)}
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
                    onClick={() => handleMarkDone(ev)}
                    className="py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-all flex items-center justify-center gap-1"
                    title="Mark event as DONE — enables student clearance printing"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Mark Done</span>
                  </button>
                ) : (
                  <button
                    onClick={() => handleMarkActive(ev)}
                    className="py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg border border-slate-200 transition-all flex items-center justify-center gap-1"
                  >
                    <PlayCircle className="w-3.5 h-3.5" />
                    <span>Reopen</span>
                  </button>
                )}

                {/* 5. Receipt */}
                <button
                  onClick={() => setSelectedReceiptEventId(ev.id)}
                  className="py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg border border-slate-200 transition-all flex items-center justify-center gap-1"
                >
                  <FileText className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Receipt</span>
                </button>

                {/* 6. Delete */}
                <button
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

      {/* Whole-Campus Announcements Published by Admin */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Megaphone className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Whole-Campus Announcements ({wholeAnnouncements.length})
              </h2>
              <p className="text-xs text-slate-500">
                Announcements published for all students across the campus.
              </p>
            </div>
          </div>
        </div>

        {wholeAnnouncements.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center">
            No whole-campus announcements yet. Click &ldquo;Announce&rdquo; above to publish one.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {wholeAnnouncements.map((ann) => (
              <div
                key={ann.id}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2 flex flex-col justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800">
                        Whole Campus
                      </span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-slate-200 text-slate-700">
                        {ann.category}
                      </span>
                      {ann.isPinned && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-amber-100 text-amber-800">
                          Pinned
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteAnnouncement(ann.id)}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                      title="Delete announcement"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">{ann.title}</h3>
                  <p className="text-xs text-slate-600 whitespace-pre-line">{ann.content}</p>
                </div>
                <div className="text-[11px] text-slate-400 pt-1">
                  Posted {new Date(ann.createdAt).toLocaleString()}
                  {ann.author?.name ? ` • by ${ann.author.name}` : ''}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ══════════ EVENT QR DISPLAY MODAL ══════════ */}
      {qrDisplayEvent && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setQrDisplayEvent(null)}>
          <div className="bg-white rounded-3xl p-6 sm:p-10 max-w-md w-full shadow-2xl relative" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setQrDisplayEvent(null)} className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100">
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-1 mb-6">
              <span className="text-xs font-extrabold uppercase tracking-widest text-indigo-600">Event Check-In QR Code</span>
              <h2 className="text-xl font-black text-slate-900">{qrDisplayEvent.title}</h2>
              <p className="text-xs text-slate-500">{qrDisplayEvent.venue} &bull; {new Date(qrDisplayEvent.eventDate).toLocaleDateString()}</p>
            </div>

            {/* Large QR for display at venue */}
            <div ref={qrRef} className="flex justify-center p-4 bg-white border-2 border-slate-200 rounded-2xl shadow-inner">
              <QRCodeSVG value={qrDisplayEvent.qrToken} size={260} level="H" includeMargin={true} />
            </div>

            <div className="mt-4 text-center space-y-1">
              <p className="text-[11px] text-slate-400 font-mono">{qrDisplayEvent.qrToken}</p>
              <div className="flex flex-wrap items-center justify-center gap-1.5 mt-2">
                {qrDisplayEvent.scanOpenAt && (
                  <span className="text-xs text-emerald-800 font-semibold bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1">
                    AM In: {new Date(qrDisplayEvent.scanOpenAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                )}
                {qrDisplayEvent.timeOutOpenAt && (
                  <span className="text-xs text-amber-800 font-semibold bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1">
                    AM Out: {new Date(qrDisplayEvent.timeOutOpenAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                )}
                {qrDisplayEvent.afternoonInOpenAt && (
                  <span className="text-xs text-indigo-800 font-semibold bg-indigo-50 border border-indigo-200 rounded-lg px-2.5 py-1">
                    PM In: {new Date(qrDisplayEvent.afternoonInOpenAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                )}
                {qrDisplayEvent.afternoonOutOpenAt && (
                  <span className="text-xs text-purple-800 font-semibold bg-purple-50 border border-purple-200 rounded-lg px-2.5 py-1">
                    PM Out: {new Date(qrDisplayEvent.afternoonOutOpenAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                )}
              </div>
            </div>

            <div className="mt-6 flex gap-3">
              <button
                onClick={handleDownloadQR}
                className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                Download QR
              </button>
              <button
                onClick={() => window.print()}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-sm flex items-center justify-center gap-2"
              >
                <Printer className="w-4 h-4" />
                Print
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════ SCAN WINDOW SETTINGS MODAL ══════════ */}
      {settingsEvent && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setSettingsEvent(null)}>
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl relative max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setSettingsEvent(null)} className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100">
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-lg font-bold text-slate-900 mb-3">Update Event</h2>

            <div className="space-y-4">
              {/* Event Details */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 block mb-1">Event Title *</label>
                  <input
                    type="text"
                    value={scanSettings.title}
                    onChange={(e) => setScanSettings({ ...scanSettings, title: e.target.value })}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm font-medium"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">Venue *</label>
                    <input
                      type="text"
                      value={scanSettings.venue}
                      onChange={(e) => setScanSettings({ ...scanSettings, venue: e.target.value })}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">Event Date *</label>
                    <input
                      type="date"
                      value={scanSettings.eventDate}
                      onChange={(e) => setScanSettings({ ...scanSettings, eventDate: e.target.value })}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">Start Time</label>
                    <input
                      type="time"
                      value={scanSettings.startTime}
                      onChange={(e) => setScanSettings({ ...scanSettings, startTime: e.target.value })}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">End Time</label>
                    <input
                      type="time"
                      value={scanSettings.endTime}
                      onChange={(e) => setScanSettings({ ...scanSettings, endTime: e.target.value })}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 block mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={scanSettings.description}
                    onChange={(e) => setScanSettings({ ...scanSettings, description: e.target.value })}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm"
                  />
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={scanSettings.isMandatory}
                    onChange={(e) => setScanSettings({ ...scanSettings, isMandatory: e.target.checked })}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span>Mandatory Event (required for clearance)</span>
                </label>
              </div>
              {/* ─── SESSION MODE SELECTOR (MORNING / AFTERNOON / BOTH) ─── */}
              <EventSessionSelector
                value={scanSettings.sessionMode}
                onChange={handleEditSessionModeChange}
              />

              {/* ─── MORNING SESSION (AM) ─── */}
              {(scanSettings.sessionMode === 'MORNING' || scanSettings.sessionMode === 'BOTH') && (
              <div className="p-3.5 rounded-2xl bg-amber-50/50 border border-amber-200 space-y-3">
                <span className="text-xs font-black uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                  ☀️ Morning Session (AM)
                </span>

                {/* AM Time-In (Arrival) */}
                <div className="p-3 rounded-xl bg-white border border-emerald-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-emerald-800">
                      🟢 Morning Time-In (Arrival)
                    </span>
                    <span className="text-[10px] text-slate-400">Select time only</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 block mb-1">Opens At</label>
                      <input
                        type="time"
                        value={scanSettings.timeInOpen}
                        onChange={(e) => setScanSettings({ ...scanSettings, timeInOpen: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white font-medium"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 block mb-1">Closes At (Cut-off)</label>
                      <input
                        type="time"
                        value={scanSettings.timeInClose}
                        onChange={(e) => setScanSettings({ ...scanSettings, timeInClose: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white font-medium"
                      />
                    </div>
                  </div>
                </div>

                {/* AM Time-Out (Lunch Departure) */}
                <div className="p-3 rounded-xl bg-white border border-amber-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-amber-900">
                      🟡 Morning Time-Out (Lunch Release)
                    </span>
                    {(scanSettings.timeOutOpen || scanSettings.timeOutClose) && (
                      <button
                        type="button"
                        onClick={() => setScanSettings({ ...scanSettings, timeOutOpen: '', timeOutClose: '' })}
                        className="text-[10px] text-rose-600 hover:underline font-bold"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 block mb-1">Opens At</label>
                      <input
                        type="time"
                        value={scanSettings.timeOutOpen}
                        onChange={(e) => setScanSettings({ ...scanSettings, timeOutOpen: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:outline-none bg-white font-medium"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 block mb-1">Closes At</label>
                      <input
                        type="time"
                        value={scanSettings.timeOutClose}
                        onChange={(e) => setScanSettings({ ...scanSettings, timeOutClose: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:outline-none bg-white font-medium"
                      />
                    </div>
                  </div>
                </div>
              </div>
              )}

              {/* ─── AFTERNOON SESSION (PM) ─── */}
              {(scanSettings.sessionMode === 'AFTERNOON' || scanSettings.sessionMode === 'BOTH') && (
              <div className="p-3.5 rounded-2xl bg-indigo-50/50 border border-indigo-200 space-y-3">
                <span className="text-xs font-black uppercase tracking-wider text-indigo-900 flex items-center gap-1.5">
                  🌤️ Afternoon Session (PM)
                </span>

                {/* PM Time-In (Afternoon Return) */}
                <div className="p-3 rounded-xl bg-white border border-indigo-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-indigo-800">
                      🟢 Afternoon Time-In (Lunch Return)
                    </span>
                    {(scanSettings.pmTimeInOpen || scanSettings.pmTimeInClose) && (
                      <button
                        type="button"
                        onClick={() => setScanSettings({ ...scanSettings, pmTimeInOpen: '', pmTimeInClose: '' })}
                        className="text-[10px] text-rose-600 hover:underline font-bold"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 block mb-1">Opens At</label>
                      <input
                        type="time"
                        value={scanSettings.pmTimeInOpen}
                        onChange={(e) => setScanSettings({ ...scanSettings, pmTimeInOpen: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white font-medium"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 block mb-1">Closes At</label>
                      <input
                        type="time"
                        value={scanSettings.pmTimeInClose}
                        onChange={(e) => setScanSettings({ ...scanSettings, pmTimeInClose: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white font-medium"
                      />
                    </div>
                  </div>
                </div>

                {/* PM Time-Out (Event Conclusion) */}
                <div className="p-3 rounded-xl bg-white border border-purple-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-purple-900">
                      🟡 Afternoon Time-Out (Dismissal)
                    </span>
                    {(scanSettings.pmTimeOutOpen || scanSettings.pmTimeOutClose) && (
                      <button
                        type="button"
                        onClick={() => setScanSettings({ ...scanSettings, pmTimeOutOpen: '', pmTimeOutClose: '' })}
                        className="text-[10px] text-rose-600 hover:underline font-bold"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 block mb-1">Opens At</label>
                      <input
                        type="time"
                        value={scanSettings.pmTimeOutOpen}
                        onChange={(e) => setScanSettings({ ...scanSettings, pmTimeOutOpen: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none bg-white font-medium"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 block mb-1">Closes At</label>
                      <input
                        type="time"
                        value={scanSettings.pmTimeOutClose}
                        onChange={(e) => setScanSettings({ ...scanSettings, pmTimeOutClose: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none bg-white font-medium"
                      />
                    </div>
                  </div>
                </div>
              </div>
              )}
            </div>

            <div className="mt-6 flex items-center justify-end gap-2">
              <button onClick={() => setSettingsEvent(null)} className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-medium text-sm">Cancel</button>
              <button onClick={handleSaveSettings} disabled={submitting}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm disabled:opacity-50"
              >
                {submitting ? 'Saving...' : 'Save Scan Times'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════ EVENT RECEIPT MODAL ══════════ */}
      {selectedReceiptEventId && (
        <EventReceiptModal eventId={selectedReceiptEventId} onClose={() => setSelectedReceiptEventId(null)} />
      )}

      {/* ══════════ MANUAL ID CHECK-IN MODAL ══════════ */}
      {checkInEvent && (
        <ManualCheckInModal
          event={{
            id: checkInEvent.id,
            title: checkInEvent.title,
            venue: checkInEvent.venue,
            eventDate: checkInEvent.eventDate,
            isMandatory: checkInEvent.isMandatory,
            scanOpenAt: checkInEvent.scanOpenAt,
            scanCloseAt: checkInEvent.scanCloseAt,
            timeOutOpenAt: checkInEvent.timeOutOpenAt,
            timeOutCloseAt: checkInEvent.timeOutCloseAt,
            afternoonInOpenAt: checkInEvent.afternoonInOpenAt,
            afternoonInCloseAt: checkInEvent.afternoonInCloseAt,
            afternoonOutOpenAt: checkInEvent.afternoonOutOpenAt,
            afternoonOutCloseAt: checkInEvent.afternoonOutCloseAt,
          }}
          onClose={() => setCheckInEvent(null)}
          onAttendanceChanged={loadEvents}
        />
      )}

      {/* ══════════ CREATE EVENT MODAL ══════════ */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button onClick={() => setShowCreateModal(false)} className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100">
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-bold text-slate-900 mb-1">Create Campus Event</h2>
            <p className="text-xs text-slate-500 mb-5">A unique QR code will be automatically generated for this event.</p>

            <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs sm:text-sm">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Event Title *</label>
                <input type="text" required placeholder="e.g. University Convocation 2026"
                  value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none" />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Venue *</label>
                <input type="text" required placeholder="e.g. University Gymnasium"
                  value={formData.venue} onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none" />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Description</label>
                <textarea rows={2} placeholder="Brief event description..."
                  value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none resize-none" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Date *</label>
                  <input type="date" required value={formData.eventDate}
                    onChange={(e) => setFormData({ ...formData, eventDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none" />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Academic Term</label>
                  <input type="text" value={formData.academicTerm}
                    onChange={(e) => setFormData({ ...formData, academicTerm: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Event Start Time</label>
                  <input
                    type="time"
                    value={formData.startTime}
                    onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white font-medium"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Event End Time</label>
                  <input
                    type="time"
                    value={formData.endTime}
                    onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white font-medium"
                  />
                </div>
              </div>

              {/* Scan Windows in create form (Morning / Afternoon / Both) */}
              <div className="p-4 rounded-2xl bg-[#faf6ed] border border-[#e8dbc5] space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-1">
                  <span className="text-xs font-bold text-[#500b11] uppercase tracking-wider flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-600" />
                    <span>Attendance Scan Schedule</span>
                  </span>
                  <span className="text-[10px] bg-amber-100 text-[#500b11] font-semibold px-2 py-0.5 rounded-md border border-amber-200">
                    Auto-linked to {formData.eventDate || 'selected date'}
                  </span>
                </div>

                <EventSessionSelector
                  value={formData.sessionMode}
                  onChange={handleCreateSessionModeChange}
                />

                {/* ─── MORNING SESSION (AM) ─── */}
                {(formData.sessionMode === 'MORNING' || formData.sessionMode === 'BOTH') && (
                <div className="p-3 bg-white/90 rounded-xl border border-amber-200 space-y-2.5">
                  <span className="text-[11px] font-black uppercase text-amber-900 tracking-wider flex items-center gap-1">
                    ☀️ Morning Session (AM)
                  </span>

                  {/* AM Time-In */}
                  <div className="p-2.5 bg-emerald-50/40 rounded-lg border border-emerald-200">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] font-bold text-emerald-800">🟢 Morning Time-In (Arrival)</span>
                      <span className="text-[10px] text-slate-400">Time only</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] font-semibold text-slate-600 block mb-0.5">Opens At</label>
                        <input
                          type="time"
                          value={formData.timeInOpen}
                          onChange={(e) => setFormData({ ...formData, timeInOpen: e.target.value })}
                          className="w-full px-2 py-1 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none font-medium bg-white"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-semibold text-slate-600 block mb-0.5">Closes At (Cut-off)</label>
                        <input
                          type="time"
                          value={formData.timeInClose}
                          onChange={(e) => setFormData({ ...formData, timeInClose: e.target.value })}
                          className="w-full px-2 py-1 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none font-medium bg-white"
                        />
                      </div>
                    </div>
                  </div>

                  {/* AM Time-Out */}
                  <div className="p-2.5 bg-amber-50/40 rounded-lg border border-amber-200">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] font-bold text-amber-900">🟡 Morning Time-Out (Lunch Release)</span>
                      {(formData.timeOutOpen || formData.timeOutClose) && (
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, timeOutOpen: '', timeOutClose: '' })}
                          className="text-[10px] text-rose-600 hover:underline font-bold"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] font-semibold text-slate-600 block mb-0.5">Opens At</label>
                        <input
                          type="time"
                          value={formData.timeOutOpen}
                          onChange={(e) => setFormData({ ...formData, timeOutOpen: e.target.value })}
                          className="w-full px-2 py-1 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:outline-none font-medium bg-white"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-semibold text-slate-600 block mb-0.5">Closes At</label>
                        <input
                          type="time"
                          value={formData.timeOutClose}
                          onChange={(e) => setFormData({ ...formData, timeOutClose: e.target.value })}
                          className="w-full px-2 py-1 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:outline-none font-medium bg-white"
                        />
                      </div>
                    </div>
                  </div>
                </div>
                )}

                {/* ─── AFTERNOON SESSION (PM) ─── */}
                {(formData.sessionMode === 'AFTERNOON' || formData.sessionMode === 'BOTH') && (
                <div className="p-3 bg-white/90 rounded-xl border border-indigo-200 space-y-2.5">
                  <span className="text-[11px] font-black uppercase text-indigo-900 tracking-wider flex items-center gap-1">
                    🌤️ Afternoon Session (PM)
                  </span>

                  {/* PM Time-In */}
                  <div className="p-2.5 bg-indigo-50/40 rounded-lg border border-indigo-200">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] font-bold text-indigo-800">🟢 Afternoon Time-In (Lunch Return)</span>
                      {(formData.pmTimeInOpen || formData.pmTimeInClose) && (
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, pmTimeInOpen: '', pmTimeInClose: '' })}
                          className="text-[10px] text-rose-600 hover:underline font-bold"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] font-semibold text-slate-600 block mb-0.5">Opens At</label>
                        <input
                          type="time"
                          value={formData.pmTimeInOpen}
                          onChange={(e) => setFormData({ ...formData, pmTimeInOpen: e.target.value })}
                          className="w-full px-2 py-1 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none font-medium bg-white"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-semibold text-slate-600 block mb-0.5">Closes At</label>
                        <input
                          type="time"
                          value={formData.pmTimeInClose}
                          onChange={(e) => setFormData({ ...formData, pmTimeInClose: e.target.value })}
                          className="w-full px-2 py-1 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none font-medium bg-white"
                        />
                      </div>
                    </div>
                  </div>

                  {/* PM Time-Out */}
                  <div className="p-2.5 bg-purple-50/40 rounded-lg border border-purple-200">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] font-bold text-purple-900">🟡 Afternoon Time-Out (Dismissal)</span>
                      {(formData.pmTimeOutOpen || formData.pmTimeOutClose) && (
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, pmTimeOutOpen: '', pmTimeOutClose: '' })}
                          className="text-[10px] text-rose-600 hover:underline font-bold"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] font-semibold text-slate-600 block mb-0.5">Opens At</label>
                        <input
                          type="time"
                          value={formData.pmTimeOutOpen}
                          onChange={(e) => setFormData({ ...formData, pmTimeOutOpen: e.target.value })}
                          className="w-full px-2 py-1 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none font-medium bg-white"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-semibold text-slate-600 block mb-0.5">Closes At</label>
                        <input
                          type="time"
                          value={formData.pmTimeOutClose}
                          onChange={(e) => setFormData({ ...formData, pmTimeOutClose: e.target.value })}
                          className="w-full px-2 py-1 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none font-medium bg-white"
                        />
                      </div>
                    </div>
                  </div>
                </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                <input type="checkbox" id="isMandatory" checked={formData.isMandatory}
                  onChange={(e) => setFormData({ ...formData, isMandatory: e.target.checked })}
                  className="w-4 h-4 text-indigo-600 rounded border-slate-300" />
                <label htmlFor="isMandatory" className="font-medium text-slate-800 text-xs">
                  Mandatory Event (Required for clearance)
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
                <button type="button" onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-medium">Cancel</button>
                <button type="submit" disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold disabled:opacity-50">
                  {submitting ? 'Creating...' : 'Create Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Delete Done Events Modal */}
      <DeleteDoneEventsModal
        isOpen={showDeleteDoneModal}
        onClose={() => setShowDeleteDoneModal(false)}
        onDeleted={loadEvents}
      />

      {/* ══════════ DELETED EVENTS (RETRIEVE) MODAL ══════════ */}
      {showDeletedModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowDeletedModal(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                  <RotateCcw className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Deleted Whole-School Events</h2>
                  <p className="text-xs text-slate-500">
                    Retrieve deleted events with their attendance records intact, or delete permanently.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowDeletedModal(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-200/60"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-3 flex-1">
              {loadingDeleted ? (
                <div className="flex items-center justify-center py-12">
                  <div className="w-7 h-7 border-4 border-amber-600 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : deletedEvents.length === 0 ? (
                <div className="text-center py-12 text-slate-400 text-sm">
                  No deleted whole-school events.
                </div>
              ) : (
                deletedEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-slate-900 truncate">{ev.title}</h3>
                        <StatusBadge status={ev.status} />
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {new Date(ev.eventDate).toLocaleDateString()}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {ev.venue}
                        </span>
                        <span>{ev.attendeeCount} attendance record(s)</span>
                      </div>
                      {ev.deletedAt && (
                        <p className="text-[11px] text-slate-400">
                          Deleted on {new Date(ev.deletedAt).toLocaleString()}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => handleRestoreEvent(ev.id)}
                        disabled={restoringId === ev.id || purgingId === ev.id}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50 transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{restoringId === ev.id ? 'Retrieving...' : 'Retrieve'}</span>
                      </button>
                      <button
                        onClick={() => handlePermanentDeleteEvent(ev.id, ev.title)}
                        disabled={restoringId === ev.id || purgingId === ev.id}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold disabled:opacity-50 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{purgingId === ev.id ? 'Deleting...' : 'Delete Permanently'}</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ══════════ WHOLE-CAMPUS ANNOUNCEMENT MODAL ══════════ */}
      {showAnnounceModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowAnnounceModal(false)}
        >
          <div
            className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl relative border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowAnnounceModal(false)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 mb-1">
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Megaphone className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">Post Whole-Campus Announcement</h2>
                <p className="text-xs text-slate-500">Sent to all students across the campus.</p>
              </div>
            </div>

            {announceError && (
              <div className="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                {announceError}
              </div>
            )}

            <form onSubmit={handlePostAnnouncement} className="space-y-3.5 mt-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={announceForm.title}
                  onChange={(e) => setAnnounceForm({ ...announceForm, title: e.target.value })}
                  placeholder="e.g., Campus Assembly Schedule Update"
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Category</label>
                <select
                  value={announceForm.category}
                  onChange={(e) => setAnnounceForm({ ...announceForm, category: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="EVENT">Event</option>
                  <option value="GENERAL">General</option>
                  <option value="URGENT">Urgent</option>
                  <option value="CLEARANCE">Clearance</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Message *</label>
                <textarea
                  rows={4}
                  required
                  value={announceForm.content}
                  onChange={(e) => setAnnounceForm({ ...announceForm, content: e.target.value })}
                  placeholder="Write your announcement for all students..."
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={announceForm.isPinned}
                  onChange={(e) => setAnnounceForm({ ...announceForm, isPinned: e.target.checked })}
                  className="rounded border-slate-300 text-indigo-600"
                />
                <span>Pin announcement to top</span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAnnounceModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={postingAnnounce}
                  className="px-5 py-2 rounded-xl bg-[#500b11] hover:bg-[#680f17] text-white text-xs font-bold disabled:opacity-50"
                >
                  {postingAnnounce ? 'Publishing...' : 'Publish Announcement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
