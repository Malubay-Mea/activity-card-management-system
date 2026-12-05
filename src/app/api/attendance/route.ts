import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { decodeSession } from '@/lib/auth';
import { detectEventSessionMode, getEffectiveSessionTimes } from '@/lib/event-session';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const sessionCookie = cookies().get('actipass_session');
    if (!sessionCookie?.value) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const session = decodeSession(sessionCookie.value);
    if (!session?.userId) {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
    });

    if (!user || (user.role !== 'OFFICER' && user.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized officer access' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const eventId = searchParams.get('eventId');
    const search = searchParams.get('search')?.toLowerCase().trim() || '';

    const whereClause: any = {};
    if (eventId && eventId !== 'ALL') {
      whereClause.eventId = eventId;
    }

    const records = await prisma.attendance.findMany({
      where: whereClause,
      include: {
        event: {
          select: {
            id: true,
            title: true,
            venue: true,
            department: true,
            eventDate: true,
            startTime: true,
            endTime: true,
            isMandatory: true,
            scanOpenAt: true,
            scanCloseAt: true,
            timeOutOpenAt: true,
            timeOutCloseAt: true,
            afternoonInOpenAt: true,
            afternoonInCloseAt: true,
            afternoonOutOpenAt: true,
            afternoonOutCloseAt: true,
          },
        },
        student: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
        scannedBy: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { timeIn: 'desc' },
    });

    const filtered = records.filter((r) => {
      if (!search) return true;
      const studentName = r.student.user.name.toLowerCase();
      const studentNumber = r.student.studentNumber.toLowerCase();
      const course = r.student.course.toLowerCase();
      const eventTitle = r.event.title.toLowerCase();
      return (
        studentName.includes(search) ||
        studentNumber.includes(search) ||
        course.includes(search) ||
        eventTitle.includes(search)
      );
    });

    // Also get all events for dropdown filter
    const events = await prisma.event.findMany({
      where: { deletedAt: null },
      select: {
        id: true,
        title: true,
        venue: true,
        department: true,
        eventDate: true,
        startTime: true,
        endTime: true,
        isMandatory: true,
        status: true,
        scanOpenAt: true,
        scanCloseAt: true,
        timeOutOpenAt: true,
        timeOutCloseAt: true,
        afternoonInOpenAt: true,
        afternoonInCloseAt: true,
        afternoonOutOpenAt: true,
        afternoonOutCloseAt: true,
      },
      orderBy: { eventDate: 'desc' },
    });

    const formattedAttendances = filtered.map((r) => {
      const sessionMode = detectEventSessionMode(r.event);
      const effective = getEffectiveSessionTimes(r, sessionMode);
      return {
        id: r.id,
        eventId: r.eventId,
        eventTitle: r.event.title,
        eventDepartment: r.event.department || null,
        eventDate: r.event.eventDate.toISOString(),
        eventVenue: r.event.venue,
        isMandatory: r.event.isMandatory,
        sessionMode,
        studentId: r.studentId,
        studentNumber: r.student.studentNumber,
        studentName: r.student.user.name,
        studentEmail: r.student.user.email,
        course: r.student.course,
        yearLevel: r.student.yearLevel,
        section: r.student.section,
        timeIn: effective.timeIn,
        timeOut: effective.timeOut,
        afternoonTimeIn: effective.afternoonTimeIn,
        afternoonTimeOut: effective.afternoonTimeOut,
        remarks: r.remarks || 'Checked In via QR',
        scannedByName: r.scannedBy?.name || 'Self-Scanned QR',
      };
    });

    const totalCheckIns = formattedAttendances.length;
    const totalTimedOut = formattedAttendances.filter((r) =>
      r.sessionMode === 'AFTERNOON'
        ? Boolean(r.afternoonTimeOut)
        : r.sessionMode === 'MORNING'
        ? Boolean(r.timeOut)
        : Boolean(r.timeOut || r.afternoonTimeOut)
    ).length;

    return NextResponse.json({
      attendances: formattedAttendances,
      events: events.map((e) => ({
        id: e.id,
        title: e.title,
        venue: e.venue,
        department: e.department || null,
        eventDate: e.eventDate.toISOString(),
        isMandatory: e.isMandatory,
        status: e.status,
        sessionMode: detectEventSessionMode(e),
        scanOpenAt: e.scanOpenAt?.toISOString() || null,
        scanCloseAt: e.scanCloseAt?.toISOString() || null,
        timeOutOpenAt: e.timeOutOpenAt?.toISOString() || null,
        timeOutCloseAt: e.timeOutCloseAt?.toISOString() || null,
        afternoonInOpenAt: e.afternoonInOpenAt?.toISOString() || null,
        afternoonInCloseAt: e.afternoonInCloseAt?.toISOString() || null,
        afternoonOutOpenAt: e.afternoonOutOpenAt?.toISOString() || null,
        afternoonOutCloseAt: e.afternoonOutCloseAt?.toISOString() || null,
      })),
      stats: {
        totalCheckIns,
        totalTimedOut,
        pendingTimeOut: totalCheckIns - totalTimedOut,
      },
    });
  } catch (error: any) {
    console.error('Error fetching attendance logs:', error);
    return NextResponse.json({ error: 'Failed to retrieve attendance logs.' }, { status: 500 });
  }
}
