'use client';

import { useState, useEffect } from 'react';
import { OfficerHeroBanner } from '@/components/dashboard/officer/OfficerHeroBanner';
import { OfficerRecentActivities, ActivityItem } from '@/components/dashboard/officer/OfficerRecentActivities';
import { OfficerUpcomingEvents } from '@/components/dashboard/officer/OfficerUpcomingEvents';
import { ManualCheckInModal } from '@/components/ManualCheckInModal';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface EventItem {
  id: string;
  title: string;
  venue: string;
  academicTerm: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  isMandatory: boolean;
  status: string;
  attendeeCount: number;
  totalStudents: number;
  turnoutRate: number;
  scanOpenAt?: string | null;
  scanCloseAt?: string | null;
  timeOutOpenAt?: string | null;
  timeOutCloseAt?: string | null;
  afternoonInOpenAt?: string | null;
  afternoonInCloseAt?: string | null;
  afternoonOutOpenAt?: string | null;
  afternoonOutCloseAt?: string | null;
}

export default function OfficerDashboard() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [officerName, setOfficerName] = useState('Admin');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checkInEvent, setCheckInEvent] = useState<EventItem | null>(null);

  const loadData = async () => {
    setError(null);
    try {
      const [eventsRes, authRes] = await Promise.all([
        fetch('/api/events'),
        fetch('/api/auth/me'),
      ]);

      if (!eventsRes.ok) {
        throw new Error('Failed to load dashboard data from server.');
      }

      const [eventsData, authData] = await Promise.all([
        eventsRes.json(),
        authRes.ok ? authRes.json() : Promise.resolve(null),
      ]);

      if (Array.isArray(eventsData)) setEvents(eventsData);
      if (authData?.user?.name) setOfficerName(authData.user.name);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Unable to connect to server. Please check your network and try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-10 h-10 border-4 border-[#500b11] border-t-amber-400 rounded-full animate-spin" />
      </div>
    );
  }

  const toLocalDateKey = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const todayKey = toLocalDateKey(new Date());

  const iconTypes: Array<'calendar' | 'users' | 'trophy' | 'star'> = ['calendar', 'users', 'trophy', 'star'];
  const mapToActivityItem = (ev: any, index: number, forcedStatus?: ActivityItem['status']): ActivityItem => {
    let status: ActivityItem['status'] = forcedStatus || 'Completed';
    if (!forcedStatus) {
      if (ev.status === 'ACTIVE') status = 'Ongoing';
      else if (ev.status === 'UPCOMING') status = 'Upcoming';
    }
    return {
      id: ev.id,
      title: ev.title,
      date: new Date(ev.eventDate).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }),
      time: ev.startTime || '9:00 AM',
      status,
      source: ev.department ? ev.department : 'Whole-School',
      iconType: iconTypes[index % iconTypes.length],
    };
  };

  // Recent Activities: events that are currently ongoing (ACTIVE or happening today and not DONE)
  const ongoingTodayEvents = events.filter((ev) => {
    if (ev.status === 'DONE') return false;
    if (ev.status === 'ACTIVE') return true;
    const evKey = toLocalDateKey(new Date(ev.eventDate));
    return evKey === todayKey;
  });
  const formattedActivities: ActivityItem[] = ongoingTodayEvents
    .slice(0, 4)
    .map((ev, index) => mapToActivityItem(ev, index, ev.status === 'ACTIVE' ? 'Ongoing' : 'Ongoing'));

  // Upcoming Events: events that will NOT happen today (future dates, not DONE/ACTIVE)
  const upcomingOtherDayEvents = events
    .filter((ev) => {
      if (ev.status === 'DONE' || ev.status === 'ACTIVE') return false;
      const evKey = toLocalDateKey(new Date(ev.eventDate));
      return evKey > todayKey;
    })
    .sort((a, b) => new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime());
  const formattedUpcoming: ActivityItem[] = upcomingOtherDayEvents
    .slice(0, 4)
    .map((ev, index) => mapToActivityItem(ev, index, 'Upcoming'));

  return (
    <div className="space-y-6">
      {/* Error Banner with Retry */}
      {error && (
        <div className="flex items-center justify-between gap-3 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm shadow-sm animate-fadeIn">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
            <span className="font-medium">{error}</span>
          </div>
          <button
            onClick={() => {
              setLoading(true);
              loadData();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-600 text-white hover:bg-red-700 transition-colors shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* 1. Hero Architectural Welcome Banner: "Welcome back, Admin" */}
      <OfficerHeroBanner userName={officerName} />

      {/* 2. Two-Column Layout: "Recent Activities" (Left) & "Upcoming Events" (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Column: Recent Activities */}
        <div className="lg:col-span-7">
          <OfficerRecentActivities activities={formattedActivities} />
        </div>

        {/* Right Column: Upcoming Events */}
        <div className="lg:col-span-5">
          <OfficerUpcomingEvents events={formattedUpcoming} />
        </div>
      </div>

      {/* Manual Check-in Modal dialog if triggered */}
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
          onAttendanceChanged={loadData}
        />
      )}
    </div>
  );
}
