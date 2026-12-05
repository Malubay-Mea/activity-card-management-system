/**
 * Parses an event's date + endTime (supports "17:00" and "05:00 PM") into a local Date.
 */
export function parseEventEndDateTime(eventDate: Date, endTime: string): Date | null {
  if (!eventDate || !endTime) return null;
  const trimmed = endTime.trim();
  const match = trimmed.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
  if (!match) return null;

  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const meridiem = match[3]?.toUpperCase();

  if (meridiem === 'PM' && hours < 12) hours += 12;
  if (meridiem === 'AM' && hours === 12) hours = 0;

  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;

  const d = new Date(eventDate);
  d.setHours(hours, minutes, 59, 999);
  return isNaN(d.getTime()) ? null : d;
}

/**
 * Returns true when an event is DONE, CANCELLED, or its scheduled date/endTime has already passed.
 */
export function isEventTimeExpired(
  event: { status: string; eventDate: Date; endTime: string },
  now: Date = new Date()
): boolean {
  if (event.status === 'DONE' || event.status === 'CANCELLED') {
    return true;
  }

  const endDateTime = parseEventEndDateTime(event.eventDate, event.endTime);
  if (endDateTime && now > endDateTime) {
    return true;
  }

  return false;
}

/**
 * Checks whether a specific scan/attendance window is open at `now`.
 */
export function getSlotWindowState(
  openAt: Date | string | null | undefined,
  closeAt: Date | string | null | undefined,
  now: Date = new Date()
): { open: boolean; status: 'OPEN' | 'NOT_OPEN' | 'ENDED'; reason?: string } {
  const openDate = openAt ? new Date(openAt) : null;
  const closeDate = closeAt ? new Date(closeAt) : null;

  if (openDate && !isNaN(openDate.getTime()) && now < openDate) {
    return {
      open: false,
      status: 'NOT_OPEN',
      reason: `Window has not opened yet (opens at ${openDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}).`,
    };
  }

  if (closeDate && !isNaN(closeDate.getTime()) && now > closeDate) {
    return {
      open: false,
      status: 'ENDED',
      reason: `Window already ended at ${closeDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`,
    };
  }

  return { open: true, status: 'OPEN' };
}
