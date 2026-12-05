'use client';

import { useState, useEffect, useCallback } from 'react';
import { Megaphone, Pin, RefreshCw, Globe, Building2, Calendar } from 'lucide-react';

interface AnnouncementItem {
  id: string;
  title: string;
  content: string;
  category: string;
  department: string | null;
  isPinned: boolean;
  createdAt: string;
  author?: {
    name: string;
    role: string;
  };
}

export function StudentAnnouncementsView() {
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [scope, setScope] = useState<'ALL' | 'CAMPUS' | 'DEPARTMENT'>('ALL');

  const fetchAnnouncements = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/announcements', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setAnnouncements(Array.isArray(data.announcements) ? data.announcements : []);
      }
    } catch (err) {
      console.error('Failed to fetch announcements:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnnouncements();
  }, [fetchAnnouncements]);

  const filtered = announcements.filter((a) => {
    if (scope === 'CAMPUS') return !a.department;
    if (scope === 'DEPARTMENT') return Boolean(a.department);
    return true;
  });

  const campusCount = announcements.filter((a) => !a.department).length;
  const deptCount = announcements.filter((a) => Boolean(a.department)).length;

  return (
    <div className="bg-[#faf6ed] rounded-3xl border border-[#e8dbc5] p-6 sm:p-8 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#ebdcc8]">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 text-[#500b11] text-xs font-bold border border-amber-300/40 mb-1">
            <Megaphone className="w-3.5 h-3.5" />
            <span>Official Bulletins</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900">Announcements</h2>
          <p className="text-xs text-slate-600">
            Updates from the Supreme Student Council &amp; Admin for the whole campus and your department.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchAnnouncements}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-[#ebdcc8] text-xs font-bold text-slate-700 hover:bg-slate-50 transition-all self-start sm:self-auto disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#500b11]' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Scope Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'ALL', label: `All (${announcements.length})` },
          { id: 'CAMPUS', label: `Whole Campus (${campusCount})` },
          { id: 'DEPARTMENT', label: `Department (${deptCount})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setScope(tab.id as 'ALL' | 'CAMPUS' | 'DEPARTMENT')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all border ${
              scope === tab.id
                ? 'bg-[#500b11] text-white border-[#500b11] shadow-xs'
                : 'bg-white text-slate-600 border-[#ebdcc8] hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center p-12">
          <RefreshCw className="w-8 h-8 animate-spin text-[#500b11]" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-12 text-center text-slate-500 space-y-2 bg-white rounded-2xl border border-[#ebdcc8]">
          <Megaphone className="w-10 h-10 text-slate-300 mx-auto stroke-1" />
          <h3 className="font-bold text-sm text-slate-800">No Announcements Yet</h3>
          <p className="text-xs text-slate-500">
            Announcements posted by the admin for the whole campus or your department will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((ann) => (
            <div
              key={ann.id}
              className="p-5 rounded-2xl border border-[#ebdcc8] bg-white shadow-xs space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {/* Whole Campus vs Department indicator */}
                  {ann.department ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-indigo-100 text-indigo-800 border border-indigo-200">
                      <Building2 className="w-3 h-3" />
                      <span>Department: {ann.department}</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200">
                      <Globe className="w-3 h-3" />
                      <span>Whole Campus</span>
                    </span>
                  )}

                  {ann.isPinned && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 uppercase">
                      <Pin className="w-3 h-3" />
                      Pinned
                    </span>
                  )}

                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-slate-100 text-slate-600">
                    {ann.category}
                  </span>
                </div>

                <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                  <Calendar className="w-3 h-3" />
                  {new Date(ann.createdAt).toLocaleDateString()}
                </span>
              </div>

              <h3 className="font-bold text-base text-slate-900">{ann.title}</h3>
              <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line bg-slate-50/70 p-3.5 rounded-xl border border-slate-100">
                {ann.content}
              </p>

              {ann.author?.name && (
                <p className="text-[11px] text-slate-400">
                  Posted by <strong className="text-slate-600">{ann.author.name}</strong>
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
