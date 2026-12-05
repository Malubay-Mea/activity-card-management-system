import Link from 'next/link';
import { Calendar } from 'lucide-react';
import type { ActivityItem } from './OfficerRecentActivities';

interface OfficerUpcomingEventsProps {
  events?: ActivityItem[];
}

export function OfficerUpcomingEvents({ events = [] }: OfficerUpcomingEventsProps) {
  return (
    <div className="bg-[#faf6ed] rounded-2xl border border-[#e8dbc5] overflow-hidden shadow-sm flex flex-col h-full">
      {/* Maroon Banner Header */}
      <div className="bg-[#500b11] text-white px-5 py-3.5 flex items-center justify-between">
        <h3 className="font-bold text-sm tracking-wide">Upcoming Events</h3>
        <Link
          href="/officer/events"
          className="text-xs font-semibold text-amber-200 hover:text-white flex items-center gap-1 transition-colors"
        >
          <span>View All</span>
          <span>&rarr;</span>
        </Link>
      </div>

      {events.length > 0 ? (
        <div className="divide-y divide-[#ebdcc8] p-2 flex-1">
          {events.map((item) => (
            <div
              key={item.id}
              className="p-3 sm:p-3.5 flex items-center justify-between gap-3 hover:bg-white/60 rounded-xl transition-colors"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-amber-100/60 flex items-center justify-center shrink-0">
                  <Calendar className="w-5 h-5 text-[#500b11]" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-sm text-slate-900 truncate">
                      {item.title}
                    </span>
                    {item.source && (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100/80 text-[#500b11] border border-amber-200/80 shrink-0">
                        {item.source}
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-slate-500 block truncate">
                    {item.date} &bull; {item.time}
                  </span>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-sky-100 text-sky-800 border border-sky-200 shrink-0">
                Upcoming
              </span>
            </div>
          ))}
        </div>
      ) : (
        /* Body: Illustrated Calendar & Clock with leaves matching screenshot */
        <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-8 text-center min-h-[220px]">
        {/* Autumn Calendar & Clock Illustration */}
        <div className="relative mb-4">
          <svg
            className="w-40 h-32 sm:w-48 sm:h-36 drop-shadow-md"
            viewBox="0 0 240 180"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Autumn golden leaves in backdrop */}
            <path
              d="M50 140 C40 110 50 90 70 85 C85 100 80 130 50 140 Z"
              fill="#e6a82c"
              opacity="0.8"
            />
            <path
              d="M60 150 C45 130 55 110 75 115 C85 130 75 155 60 150 Z"
              fill="#c27d1a"
              opacity="0.7"
            />
            <path
              d="M190 145 C205 125 195 105 175 110 C165 125 175 150 190 145 Z"
              fill="#d49b27"
              opacity="0.75"
            />

            {/* Desktop Flip Calendar (Maroon & White) */}
            <rect x="75" y="40" width="110" height="95" rx="12" fill="#500b11" />
            <rect x="75" y="62" width="110" height="73" rx="8" fill="#ffffff" />
            {/* Calendar spiral rings */}
            <rect x="90" y="32" width="5" height="16" rx="2.5" fill="#2b0509" />
            <rect x="110" y="32" width="5" height="16" rx="2.5" fill="#2b0509" />
            <rect x="130" y="32" width="5" height="16" rx="2.5" fill="#2b0509" />
            <rect x="150" y="32" width="5" height="16" rx="2.5" fill="#2b0509" />
            <rect x="170" y="32" width="5" height="16" rx="2.5" fill="#2b0509" />

            {/* Calendar date grid placeholder */}
            <rect x="88" y="75" width="12" height="8" rx="2" fill="#e2d6c3" />
            <rect x="106" y="75" width="12" height="8" rx="2" fill="#e2d6c3" />
            <rect x="124" y="75" width="12" height="8" rx="2" fill="#e2d6c3" />
            <rect x="142" y="75" width="12" height="8" rx="2" fill="#e2d6c3" />
            <rect x="160" y="75" width="12" height="8" rx="2" fill="#e2d6c3" />

            <rect x="88" y="90" width="12" height="8" rx="2" fill="#e2d6c3" />
            <rect x="106" y="90" width="12" height="8" rx="2" fill="#e2d6c3" />
            <rect x="124" y="90" width="12" height="8" rx="2" fill="#d49b27" />
            <rect x="142" y="90" width="12" height="8" rx="2" fill="#500b11" />
            <rect x="160" y="90" width="12" height="8" rx="2" fill="#e2d6c3" />

            {/* Circular Clock overlay in front */}
            <circle cx="165" cy="120" r="28" fill="#ffffff" stroke="#500b11" strokeWidth="5" />
            {/* Clock hands */}
            <path
              d="M165 120 L165 104"
              stroke="#500b11"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <path
              d="M165 120 L177 125"
              stroke="#500b11"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle cx="165" cy="120" r="3" fill="#d49b27" />
          </svg>
        </div>

        {/* Text descriptions matching screenshot */}
        <h4 className="font-bold text-slate-900 text-sm sm:text-base">
          No upcoming events yet.
        </h4>
        <p className="italic text-xs text-slate-500 mt-1">
          Check back later for new activities!
        </p>
      </div>
      )}
    </div>
  );
}
