'use client';

import { Sun, CloudSun, CalendarDays } from 'lucide-react';
import { EventSessionMode, detectEventSessionMode } from '@/lib/event-session';

export type { EventSessionMode };
export { detectEventSessionMode };

export interface SessionTimeFields {
  timeInOpen: string;
  timeInClose: string;
  timeOutOpen: string;
  timeOutClose: string;
  pmTimeInOpen: string;
  pmTimeInClose: string;
  pmTimeOutOpen: string;
  pmTimeOutClose: string;
}

export const DEFAULT_AM_TIMES = {
  timeInOpen: '07:30',
  timeInClose: '09:00',
  timeOutOpen: '11:30',
  timeOutClose: '12:30',
};

export const DEFAULT_PM_TIMES = {
  pmTimeInOpen: '12:45',
  pmTimeInClose: '13:45',
  pmTimeOutOpen: '16:30',
  pmTimeOutClose: '17:30',
};

/**
 * Converts session time fields into API ISO payloads, nulling out disabled sessions.
 */
export function buildSessionWindowPayloads(
  mode: EventSessionMode,
  dateStr: string,
  fields: SessionTimeFields,
  combineDateTime: (dateStr: string, timeStr: string) => string | null
) {
  const includeAm = mode === 'MORNING' || mode === 'BOTH';
  const includePm = mode === 'AFTERNOON' || mode === 'BOTH';

  return {
    scanOpenAt: includeAm ? combineDateTime(dateStr, fields.timeInOpen) : null,
    scanCloseAt: includeAm ? combineDateTime(dateStr, fields.timeInClose) : null,
    timeOutOpenAt: includeAm ? combineDateTime(dateStr, fields.timeOutOpen) : null,
    timeOutCloseAt: includeAm ? combineDateTime(dateStr, fields.timeOutClose) : null,
    afternoonInOpenAt: includePm ? combineDateTime(dateStr, fields.pmTimeInOpen) : null,
    afternoonInCloseAt: includePm ? combineDateTime(dateStr, fields.pmTimeInClose) : null,
    afternoonOutOpenAt: includePm ? combineDateTime(dateStr, fields.pmTimeOutOpen) : null,
    afternoonOutCloseAt: includePm ? combineDateTime(dateStr, fields.pmTimeOutClose) : null,
  };
}

interface EventSessionSelectorProps {
  value: EventSessionMode;
  onChange: (mode: EventSessionMode) => void;
}

const SESSION_OPTIONS: Array<{
  id: EventSessionMode;
  label: string;
  sublabel: string;
  icon: typeof Sun;
}> = [
  { id: 'MORNING', label: 'Morning', sublabel: 'AM Only', icon: Sun },
  { id: 'AFTERNOON', label: 'Afternoon', sublabel: 'PM Only', icon: CloudSun },
  { id: 'BOTH', label: 'Both', sublabel: 'AM & PM', icon: CalendarDays },
];

/**
 * Allows officers/admins to choose whether an event runs in the Morning, Afternoon, or Both.
 */
export function EventSessionSelector({ value, onChange }: EventSessionSelectorProps) {
  return (
    <div className="space-y-1.5">
      <span className="text-xs font-bold text-slate-700 block">
        Event Session Schedule *
      </span>
      <div className="grid grid-cols-3 gap-2">
        {SESSION_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const active = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange(opt.id)}
              className={`p-2.5 rounded-xl border text-center transition-all flex flex-col items-center justify-center gap-0.5 ${
                active
                  ? 'bg-[#500b11] text-white border-[#500b11] shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-amber-300 hover:bg-amber-50/50'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-amber-300' : 'text-amber-600'}`} />
              <span className="text-xs font-bold leading-tight">{opt.label}</span>
              <span className={`text-[10px] ${active ? 'text-amber-200' : 'text-slate-400'}`}>
                {opt.sublabel}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
