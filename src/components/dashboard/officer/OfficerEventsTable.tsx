import Link from 'next/link';
import { ArrowRight, UserCheck, QrCode } from 'lucide-react';

export interface EventItem {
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
}

interface OfficerEventsTableProps {
  events: EventItem[];
  onCheckInClick: (event: EventItem) => void;
}

export function OfficerEventsTable({ events, onCheckInClick }: OfficerEventsTableProps) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6">
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
        <div className="min-w-0">
          <h2 className="text-base font-bold text-slate-900">Campus Events & Turnout</h2>
          <p className="text-xs text-slate-500">
            Select an event to start recording attendance via QR code
          </p>
        </div>
        <Link
          href="/officer/events"
          className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 shrink-0"
        >
          <span>Add Event</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Mobile Card List */}
      <div className="mt-4 space-y-3 md:hidden">
        {events.map((ev) => (
          <div
            key={ev.id}
            className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="font-bold text-sm text-slate-900 block leading-snug">{ev.title}</span>
                <span className="text-[11px] text-slate-500 block mt-0.5">
                  {ev.venue} &bull; {new Date(ev.eventDate).toLocaleDateString()} &bull; {ev.startTime}
                </span>
              </div>
              {ev.isMandatory ? (
                <span className="px-2 py-0.5 rounded font-bold text-[10px] uppercase bg-rose-100 text-rose-700 shrink-0">
                  Mandatory
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded font-bold text-[10px] uppercase bg-slate-200 text-slate-700 shrink-0">
                  Optional
                </span>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-800">
                {ev.attendeeCount} / {ev.totalStudents} ({ev.turnoutRate}%)
              </span>
              <div className="flex-1 max-w-[120px] bg-slate-200 rounded-full h-1.5">
                <div
                  className="bg-indigo-600 h-1.5 rounded-full"
                  style={{ width: `${ev.turnoutRate}%` }}
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => onCheckInClick(ev)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-sm"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Mark by ID</span>
              </button>
              <Link
                href="/officer/events"
                className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-all"
              >
                <QrCode className="w-3.5 h-3.5 text-indigo-600" />
                <span>QR</span>
              </Link>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-xs font-semibold text-slate-400 uppercase tracking-wider">
              <th className="pb-3">Event Details</th>
              <th className="pb-3">Venue & Schedule</th>
              <th className="pb-3">Classification</th>
              <th className="pb-3">Attendance Turnout</th>
              <th className="pb-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {events.map((ev) => (
              <tr key={ev.id} className="hover:bg-slate-50/50 transition-colors">
                <td className="py-3.5 pr-3">
                  <span className="font-bold text-slate-800 block">{ev.title}</span>
                  <span className="text-xs text-slate-400">{ev.academicTerm}</span>
                </td>
                <td className="py-3.5 pr-3 text-xs text-slate-600">
                  <span className="font-medium block">{ev.venue}</span>
                  <span className="text-slate-400">
                    {new Date(ev.eventDate).toLocaleDateString()} &bull; {ev.startTime}
                  </span>
                </td>
                <td className="py-3.5 pr-3 text-xs">
                  {ev.isMandatory ? (
                    <span className="px-2 py-0.5 rounded font-bold text-[10px] uppercase bg-rose-100 text-rose-700">
                      Mandatory
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded font-bold text-[10px] uppercase bg-slate-100 text-slate-700">
                      Optional
                    </span>
                  )}
                </td>
                <td className="py-3.5 pr-3 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-800">
                      {ev.attendeeCount} / {ev.totalStudents}
                    </span>
                    <span className="text-slate-400 text-[11px]">({ev.turnoutRate}%)</span>
                  </div>
                  <div className="w-28 bg-slate-100 rounded-full h-1.5 mt-1.5">
                    <div
                      className="bg-indigo-600 h-1.5 rounded-full"
                      style={{ width: `${ev.turnoutRate}%` }}
                    />
                  </div>
                </td>
                <td className="py-3.5 text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => onCheckInClick(ev)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-sm"
                      title="Mark student present by student ID"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Mark by ID</span>
                    </button>
                    <Link
                      href="/officer/events"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-all"
                    >
                      <QrCode className="w-3.5 h-3.5 text-indigo-600" />
                      <span>QR</span>
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
