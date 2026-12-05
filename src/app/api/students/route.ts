import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getDepartmentMatchCandidates } from '@/lib/departments-constants';

export async function GET() {
  try {
    const mandatoryEvents = await prisma.event.findMany({
      where: { isMandatory: true, deletedAt: null },
      select: { id: true, department: true },
    });

    const students = await prisma.studentProfile.findMany({
      include: {
        user: true,
        attendances: {
          include: {
            event: true,
          },
        },
      },
      orderBy: { studentNumber: 'asc' },
    });

    const report = students.map((student) => {
      const deptCandidates = new Set(getDepartmentMatchCandidates(student.course));
      const applicableMandatory = mandatoryEvents.filter(
        (ev) => !ev.department || deptCandidates.has(ev.department)
      );
      const validAttendances = student.attendances.filter(
        (att) =>
          att.event &&
          att.event.deletedAt === null &&
          (!att.event.department || deptCandidates.has(att.event.department))
      );
      const attendedEventIds = new Set(validAttendances.map((a) => a.eventId));
      const attendedMandatory = applicableMandatory.filter((ev) => attendedEventIds.has(ev.id)).length;
      const missedMandatoryEvents = applicableMandatory.filter((ev) => !attendedEventIds.has(ev.id));
      const isCleared = attendedMandatory >= applicableMandatory.length;

      return {
        id: student.id,
        userId: student.userId,
        studentNumber: student.studentNumber,
        fullName: student.user.name,
        email: student.user.email,
        course: student.course,
        yearLevel: student.yearLevel,
        section: student.section,
        qrToken: student.qrToken,
        stats: {
          totalEventsAttended: validAttendances.length,
          mandatoryAttended: attendedMandatory,
          totalMandatory: applicableMandatory.length,
          missedCount: missedMandatoryEvents.length,
          isCleared,
        },
        attendances: validAttendances.map((att) => ({
          id: att.id,
          eventId: att.eventId,
          eventTitle: att.event.title,
          venue: att.event.venue,
          isMandatory: att.event.isMandatory,
          checkedInAt: att.checkedInAt.toISOString(),
          remarks: att.remarks,
        })),
      };
    });

    return NextResponse.json(report);
  } catch (error) {
    console.error('Failed to load students clearance report:', error);
    return NextResponse.json({ error: 'Failed to load report' }, { status: 500 });
  }
}
