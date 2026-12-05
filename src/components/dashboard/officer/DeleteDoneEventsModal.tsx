'use client';

import { useState, useEffect } from 'react';
import { X, Trash2, Calendar, AlertTriangle, CheckCircle2, RefreshCw, RotateCcw } from 'lucide-react';

interface DoneEventItem {
  id: string;
  title: string;
  venue: string;
  eventDate: string;
  attendeeCount: number;
  deletedAt?: string | null;
}

interface DeleteDoneEventsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDeleted?: () => void;
}

export function DeleteDoneEventsModal({ isOpen, onClose, onDeleted }: DeleteDoneEventsModalProps) {
  const [activeTab, setActiveTab] = useState<'active' | 'deleted'>('active');
  const [events, setEvents] = useState<DoneEventItem[]>([]);
  const [deletedEvents, setDeletedEvents] = useState<DoneEventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' | null }>({
    text: '',
    type: null,
  });

  const fetchAllLists = async () => {
    setLoading(true);
    try {
      const [activeRes, deletedRes] = await Promise.all([
        fetch('/api/events/done'),
        fetch('/api/events/done?deleted=true'),
      ]);
      if (activeRes.ok) {
        const data = await activeRes.json();
        setEvents(data.events || []);
      }
      if (deletedRes.ok) {
        const data = await deletedRes.json();
        setDeletedEvents(data.events || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setMessage({ text: '', type: null });
      setActiveTab('active');
      fetchAllLists();
    }
  }, [isOpen]);

  const handleDeleteAll = async () => {
    if (!confirm(`Move all ${events.length} completed (DONE) event(s) to Deleted Events?\n\nYou can retrieve them later from the Deleted tab.`)) {
      return;
    }

    setBusy(true);
    try {
      const res = await fetch('/api/events/done', { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) {
        setMessage({ text: data.message || 'All completed events moved to Deleted Events.', type: 'success' });
        await fetchAllLists();
        if (onDeleted) onDeleted();
      } else {
        setMessage({ text: data.error || 'Failed to delete events.', type: 'error' });
      }
    } catch {
      setMessage({ text: 'Network error deleting events.', type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteSingle = async (id: string, title: string) => {
    if (!confirm(`Move completed event "${title}" to Deleted Events?\n\nYou can retrieve it later from the Deleted tab.`)) return;

    setBusy(true);
    try {
      const res = await fetch(`/api/events/done?id=${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) {
        setMessage({ text: data.message || 'Event moved to Deleted Events.', type: 'success' });
        await fetchAllLists();
        if (onDeleted) onDeleted();
      } else {
        setMessage({ text: data.error || 'Failed to delete event.', type: 'error' });
      }
    } catch {
      setMessage({ text: 'Error deleting event.', type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleRetrieveSingle = async (id: string) => {
    setBusy(true);
    try {
      const res = await fetch('/api/events/done', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage({ text: data.message || 'Event retrieved.', type: 'success' });
        await fetchAllLists();
        if (onDeleted) onDeleted();
      } else {
        setMessage({ text: data.error || 'Failed to retrieve event.', type: 'error' });
      }
    } catch {
      setMessage({ text: 'Network error retrieving event.', type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleRetrieveAll = async () => {
    setBusy(true);
    try {
      const res = await fetch('/api/events/done', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage({ text: data.message || 'All deleted completed events retrieved.', type: 'success' });
        await fetchAllLists();
        if (onDeleted) onDeleted();
      } else {
        setMessage({ text: data.error || 'Failed to retrieve events.', type: 'error' });
      }
    } catch {
      setMessage({ text: 'Network error retrieving events.', type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handlePermanentDeleteSingle = async (id: string, title: string) => {
    if (!confirm(`Permanently delete "${title}"?\n\nThis cannot be undone and will permanently remove its attendance logs.`)) return;

    setBusy(true);
    try {
      const res = await fetch(`/api/events/done?id=${id}&permanent=true`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) {
        setMessage({ text: data.message || 'Event permanently deleted.', type: 'success' });
        await fetchAllLists();
      } else {
        setMessage({ text: data.error || 'Failed to permanently delete event.', type: 'error' });
      }
    } catch {
      setMessage({ text: 'Error permanently deleting event.', type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handlePermanentDeleteAll = async () => {
    if (!confirm(`Permanently delete all ${deletedEvents.length} deleted completed event(s)?\n\nThis cannot be undone and will permanently remove their attendance logs.`)) {
      return;
    }

    setBusy(true);
    try {
      const res = await fetch('/api/events/done?permanent=true', { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) {
        setMessage({ text: data.message || 'Permanently deleted all.', type: 'success' });
        await fetchAllLists();
      } else {
        setMessage({ text: data.error || 'Failed to permanently delete events.', type: 'error' });
      }
    } catch {
      setMessage({ text: 'Network error permanently deleting events.', type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-[#faf6ed] border border-[#e8dbc5] w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="bg-[#500b11] text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-red-950/80 flex items-center justify-center text-amber-300">
              <Trash2 className="w-4 h-4 text-amber-300" />
            </div>
            <div>
              <h3 className="font-bold text-base">Delete Completed Events</h3>
              <p className="text-[11px] text-amber-200">Purge events marked with status &quot;DONE&quot;</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-white/10 text-white/80 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 pt-3 bg-[#f4ecdc] border-b border-[#e8dbc5] flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('active')}
            className={`px-3.5 py-2 text-xs font-bold rounded-t-xl border border-b-0 transition-colors ${
              activeTab === 'active'
                ? 'bg-[#faf6ed] text-[#500b11] border-[#e8dbc5]'
                : 'bg-transparent text-slate-600 border-transparent hover:text-slate-900'
            }`}
          >
            Completed ({events.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('deleted')}
            className={`px-3.5 py-2 text-xs font-bold rounded-t-xl border border-b-0 transition-colors inline-flex items-center gap-1.5 ${
              activeTab === 'deleted'
                ? 'bg-[#faf6ed] text-[#500b11] border-[#e8dbc5]'
                : 'bg-transparent text-slate-600 border-transparent hover:text-slate-900'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Deleted / Retrieve ({deletedEvents.length})</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-4">
          {message.text && (
            <div
              className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                message.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}
            >
              {message.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{message.text}</span>
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center p-8">
              <RefreshCw className="w-6 h-6 animate-spin text-[#500b11]" />
            </div>
          ) : activeTab === 'active' ? (
            events.length === 0 ? (
              <div className="text-center py-8 text-slate-500 space-y-2">
                <Calendar className="w-10 h-10 text-slate-300 mx-auto stroke-1" />
                <h4 className="font-bold text-sm text-slate-800">No Completed Events</h4>
                <p className="text-xs text-slate-500 max-w-xs mx-auto">
                  There are currently no events with status &quot;DONE&quot;. Events marked as UPCOMING or ACTIVE are protected.
                </p>
              </div>
            ) : (
              <>
                <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <span>
                    Found <strong>{events.length}</strong> completed event(s). Deleting moves them to the <strong>Deleted / Retrieve</strong> tab so you can restore them later.
                  </span>
                </div>

                <div className="divide-y divide-[#ebdcc8] border border-[#ebdcc8] rounded-xl bg-white/70 overflow-hidden">
                  {events.map((ev) => (
                    <div key={ev.id} className="p-3 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <span className="font-bold text-slate-900 block truncate">{ev.title}</span>
                        <span className="text-[11px] text-slate-500 block truncate">
                          {ev.venue} &bull; {new Date(ev.eventDate).toLocaleDateString()} &bull; {ev.attendeeCount} attendee(s)
                        </span>
                      </div>
                      <button
                        onClick={() => handleDeleteSingle(ev.id, ev.title)}
                        disabled={busy}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-50"
                        title="Move this completed event to Deleted Events"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )
          ) : deletedEvents.length === 0 ? (
            <div className="text-center py-8 text-slate-500 space-y-2">
              <RotateCcw className="w-10 h-10 text-slate-300 mx-auto stroke-1" />
              <h4 className="font-bold text-sm text-slate-800">No Deleted Completed Events</h4>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                Deleted completed events will appear here so you can retrieve them anytime.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#ebdcc8] border border-[#ebdcc8] rounded-xl bg-white/70 overflow-hidden">
              {deletedEvents.map((ev) => (
                <div key={ev.id} className="p-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <span className="font-bold text-slate-900 block truncate">{ev.title}</span>
                    <span className="text-[11px] text-slate-500 block truncate">
                      {ev.venue} &bull; {new Date(ev.eventDate).toLocaleDateString()} &bull; {ev.attendeeCount} attendee(s)
                    </span>
                    {ev.deletedAt && (
                      <span className="text-[10px] text-slate-400 block">
                        Deleted {new Date(ev.deletedAt).toLocaleString()}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => handleRetrieveSingle(ev.id)}
                      disabled={busy}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold disabled:opacity-50 transition-colors"
                      title="Retrieve this event"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Retrieve</span>
                    </button>
                    <button
                      onClick={() => handlePermanentDeleteSingle(ev.id, ev.title)}
                      disabled={busy}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-50"
                      title="Delete permanently"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-white/50 border-t border-[#e8dbc5] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
          >
            Close
          </button>

          {activeTab === 'active' && events.length > 0 && (
            <button
              type="button"
              onClick={handleDeleteAll}
              disabled={busy}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white flex items-center gap-1.5 shadow-sm disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{busy ? 'Moving...' : `Delete All ${events.length} Completed`}</span>
            </button>
          )}

          {activeTab === 'deleted' && deletedEvents.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePermanentDeleteAll}
                disabled={busy}
                className="px-3 py-2 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 flex items-center gap-1.5 disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Purge All</span>
              </button>
              <button
                type="button"
                onClick={handleRetrieveAll}
                disabled={busy}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 shadow-sm disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{busy ? 'Retrieving...' : `Retrieve All ${deletedEvents.length}`}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
