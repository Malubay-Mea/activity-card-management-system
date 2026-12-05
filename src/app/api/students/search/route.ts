import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { decodeSession } from '@/lib/auth';
import { getSlotWindowState, isEventTimeExpired } from '@/lib/event-time';
import { detectEventSessionMode, getEffectiveSessionTimes, EventSessionMode } from '@/lib/event-session';

// GET: Search students by Student ID or Name for a specific event
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get('query')?.trim() || '';
    const eventId = searchParams.get('eventId')?.trim() || '';

    if (!query) {
      return NextResponse.json([]);
    }

    let eventDepartment: string | null = null;
    let eventSessionMode: EventSessionMode = 'BOTH';
    if (eventId) {
      const targetEvent = await prisma.event.findUnique({
        where: { id: eventId },
        select: {
          department: true,
          startTime: true,
          endTime: true,
          scanOpenAt: true,
          scanCloseAt: true,
          timeOutOpenAt: true,
          timeOutCloseAt: true,
          afternoonInOpenAt: true,
          afternoonInCloseAt: true,
          afternoonOutOpenAt: true,
          afternoonOutCloseAt: true,
        },
      });
      eventDepartment = targetEvent?.department || null;
      if (targetEvent) {
        eventSessionMode = detectEventSessionMode(targetEvent);
      }
    }

    const students = await prisma.studentProfile.findMany({
      where: {
        ...(eventDepartment ? { course: eventDepartment } : {}),
        OR: [
          { studentNumber: { contains: query } },
          { user: { name: { contains: query } } },
        ],
      },
      include: {
        user: true,
        attendances: eventId
          ? {
              where: { eventId },
            }
          : false,
      },
      take: 20,
    });

    const results = students.map((s) => {
      const attendance = s.attendances && s.attendances.length > 0 ? s.attendances[0] : null;
      const effective = getEffectiveSessionTimes(attendance, eventSessionMode);
      return {
        id: s.id,
        studentNumber: s.studentNumber,
        fullName: s.user.name,
        email: s.user.email,
        course: s.course,
        yearLevel: s.yearLevel,
        section: s.section,
        qrToken: s.qrToken,
        isPresent: Boolean(attendance),
        timeIn: effective.timeIn,
        timeOut: effective.timeOut,
        afternoonTimeIn: effective.afternoonTimeIn,
        afternoonTimeOut: effective.afternoonTimeOut,
        checkedInAt: attendance ? attendance.checkedInAt.toISOString() : null,
        attendanceId: attendance?.id || null,
        remarks: attendance?.remarks || null,
      };
    });

    return NextResponse.json(results);
  } catch (error) {
    console.error('Search students error:', error);
    return NextResponse.json({ error: 'Search failed' }, { status: 500 });
  }
}

