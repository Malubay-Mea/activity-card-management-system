import Link from 'next/link';
import { Calendar, Users, Trophy, Star } from 'lucide-react';

export interface ActivityItem {
  id: string;
  title: string;
  date: string;
  time: string;
  status: 'Ongoing' | 'Upcoming' | 'Completed';
  source?: string;
  iconType?: 'calendar' | 'users' | 'trophy' | 'star';
}

interface OfficerRecentActivitiesProps {
  activities?: ActivityItem[];
}

export function OfficerRecentActivities({ activities = [] }: OfficerRecentActivitiesProps) {
  const items = activities;

  const renderIcon = (type?: string) => {
    switch (type) {
      case 'users':
        return <Users className="w-5 h-5 text-[#500b11]" />;
      case 'trophy':
        return <Trophy className="w-5 h-5 text-[#500b11]" />;
      case 'star':
        return <Star className="w-5 h-5 text-[#500b11]" />;
      default:
        return <Calendar className="w-5 h-5 text-[#500b11]" />;
    }
  };

  const renderBadge = (status: ActivityItem['status']) => {
    switch (status) {
      case 'Ongoing':
        return (
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            Ongoing
          </span>
        );
      case 'Upcoming':
        return (
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-sky-100 text-sky-800 border border-sky-200">
            Upcoming
          </span>
        );
      case 'Completed':
      default:
        return (
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-200 text-slate-700">
            Completed
          </span>
        );
    }
  };

  return (
    <div className="bg-[#faf6ed] rounded-2xl border border-[#e8dbc5] overflow-hidden shadow-sm flex flex-col h-full">
      {/* Maroon Banner Header */}
      <div className="bg-[#500b11] text-white px-5 py-3.5 flex items-center justify-between">
        <h3 className="font-bold text-sm tracking-wide">Activities</h3>
      </div>

      {/* Activity Item Rows or Clean Empty State */}
      {items.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-500">
          <Calendar className="w-10 h-10 text-stone-300 mb-2 stroke-1" />
          <p className="text-sm font-semibold text-slate-700">No recent activities recorded</p>
          <p className="text-xs text-slate-500 mt-1">Activities will appear here once events or attendance logs are created.</p>
          <Link
            href="/officer/events"
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-[#500b11] text-amber-200 hover:text-white hover:bg-[#680f17] transition-colors shadow-sm"
          >
            <span>Create Activity</span>
            <span>&rarr;</span>
          </Link>
        </div>
      ) : (
        <div className="divide-y divide-[#ebdcc8] p-2 flex-1">
          {items.map((item) => (
            <div
              key={item.id}
              className="p-3 sm:p-3.5 flex items-center justify-between gap-3 hover:bg-white/60 rounded-xl transition-colors"
            >
              {/* Left: Icon & Details */}
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-amber-100/60 flex items-center justify-center shrink-0">
                  {renderIcon(item.iconType)}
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

              {/* Right: Status Badge */}
              <div className="shrink-0">{renderBadge(item.status)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
