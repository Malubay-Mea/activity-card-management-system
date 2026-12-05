import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { decodeSession } from '@/lib/auth';
import { isEventTimeExpired } from '@/lib/event-time';
import { detectEventSessionMode, EventSessionMode } from '@/lib/event-session';

const SESSION_MODE_LABELS: Record<EventSessionMode, string> = {
  MORNING: 'Morning Only',
  AFTERNOON: 'Afternoon Only',
  BOTH: 'Morning & Afternoon (Both)',
};

/**
 * POST /api/events/[id]/attend
 * Handles student self-scanning for Morning and Afternoon sessions:
 * - Morning Time-In (AM In)
 * - Morning Time-Out (AM Out)
 * - Afternoon Time-In (PM In)
 * - Afternoon Time-Out (PM Out)
 */
export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id: eventId } = params;
    const body = await req.json();
    const { qrToken } = body;

    // 1. Authenticate the student from session cookie
    const sessionCookie = cookies().get('actipass_session');
    if (!sessionCookie?.value) {
      return NextResponse.json({ error: 'You must be logged in to scan an event QR.' }, { status: 401 });
    }

    const session = decodeSession(sessionCookie.value);
    if (!session?.userId) {
      return NextResponse.json({ error: 'Invalid session.' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      include: { studentProfile: true },
    });

    if (!user || user.role !== 'STUDENT' || !user.studentProfile) {
      return NextResponse.json({ error: 'Only students can scan event QR codes.' }, { status: 403 });
    }

    const studentId = user.studentProfile.id;

    // 2. Validate the event
    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event) {
      return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
    }

    if (event.qrToken !== qrToken) {
      return NextResponse.json({ error: 'Invalid QR code for this event.' }, { status: 400 });
    }

    if (event.status === 'DONE' || event.status === 'CANCELLED') {
      return NextResponse.json({ error: 'This event is already finished. No more check-ins allowed.' }, { status: 400 });
    }

    const now = new Date();
    if (isEventTimeExpired(event, now)) {
      return NextResponse.json(
        { error: 'This event’s scheduled time has already ended. QR scanning is closed.' },
        { status: 400 }
      );
    }

    // Helper to check if now is strictly inside a window
    const isInWindow = (open: Date | null, close: Date | null) => {
      if (!open || !close) return false;
      return now >= open && now <= close;
    };

    const hasConfiguredWindows = Boolean(
      (event.scanOpenAt && event.scanCloseAt) ||
        (event.timeOutOpenAt && event.timeOutCloseAt) ||
        (event.afternoonInOpenAt && event.afternoonInCloseAt) ||
        (event.afternoonOutOpenAt && event.afternoonOutCloseAt)
    );
    const sessionMode = detectEventSessionMode(event);
    const sessionLabel = SESSION_MODE_LABELS[sessionMode];

    // 3. Load existing attendance record (if any)
    const existing = await prisma.attendance.findUnique({
      where: { eventId_studentId: { eventId, studentId } },
    });

    // 4. Identify target scan session
    let targetSlot: 'AM_IN' | 'AM_OUT' | 'PM_IN' | 'PM_OUT' | null = null;

    if (isInWindow(event.scanOpenAt, event.scanCloseAt)) {
      targetSlot = 'AM_IN';
    } else if (isInWindow(event.timeOutOpenAt, event.timeOutCloseAt)) {
      targetSlot = 'AM_OUT';
    } else if (isInWindow(event.afternoonInOpenAt, event.afternoonInCloseAt)) {
      targetSlot = 'PM_IN';
    } else if (isInWindow(event.afternoonOutOpenAt, event.afternoonOutCloseAt)) {
      targetSlot = 'PM_OUT';
    } else if (hasConfiguredWindows) {
      return NextResponse.json(
        { error: 'QR scanning is closed right now. Please scan during an active time window.' },
        { status: 400 }
      );
    } else {
      // When no explicit windows are configured, infer next unrecorded slot within the event's sessionMode
      const hour = now.getHours();
      const hasAmIn = Boolean(
        existing?.timeIn &&
          !existing.remarks?.startsWith('Afternoon') &&
          !existing.remarks?.startsWith('Morning Time-Out')
      );

      if (sessionMode === 'MORNING') {
        if (!existing || !hasAmIn) targetSlot = 'AM_IN';
        else if (!existing.timeOut) targetSlot = 'AM_OUT';
      } else if (sessionMode === 'AFTERNOON') {
        if (!existing || !existing.afternoonTimeIn) targetSlot = 'PM_IN';
        else if (!existing.afternoonTimeOut) targetSlot = 'PM_OUT';
      } else {
        if (!existing) {
          targetSlot = hour >= 12 ? 'PM_IN' : 'AM_IN';
        } else if (!hasAmIn && hour < 12) {
          targetSlot = 'AM_IN';
        } else if (!existing.timeOut && hour < 13) {
          targetSlot = 'AM_OUT';
        } else if (!existing.afternoonTimeIn && hour >= 12 && hour < 15) {
          targetSlot = 'PM_IN';
        } else if (!existing.afternoonTimeOut && hour >= 14) {
          targetSlot = 'PM_OUT';
        } else {
          if (!existing.timeOut) targetSlot = 'AM_OUT';
          else if (!existing.afternoonTimeIn) targetSlot = 'PM_IN';
          else if (!existing.afternoonTimeOut) targetSlot = 'PM_OUT';
          else targetSlot = null;
        }
      }
    }

    if (!targetSlot) {
      const doneMessage =
        sessionMode === 'MORNING'
          ? 'Morning Time-In and Time-Out are already completed for this event!'
          : sessionMode === 'AFTERNOON'
          ? 'Afternoon Time-In and Time-Out are already completed for this event!'
          : 'All attendance check-ins (Morning & Afternoon) are already completed for this event!';
      return NextResponse.json(
        { error: doneMessage, scanType: 'COMPLETED' },
        { status: 409 }
      );
    }

    // ── Execute Attendance Update for the targeted session ──
    if (targetSlot === 'AM_IN') {
      const alreadyHasAmIn = Boolean(
        existing?.timeIn &&
          !existing.remarks?.startsWith('Afternoon') &&
          !existing.remarks?.startsWith('Morning Time-Out')
      );
      if (alreadyHasAmIn) {
        return NextResponse.json({ error: 'You have already recorded Morning Time-In.', scanType: 'DUPLICATE' }, { status: 409 });
      }
      if (!existing) {
        await prisma.attendance.create({
          data: {
            eventId,
            studentId,
            timeIn: now,
            checkedInAt: now,
            remarks: 'Morning Time-In via QR',
          },
        });
      } else {
        await prisma.attendance.update({
          where: { id: existing.id },
          data: { timeIn: now, remarks: 'Morning Time-In via QR' },
        });
      }
      return NextResponse.json({
        success: true,
        scanType: 'AM_IN',
        scanLabel: 'Morning Time-In',
        sessionMode,
        sessionLabel,
        eventTitle: event.title,
        department: event.department || null,
        message: `☀️ Morning Time-In recorded for ${event.title}! Welcome, ${user.name}!`,
        studentName: user.name,
        timestamp: now.toISOString(),
      });
    }

    if (targetSlot === 'AM_OUT') {
      if (existing?.timeOut) {
        return NextResponse.json({ error: 'You have already recorded Morning Time-Out.', scanType: 'DUPLICATE' }, { status: 409 });
      }
      if (!existing) {
        await prisma.attendance.create({
          data: {
            eventId,
            studentId,
            timeIn: now,
            timeOut: now,
            checkedInAt: now,
            remarks: 'Morning Time-Out via QR',
          },
        });
      } else {
        await prisma.attendance.update({
          where: { id: existing.id },
          data: { timeOut: now },
        });
      }
      return NextResponse.json({
        success: true,
        scanType: 'AM_OUT',
        scanLabel: 'Morning Time-Out',
        sessionMode,
        sessionLabel,
        eventTitle: event.title,
        department: event.department || null,
        message: `☀️ Morning Time-Out recorded for ${event.title}! Enjoy your lunch break, ${user.name}!`,
        studentName: user.name,
        timestamp: now.toISOString(),
      });
    }

    if (targetSlot === 'PM_IN') {
      if (existing?.afternoonTimeIn) {
        return NextResponse.json({ error: 'You have already recorded Afternoon Time-In.', scanType: 'DUPLICATE' }, { status: 409 });
      }
      if (!existing) {
        await prisma.attendance.create({
          data: {
            eventId,
            studentId,
            timeIn: now,
            afternoonTimeIn: now,
            checkedInAt: now,
            remarks: 'Afternoon Time-In via QR',
          },
        });
      } else {
        await prisma.attendance.update({
          where: { id: existing.id },
          data: { afternoonTimeIn: now },
        });
      }
      return NextResponse.json({
        success: true,
        scanType: 'PM_IN',
        scanLabel: 'Afternoon Time-In',
        sessionMode,
        sessionLabel,
        eventTitle: event.title,
        department: event.department || null,
        message: `🌤️ Afternoon Time-In recorded for ${event.title}! Welcome back, ${user.name}!`,
        studentName: user.name,
        timestamp: now.toISOString(),
      });
    }

    if (targetSlot === 'PM_OUT') {
      if (existing?.afternoonTimeOut) {
        return NextResponse.json({ error: 'You have already recorded Afternoon Time-Out.', scanType: 'DUPLICATE' }, { status: 409 });
      }
      if (!existing) {
        await prisma.attendance.create({
          data: {
            eventId,
            studentId,
            timeIn: now,
            afternoonTimeOut: now,
            checkedInAt: now,
            remarks: 'Afternoon Time-Out via QR',
          },
        });
      } else {
        await prisma.attendance.update({
          where: { id: existing.id },
          data: { afternoonTimeOut: now },
        });
      }
      return NextResponse.json({
        success: true,
        scanType: 'PM_OUT',
        scanLabel: 'Afternoon Time-Out',
        sessionMode,
        sessionLabel,
        eventTitle: event.title,
        department: event.department || null,
        message: `🌤️ Afternoon Time-Out recorded for ${event.title}! Event concluded. Great job, ${user.name}! 🎉`,
        studentName: user.name,
        timestamp: now.toISOString(),
      });
    }

    return NextResponse.json({ error: 'Could not record attendance scan.' }, { status: 400 });
  } catch (error) {
    console.error('Event attend error:', error);
    return NextResponse.json({ error: 'Server error during attendance scan.' }, { status: 500 });
  }
}
