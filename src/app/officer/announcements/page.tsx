'use client';

import { useState, useEffect } from 'react';
import { Megaphone, Plus, Trash2, Pin, Calendar, User, RefreshCw, AlertCircle, CheckCircle2, X, Bell } from 'lucide-react';
import { MobilePushModal } from '@/components/dashboard/officer/MobilePushModal';

interface AnnouncementItem {
  id: string;
  title: string;
  content: string;
  category: string;
  isPinned: boolean;
  createdAt: string;
  author: {
    name: string;
    role: string;
  };
}

export default function OfficerAnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create Modal
  const [showModal, setShowModal] = useState(false);
  const [showPushModal, setShowPushModal] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('GENERAL');
  const [isPinned, setIsPinned] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const fetchAnnouncements = async () => {
    setError(null);
    try {
      const res = await fetch('/api/announcements');
      if (!res.ok) throw new Error('Failed to load announcements.');
      const data = await res.json();
      setAnnouncements(data.announcements || []);
    } catch (err: any) {
      setError(err?.message || 'Error fetching announcements.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, content, category, isPinned }),
      });
      if (res.ok) {
        setTitle('');
        setContent('');
        setIsPinned(false);
        setShowModal(false);
        fetchAnnouncements();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this announcement?')) return;
    try {
      const res = await fetch(`/api/announcements?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        setAnnouncements((prev) => prev.filter((a) => a.id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-[#500b11] text-white rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 text-xs font-bold border border-amber-300/30 mb-2">
            <Megaphone className="w-3.5 h-3.5" />
            <span>Campus Bulletins</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Announcements
          </h1>
          <p className="text-xs sm:text-sm text-amber-100/90 mt-1">
            Publish event alerts, venue reminders, and official notices for student activity cards.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start md:self-auto flex-wrap">
          <button
            onClick={() => setShowPushModal(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all border border-white/20 shadow-sm"
          >
            <Bell className="w-4 h-4 text-amber-300" />
            <span>Mobile Push Alerts</span>
          </button>

          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-900 text-xs font-extrabold shadow-md transition-all"
          >
            <Plus className="w-4 h-4 text-slate-900" />
            <span>New Announcement</span>
          </button>

          <button
            onClick={() => {
              setLoading(true);
              fetchAnnouncements();
            }}
            disabled={loading}
            className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all border border-white/20 shadow-sm"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-amber-300' : ''}`} />
          </button>
        </div>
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
              fetchAnnouncements();
            }}
            className="px-3 py-1 bg-red-600 text-white rounded-lg text-xs font-bold hover:bg-red-700"
          >
            Retry
          </button>
        </div>
      )}

      {/* Announcements List */}
      <div className="space-y-4">
        {loading ? (
          <div className="flex items-center justify-center p-12 bg-white rounded-3xl border border-slate-200">
            <RefreshCw className="w-8 h-8 animate-spin text-[#500b11]" />
          </div>
        ) : announcements.length === 0 ? (
          <div className="bg-[#faf6ed] rounded-3xl border border-[#e8dbc5] p-12 text-center text-slate-500">
            <Megaphone className="w-12 h-12 text-slate-300 mx-auto mb-3 stroke-1" />
            <h3 className="font-bold text-base text-slate-800">No Announcements Published</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Broadcast updates to all students by clicking &quot;New Announcement&quot; above.
            </p>
          </div>
        ) : (
          announcements.map((item) => (
            <div
              key={item.id}
              className={`bg-[#faf6ed] rounded-2xl border p-5 sm:p-6 shadow-sm transition-all space-y-3 ${
                item.isPinned ? 'border-amber-400 bg-amber-50/20' : 'border-[#e8dbc5]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {item.isPinned && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-bold bg-amber-400 text-slate-900 shadow-sm">
                      <Pin className="w-3.5 h-3.5 fill-slate-900" />
                      <span>Pinned Bulletin</span>
                    </span>
                  )}
                  <span className="px-2.5 py-0.5 rounded-lg text-xs font-extrabold uppercase bg-[#500b11] text-white">
                    {item.category}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-400">
                    {new Date(item.createdAt).toLocaleDateString([], {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div>
                <h3 className="font-black text-base text-slate-900">{item.title}</h3>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed mt-1 whitespace-pre-line">
                  {item.content}
                </p>
              </div>

              <div className="pt-2 border-t border-[#ebdcc8] flex items-center justify-between text-xs text-slate-500">
                <span className="flex items-center gap-1.5 font-semibold">
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  Published by {item.author.name}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Mobile Push Setup & Test Modal */}
      <MobilePushModal
        isOpen={showPushModal}
        onClose={() => setShowPushModal(false)}
      />

      {/* New Announcement Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#faf6ed] border border-[#e8dbc5] w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden">
            <div className="bg-[#500b11] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-bold text-base">Create Campus Announcement</h3>
              <button
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-xl hover:bg-white/10 text-white/80 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAnnouncement} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Announcement Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Schedule Update for Intramurals 2026"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-2.5 bg-white border border-[#e8dbc5] rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#500b11]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-[#e8dbc5] rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#500b11]"
                >
                  <option value="GENERAL">General Notice</option>
                  <option value="EVENT">Activity / Event Update</option>
                  <option value="URGENT">Urgent Advisory</option>
                  <option value="CLEARANCE">Clearance Information</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Content Details *
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Enter the full text of the announcement..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full px-4 py-3 bg-white border border-[#e8dbc5] rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#500b11] resize-none"
                />
              </div>

              <div className="flex items-center gap-3 p-3 bg-white border border-[#e8dbc5] rounded-xl">
                <input
                  type="checkbox"
                  id="pinCheck"
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.target.checked)}
                  className="w-4 h-4 text-[#500b11] rounded cursor-pointer"
                />
                <label htmlFor="pinCheck" className="text-xs font-semibold text-slate-700 cursor-pointer">
                  Pin this announcement to top of the bulletin
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#500b11] hover:bg-[#680f17] text-white shadow-md disabled:opacity-50"
                >
                  {submitting ? 'Publishing...' : 'Publish Announcement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