// POST: Mark student Morning/Afternoon Time-In/Out or All-Present manually by student ID
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { eventId, studentId, studentNumber, action, remarks } = body;

    if (!eventId || (!studentId && !studentNumber)) {
      return NextResponse.json(
        { error: 'Event ID and Student ID number are required.' },
        { status: 400 }
      );
    }

    // Verify event exists
    const event = await prisma.event.findUnique({
      where: { id: eventId },
    });

    if (!event) {
      return NextResponse.json({ error: 'Target event not found.' }, { status: 404 });
    }

    // Find student by ID or studentNumber
    const student = await prisma.studentProfile.findFirst({
      where: studentId ? { id: studentId } : { studentNumber: studentNumber.trim() },
      include: { user: true },
    });

    if (!student) {
      return NextResponse.json(
        { error: `No student found with Student ID "${studentNumber}". Please check the ID number.` },
        { status: 404 }
      );
    }

    const now = new Date();
    if (action !== 'DELETE' && isEventTimeExpired(event, now)) {
      return NextResponse.json(
        { error: 'This event’s scheduled time is already done. Students can no longer be marked present.' },
        { status: 400 }
      );
    }

    const slotWindows = {
      TIME_IN: getSlotWindowState(event.scanOpenAt, event.scanCloseAt, now),
      TIME_OUT: getSlotWindowState(event.timeOutOpenAt, event.timeOutCloseAt, now),
      PM_TIME_IN: getSlotWindowState(event.afternoonInOpenAt, event.afternoonInCloseAt, now),
      PM_TIME_OUT: getSlotWindowState(event.afternoonOutOpenAt, event.afternoonOutCloseAt, now),
    };

    if (action === 'TIME_IN' && !slotWindows.TIME_IN.open) {
      return NextResponse.json(
        { error: `Morning Time-In: ${slotWindows.TIME_IN.reason}` },
        { status: 400 }
      );
    }
    if (action === 'TIME_OUT' && !slotWindows.TIME_OUT.open) {
      return NextResponse.json(
        { error: `Morning Time-Out: ${slotWindows.TIME_OUT.reason}` },
        { status: 400 }
      );
    }
    if (action === 'PM_TIME_IN' && !slotWindows.PM_TIME_IN.open) {
      return NextResponse.json(
        { error: `Afternoon Time-In: ${slotWindows.PM_TIME_IN.reason}` },
        { status: 400 }
      );
    }
    if (action === 'PM_TIME_OUT' && !slotWindows.PM_TIME_OUT.open) {
      return NextResponse.json(
        { error: `Afternoon Time-Out: ${slotWindows.PM_TIME_OUT.reason}` },
        { status: 400 }
      );
    }
    if (
      action === 'ALL_PRESENT' &&
      !slotWindows.TIME_IN.open &&
      !slotWindows.TIME_OUT.open &&
      !slotWindows.PM_TIME_IN.open &&
      !slotWindows.PM_TIME_OUT.open
    ) {
      return NextResponse.json(
        { error: 'No attendance session window is currently open. Students cannot be marked present right now.' },
        { status: 400 }
      );
    }

    const token = cookies().get('actipass_session')?.value;
    const session = token ? decodeSession(token) : null;
    const officerUser = session?.userId
      ? await prisma.user.findUnique({
          where: { id: session.userId },
          select: { id: true, role: true },
        })
      : null;
    const officerId =
      officerUser && (officerUser.role === 'OFFICER' || officerUser.role === 'ADMIN')
        ? officerUser.id
        : null;

    // Check existing attendance record
    const existing = await prisma.attendance.findUnique({
      where: {
        eventId_studentId: {
          eventId: event.id,
          studentId: student.id,
        },
      },
    });

    // ── CHOICE: ACTION === 'DELETE' (Undo Attendance) ────────────────────────
    if (action === 'DELETE') {
      if (existing) {
        await prisma.attendance.delete({ where: { id: existing.id } });
      }
      return NextResponse.json({
        success: true,
        action: 'DELETE',
        message: `Attendance cleared for ${student.user.name}.`,
      });
    }

    // ── CHOICE: ACTION === 'ALL_PRESENT' (Mark all currently open sessions present) ─────────
    if (action === 'ALL_PRESENT') {
      const sessionMode = detectEventSessionMode(event);
      if (existing) {
        const updated = await prisma.attendance.update({
          where: { id: existing.id },
          data: {
            ...(slotWindows.TIME_IN.open ? { timeIn: existing.timeIn || now } : {}),
            ...(slotWindows.TIME_OUT.open ? { timeOut: existing.timeOut || now } : {}),
            ...(slotWindows.PM_TIME_IN.open ? { afternoonTimeIn: existing.afternoonTimeIn || now } : {}),
            ...(slotWindows.PM_TIME_OUT.open ? { afternoonTimeOut: existing.afternoonTimeOut || now } : {}),
            ...(officerId ? { scannedById: officerId } : {}),
            remarks: remarks || 'Attendance verified by Student Government',
          },
        });
        const effective = getEffectiveSessionTimes(updated, sessionMode);
        return NextResponse.json({
          success: true,
          action: 'ALL_PRESENT',
          message: `✨ Active session attendance confirmed for ${student.user.name}!`,
          studentName: student.user.name,
          studentNumber: student.studentNumber,
          ...effective,
        });
      } else {
        const created = await prisma.attendance.create({
          data: {
            eventId: event.id,
            studentId: student.id,
            scannedById: officerId,
            timeIn: now,
            ...(slotWindows.TIME_OUT.open ? { timeOut: now } : {}),
            ...(slotWindows.PM_TIME_IN.open ? { afternoonTimeIn: now } : {}),
            ...(slotWindows.PM_TIME_OUT.open ? { afternoonTimeOut: now } : {}),
            checkedInAt: now,
            remarks:
              remarks ||
              (slotWindows.TIME_IN.open
                ? 'Active session attendance recorded by Student Government'
                : slotWindows.TIME_OUT.open
                  ? 'Direct Morning Time-Out recorded by Student Government'
                  : slotWindows.PM_TIME_IN.open
                    ? 'Direct Afternoon Time-In recorded by Student Government'
                    : 'Direct Afternoon Time-Out recorded by Student Government'),
          },
        });
        const effective = getEffectiveSessionTimes(created, sessionMode);
        return NextResponse.json({
          success: true,
          action: 'ALL_PRESENT',
          message: `✨ Full day attendance recorded for ${student.user.name}!`,
          studentName: student.user.name,
          studentNumber: student.studentNumber,
          ...effective,
        });
      }
    }

    // ── CHOICE: ACTION === 'TIME_OUT' (Morning Time-Out) ───────────────────────
    if (action === 'TIME_OUT') {
      if (existing) {
        const updated = await prisma.attendance.update({
          where: { id: existing.id },
          data: {
            timeOut: now,
            ...(officerId ? { scannedById: officerId } : {}),
          },
        });
        return NextResponse.json({
          success: true,
          action: 'TIME_OUT',
          message: `⬆ Morning Time-Out logged for ${student.user.name} at ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`,
          studentName: student.user.name,
          studentNumber: student.studentNumber,
          timeIn: updated.timeIn.toISOString(),
          timeOut: updated.timeOut!.toISOString(),
        });
      } else {
        const created = await prisma.attendance.create({
          data: {
            eventId: event.id,
            studentId: student.id,
            scannedById: officerId,
            timeIn: now,
            timeOut: now,
            checkedInAt: now,
            remarks: remarks || 'Direct Morning Time-Out recorded by Student Government',
          },
        });
        return NextResponse.json({
          success: true,
          action: 'TIME_OUT',
          message: `⬆ Morning Time-Out recorded for ${student.user.name}.`,
          studentName: student.user.name,
          studentNumber: student.studentNumber,
          timeIn: created.timeIn.toISOString(),
          timeOut: created.timeOut!.toISOString(),
        });
      }
    }

    // ── CHOICE: ACTION === 'PM_TIME_IN' (Afternoon Time-In) ─────────────────────
    if (action === 'PM_TIME_IN') {
      if (existing) {
        const updated = await prisma.attendance.update({
          where: { id: existing.id },
          data: {
            afternoonTimeIn: now,
            ...(officerId ? { scannedById: officerId } : {}),
            remarks: remarks || existing.remarks,
          },
        });
        return NextResponse.json({
          success: true,
          action: 'PM_TIME_IN',
          message: `⬇ Afternoon Time-In logged for ${student.user.name} at ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`,
          studentName: student.user.name,
          studentNumber: student.studentNumber,
          afternoonTimeIn: updated.afternoonTimeIn!.toISOString(),
        });
      } else {
        const created = await prisma.attendance.create({
          data: {
            eventId: event.id,
            studentId: student.id,
            scannedById: officerId,
            timeIn: now,
            afternoonTimeIn: now,
            checkedInAt: now,
            remarks: remarks || 'Direct Afternoon Time-In recorded by Student Government',
          },
        });
        return NextResponse.json({
          success: true,
          action: 'PM_TIME_IN',
          message: `⬇ Afternoon Time-In recorded for ${student.user.name}.`,
          studentName: student.user.name,
          studentNumber: student.studentNumber,
          afternoonTimeIn: created.afternoonTimeIn!.toISOString(),
        });
      }
    }

    // ── CHOICE: ACTION === 'PM_TIME_OUT' (Afternoon Time-Out) ───────────────────
    if (action === 'PM_TIME_OUT') {
      if (existing) {
        const updated = await prisma.attendance.update({
          where: { id: existing.id },
          data: {
            afternoonTimeOut: now,
            ...(officerId ? { scannedById: officerId } : {}),
            remarks: remarks || existing.remarks,
          },
        });
        return NextResponse.json({
          success: true,
          action: 'PM_TIME_OUT',
          message: `⬆ Afternoon Time-Out logged for ${student.user.name} at ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`,
          studentName: student.user.name,
          studentNumber: student.studentNumber,
          afternoonTimeOut: updated.afternoonTimeOut!.toISOString(),
        });
      } else {
        const created = await prisma.attendance.create({
          data: {
            eventId: event.id,
            studentId: student.id,
            scannedById: officerId,
            timeIn: now,
            afternoonTimeOut: now,
            checkedInAt: now,
            remarks: remarks || 'Direct Afternoon Time-Out recorded by Student Government',
          },
        });
        return NextResponse.json({
          success: true,
          action: 'PM_TIME_OUT',
          message: `⬆ Afternoon Time-Out recorded for ${student.user.name}.`,
          studentName: student.user.name,
          studentNumber: student.studentNumber,
          afternoonTimeOut: created.afternoonTimeOut!.toISOString(),
        });
      }
    }

    // ── CHOICE: ACTION === 'TIME_IN' (Morning Time-In / Arrival) ───────────────
    if (existing) {
      const updated = await prisma.attendance.update({
        where: { id: existing.id },
        data: {
          timeIn: now,
          checkedInAt: now,
          ...(officerId ? { scannedById: officerId } : {}),
          remarks: remarks || 'Morning Time-In updated by Student Government officer',
        },
      });
      return NextResponse.json({
        success: true,
        action: 'TIME_IN',
        message: `⬇ Morning Time-In re-stamped for ${student.user.name} at ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`,
        studentName: student.user.name,
        studentNumber: student.studentNumber,
        timeIn: updated.timeIn.toISOString(),
        timeOut: updated.timeOut ? updated.timeOut.toISOString() : null,
        isUpdate: true,
      });
    }

    // Fresh record
    const attendance = await prisma.attendance.create({
      data: {
        eventId: event.id,
        studentId: student.id,
        scannedById: officerId,
        timeIn: now,
        checkedInAt: now,
        remarks: remarks || 'Morning Time-In logged manually by Student Government officer',
      },
    });

    return NextResponse.json({
      success: true,
      action: 'TIME_IN',
      message: `⬇ Morning Time-In logged for ${student.user.name} (${student.studentNumber})!`,
      studentName: student.user.name,
      studentNumber: student.studentNumber,
      course: `${student.course} - ${student.yearLevel}${student.section}`,
      timeIn: attendance.timeIn.toISOString(),
      timeOut: null,
    });
  } catch (error) {
    console.error('Manual attendance error:', error);
    return NextResponse.json({ error: 'Failed to record attendance. Please try again.' }, { status: 500 });
  }
}
