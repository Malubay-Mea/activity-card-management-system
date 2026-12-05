export type EventSessionMode = 'MORNING' | 'AFTERNOON' | 'BOTH';

export interface EventWindowLike {
  startTime?: string | null;
  endTime?: string | null;
  scanOpenAt?: string | Date | null;
  scanCloseAt?: string | Date | null;
  timeOutOpenAt?: string | Date | null;
  timeOutCloseAt?: string | Date | null;
  afternoonInOpenAt?: string | Date | null;
  afternoonInCloseAt?: string | Date | null;
  afternoonOutOpenAt?: string | Date | null;
  afternoonOutCloseAt?: string | Date | null;
}

function parseMinutes(timeStr?: string | null): number | null {
  if (!timeStr) return null;
  const trimmed = timeStr.trim();
  const match = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const period = match[3]?.toUpperCase();
  if (period === 'PM' && hours !== 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

/**
 * Determines whether an event runs in the Morning (AM), Afternoon (PM), or Both.
 */
export function detectEventSessionMode(ev: EventWindowLike): EventSessionMode {
  const hasAm = Boolean(ev.scanOpenAt || ev.scanCloseAt || ev.timeOutOpenAt || ev.timeOutCloseAt);
  const hasPm = Boolean(
    ev.afternoonInOpenAt || ev.afternoonInCloseAt || ev.afternoonOutOpenAt || ev.afternoonOutCloseAt
  );

  if (hasAm && !hasPm) return 'MORNING';
  if (hasPm && !hasAm) return 'AFTERNOON';
  if (hasAm && hasPm) return 'BOTH';

  // Fallback when no scan windows are configured: infer from startTime / endTime
  const startMins = parseMinutes(ev.startTime);
  const endMins = parseMinutes(ev.endTime);
  if (startMins !== null && startMins >= 12 * 60) return 'AFTERNOON';
  if (endMins !== null && endMins <= 12 * 60 + 30) return 'MORNING';

  return 'BOTH';
}

function toIso(val?: string | Date | null): string | null {
  if (!val) return null;
  return val instanceof Date ? val.toISOString() : val;
}

/**
 * Normalizes stored attendance timestamps for a given event session mode,
 * preventing Prisma's default `timeIn` from appearing on Afternoon-only events.
 */
export function getEffectiveSessionTimes(
  att:
    | {
        timeIn?: string | Date | null;
        timeOut?: string | Date | null;
        afternoonTimeIn?: string | Date | null;
        afternoonTimeOut?: string | Date | null;
        remarks?: string | null;
      }
    | null
    | undefined,
  sessionMode: EventSessionMode
): {
  timeIn: string | null;
  timeOut: string | null;
  afternoonTimeIn: string | null;
  afternoonTimeOut: string | null;
} {
  if (!att) {
    return { timeIn: null, timeOut: null, afternoonTimeIn: null, afternoonTimeOut: null };
  }

  const remarks = att.remarks || '';
  const isNonMorningStart =
    remarks.startsWith('Morning Time-Out via QR') ||
    remarks.startsWith('Afternoon Time-In via QR') ||
    remarks.startsWith('Afternoon Time-Out via QR') ||
    remarks.startsWith('Direct Morning Time-Out') ||
    remarks.startsWith('Direct Afternoon Time-In') ||
    remarks.startsWith('Direct Afternoon Time-Out');

  const rawTimeIn = isNonMorningStart ? null : toIso(att.timeIn);
  const rawTimeOut = toIso(att.timeOut);
  const rawPmIn = toIso(att.afternoonTimeIn);
  const rawPmOut = toIso(att.afternoonTimeOut);

  if (sessionMode === 'MORNING') {
    return {
      timeIn: rawTimeIn,
      timeOut: rawTimeOut,
      afternoonTimeIn: null,
      afternoonTimeOut: null,
    };
  }

  if (sessionMode === 'AFTERNOON') {
    return {
      timeIn: null,
      timeOut: null,
      afternoonTimeIn: rawPmIn,
      afternoonTimeOut: rawPmOut,
    };
  }

  return {
    timeIn: rawTimeIn,
    timeOut: rawTimeOut,
    afternoonTimeIn: rawPmIn,
    afternoonTimeOut: rawPmOut,
  };
}
