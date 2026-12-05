import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { decodeSession } from '@/lib/auth';
import { isEventTimeExpired } from '@/lib/event-time';
import { getDepartmentMatchCandidates } from '@/lib/departments-constants';
import { detectEventSessionMode, getEffectiveSessionTimes } from '@/lib/event-session';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const sessionCookie = cookies().get('actipass_session');
    if (!sessionCookie?.value) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const session = decodeSession(sessionCookie.value);
    if (!session?.userId) {
      return NextResponse.json({ error: 'Invalid session token' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      include: {
        studentProfile: {
          include: {
            attendances: {
              include: {
                event: true,
                scannedBy: true,
              },
              orderBy: { timeIn: 'desc' },
            },
          },
        },
        officerProfile: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: 'User session not found' }, { status: 401 });
    }

    // If user is an officer accessing the student view
    if (user.role === 'OFFICER' || user.role === 'ADMIN') {
      return NextResponse.json({ isOfficer: true, userName: user.name });
    }

    if (!user.studentProfile) {
      return NextResponse.json({ error: 'Student profile missing' }, { status: 404 });
    }

    // Fetch campus-wide events and events for this student's department
    const deptCandidates = getDepartmentMatchCandidates(user.studentProfile.course);
    const allEvents = await prisma.event.findMany({
      where: {
        deletedAt: null,
        OR: [{ department: null }, { department: { in: deptCandidates } }],
      },
      orderBy: { eventDate: 'desc' },
    });

    const mandatoryEvents = allEvents.filter((e) => e.isMandatory);

    const student = user.studentProfile;
    const validEventIds = new Set(allEvents.map((e) => e.id));
    const validAttendances = student.attendances.filter((att) => validEventIds.has(att.eventId));
    const attendanceMap = new Map(validAttendances.map((a) => [a.eventId, a]));
    const mandatoryAttended = mandatoryEvents.filter((ev) => attendanceMap.has(ev.id)).length;
    const missedMandatoryEvents = mandatoryEvents.filter((ev) => !attendanceMap.has(ev.id));
    const isCleared = mandatoryAttended >= mandatoryEvents.length;

    // Build the full presence list — includes scan window info & AM/PM attendance
    const now = new Date();
    const eventsWithPresence = allEvents.map((ev) => {
      const att = attendanceMap.get(ev.id);
      const sessionMode = detectEventSessionMode(ev);
      const effective = getEffectiveSessionTimes(att, sessionMode);

      // Determine current scan window state
      let scanWindowStatus: 'NOT_OPEN' | 'TIMEIN_OPEN' | 'TIMEOUT_OPEN' | 'PM_TIMEIN_OPEN' | 'PM_TIMEOUT_OPEN' | 'CLOSED' = 'CLOSED';
      if (!isEventTimeExpired(ev, now)) {
        if (ev.scanOpenAt && ev.scanCloseAt && now >= ev.scanOpenAt && now <= ev.scanCloseAt) {
          scanWindowStatus = 'TIMEIN_OPEN';
        } else if (ev.timeOutOpenAt && ev.timeOutCloseAt && now >= ev.timeOutOpenAt && now <= ev.timeOutCloseAt) {
          scanWindowStatus = 'TIMEOUT_OPEN';
        } else if (ev.afternoonInOpenAt && ev.afternoonInCloseAt && now >= ev.afternoonInOpenAt && now <= ev.afternoonInCloseAt) {
          scanWindowStatus = 'PM_TIMEIN_OPEN';
        } else if (ev.afternoonOutOpenAt && ev.afternoonOutCloseAt && now >= ev.afternoonOutOpenAt && now <= ev.afternoonOutCloseAt) {
          scanWindowStatus = 'PM_TIMEOUT_OPEN';
        } else if (ev.scanOpenAt && now < ev.scanOpenAt) {
          scanWindowStatus = 'NOT_OPEN';
        }
      }

      return {
        id: ev.id,
        title: ev.title,
        venue: ev.venue,
        department: ev.department || null,
        eventDate: ev.eventDate.toISOString(),
        startTime: ev.startTime,
        endTime: ev.endTime,
        academicTerm: ev.academicTerm,
        isMandatory: ev.isMandatory,
        status: ev.status,
        sessionMode,
        // Event's QR token (shown in student scanner to verify they scanned the right code)
        qrToken: ev.qrToken,
        // Scan windows
        scanOpenAt: ev.scanOpenAt?.toISOString() || null,
        scanCloseAt: ev.scanCloseAt?.toISOString() || null,
        timeOutOpenAt: ev.timeOutOpenAt?.toISOString() || null,
        timeOutCloseAt: ev.timeOutCloseAt?.toISOString() || null,
        afternoonInOpenAt: ev.afternoonInOpenAt?.toISOString() || null,
        afternoonInCloseAt: ev.afternoonInCloseAt?.toISOString() || null,
        afternoonOutOpenAt: ev.afternoonOutOpenAt?.toISOString() || null,
        afternoonOutCloseAt: ev.afternoonOutCloseAt?.toISOString() || null,
        scanWindowStatus,
        // Presence data
        isPresent: Boolean(att),
        timeIn: effective.timeIn,
        timeOut: effective.timeOut,
        afternoonTimeIn: effective.afternoonTimeIn,
        afternoonTimeOut: effective.afternoonTimeOut,
        checkedInAt: att ? att.checkedInAt.toISOString() : null,
        verifiedBy: att?.scannedBy?.name || (att ? 'Self-Scan via QR' : null),
        remarks: att?.remarks || null,
        // Whether this is a done event (clearance printable)
        isDone: ev.status === 'DONE',
      };
    });

    // Activity Card / Clearance sheet data: matches all active/upcoming/done events for this student
    const clearanceSheet = {
      studentName: user.name,
      studentNumber: student.studentNumber,
      course: student.course,
      yearLevel: student.yearLevel,
      section: student.section,
      isCleared,
      printedAt: new Date().toISOString(),
      doneEvents: allEvents.map((ev) => {
        const att = attendanceMap.get(ev.id);
        const sessionMode = detectEventSessionMode(ev);
        const effective = getEffectiveSessionTimes(att, sessionMode);
        return {
          id: ev.id,
          title: ev.title,
          venue: ev.venue,
          department: ev.department || null,
          eventDate: ev.eventDate.toISOString(),
          startTime: ev.startTime,
          endTime: ev.endTime,
          isMandatory: ev.isMandatory,
          isPresent: Boolean(att),
          sessionMode,
          timeIn: effective.timeIn,
          timeOut: effective.timeOut,
          afternoonTimeIn: effective.afternoonTimeIn,
          afternoonTimeOut: effective.afternoonTimeOut,
        };
      }),
    };

    return NextResponse.json({
      isOfficer: false,
      student: {
        id: student.id,
        userId: user.id,
        fullName: user.name,
        email: user.email,
        studentNumber: student.studentNumber,
        course: student.course,
        yearLevel: student.yearLevel,
        section: student.section,
        qrToken: student.qrToken,
        stats: {
          totalEventsAttended: validAttendances.length,
          mandatoryAttended,
          totalMandatory: mandatoryEvents.length,
          missedCount: missedMandatoryEvents.length,
          isCleared,
        },
        attendances: validAttendances.map((att) => {
          const sessionMode = att.event ? detectEventSessionMode(att.event) : 'BOTH';
          const effective = getEffectiveSessionTimes(att, sessionMode);
          return {
            id: att.id,
            eventId: att.eventId,
            eventTitle: att.event?.title || 'Campus Event',
            venue: att.event?.venue || 'Campus Venue',
            isMandatory: Boolean(att.event?.isMandatory),
            sessionMode,
            timeIn: effective.timeIn,
            timeOut: effective.timeOut,
            afternoonTimeIn: effective.afternoonTimeIn,
            afternoonTimeOut: effective.afternoonTimeOut,
            checkedInAt: att.checkedInAt.toISOString(),
            remarks: att.remarks,
          };
        }),
        eventsPresenceList: eventsWithPresence,
        clearanceSheet,
      },
    });
  } catch (error) {
    console.error('Fetch student me error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
