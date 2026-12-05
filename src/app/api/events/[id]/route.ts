import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendPushNotification, getDepartmentNtfyTopic } from '@/lib/notifications';
import { detectEventSessionMode, getEffectiveSessionTimes } from '@/lib/event-session';

// GET — Event Details, full attendee list with timeIn/timeOut for the receipt
export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    const event = await prisma.event.findUnique({
      where: { id },
      include: {
        attendances: {
          include: {
            student: { include: { user: true } },
            scannedBy: true,
          },
          orderBy: { timeIn: 'asc' },
        },
      },
    });

    if (!event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    const totalStudents = await prisma.studentProfile.count();

    // Group attendees by course for receipt breakdown
    const courseBreakdown: Record<string, number> = {};
    event.attendances.forEach((att) => {
      const c = att.student.course || 'Unknown';
      courseBreakdown[c] = (courseBreakdown[c] || 0) + 1;
    });

    const sessionMode = detectEventSessionMode(event);

    return NextResponse.json({
      receiptNumber: `REC-${event.id.slice(-6).toUpperCase()}-${new Date(event.eventDate).getFullYear()}`,
      id: event.id,
      title: event.title,
      description: event.description,
      venue: event.venue,
      academicTerm: event.academicTerm,
      eventDate: event.eventDate.toISOString(),
      startTime: event.startTime,
      endTime: event.endTime,
      isMandatory: event.isMandatory,
      status: event.status,
      sessionMode,
      qrToken: event.qrToken,
      scanOpenAt: event.scanOpenAt?.toISOString() || null,
      scanCloseAt: event.scanCloseAt?.toISOString() || null,
      timeOutOpenAt: event.timeOutOpenAt?.toISOString() || null,
      timeOutCloseAt: event.timeOutCloseAt?.toISOString() || null,
      afternoonInOpenAt: event.afternoonInOpenAt?.toISOString() || null,
      afternoonInCloseAt: event.afternoonInCloseAt?.toISOString() || null,
      afternoonOutOpenAt: event.afternoonOutOpenAt?.toISOString() || null,
      afternoonOutCloseAt: event.afternoonOutCloseAt?.toISOString() || null,
      summary: {
        totalVerifiedAttendees: event.attendances.length,
        totalEnrolledStudents: totalStudents,
        turnoutPercentage:
          totalStudents > 0 ? Math.round((event.attendances.length / totalStudents) * 100) : 0,
        courseBreakdown,
        certifiedDate: new Date().toISOString(),
      },
      attendees: event.attendances.map((att) => {
        const effective = getEffectiveSessionTimes(att, sessionMode);
        return {
          id: att.id,
          studentNumber: att.student.studentNumber,
          fullName: att.student.user.name,
          course: att.student.course,
          yearLevel: att.student.yearLevel,
          section: att.student.section,
          timeIn: effective.timeIn,
          timeOut: effective.timeOut,
          morningTimeIn: effective.timeIn,
          morningTimeOut: effective.timeOut,
          afternoonTimeIn: effective.afternoonTimeIn,
          afternoonTimeOut: effective.afternoonTimeOut,
          checkedInAt: att.checkedInAt.toISOString(),
          verifiedBy: att.scannedBy?.name || 'Self-Scan via QR',
          remarks: att.remarks,
        };
      }),
    });
  } catch (error) {
    console.error('Fetch event summary error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

// PATCH — Officer updates event: scan windows, status (mark as ACTIVE or DONE)
export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const body = await req.json();
    const {
      title,
      description,
      venue,
      academicTerm,
      eventDate,
      startTime,
      endTime,
      isMandatory,
      status,
      scanOpenAt,
      scanCloseAt,
      timeOutOpenAt,
      timeOutCloseAt,
      afternoonInOpenAt,
      afternoonInCloseAt,
      afternoonOutOpenAt,
      afternoonOutCloseAt,
      restore,
    } = body;

    const existing = await prisma.event.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    const updated = await prisma.event.update({
      where: { id },
      data: {
        ...(restore === true && { deletedAt: null }),
        ...(title !== undefined && { title: String(title).trim() }),
        ...(description !== undefined && { description: String(description) }),
        ...(venue !== undefined && { venue: String(venue).trim() }),
        ...(academicTerm !== undefined && { academicTerm: String(academicTerm) }),
        ...(eventDate !== undefined && { eventDate: new Date(eventDate) }),
        ...(startTime !== undefined && { startTime: String(startTime) }),
        ...(endTime !== undefined && { endTime: String(endTime) }),
        ...(isMandatory !== undefined && { isMandatory: Boolean(isMandatory) }),
        ...(status !== undefined && { status }),
        ...(scanOpenAt !== undefined && { scanOpenAt: scanOpenAt ? new Date(scanOpenAt) : null }),
        ...(scanCloseAt !== undefined && { scanCloseAt: scanCloseAt ? new Date(scanCloseAt) : null }),
        ...(timeOutOpenAt !== undefined && { timeOutOpenAt: timeOutOpenAt ? new Date(timeOutOpenAt) : null }),
        ...(timeOutCloseAt !== undefined && { timeOutCloseAt: timeOutCloseAt ? new Date(timeOutCloseAt) : null }),
        ...(afternoonInOpenAt !== undefined && { afternoonInOpenAt: afternoonInOpenAt ? new Date(afternoonInOpenAt) : null }),
        ...(afternoonInCloseAt !== undefined && { afternoonInCloseAt: afternoonInCloseAt ? new Date(afternoonInCloseAt) : null }),
        ...(afternoonOutOpenAt !== undefined && { afternoonOutOpenAt: afternoonOutOpenAt ? new Date(afternoonOutOpenAt) : null }),
        ...(afternoonOutCloseAt !== undefined && { afternoonOutCloseAt: afternoonOutCloseAt ? new Date(afternoonOutCloseAt) : null }),
      },
    });

    // Notify students when attendance windows open (routed to department topic or global topic)
    const targetTopic = getDepartmentNtfyTopic(updated.department);
    const deptPrefix = updated.department ? `[${updated.department}] ` : '';

    if (scanOpenAt && (!existing.scanOpenAt || new Date(scanOpenAt) > new Date(existing.scanOpenAt))) {
      sendPushNotification({
        topic: targetTopic,
        title: `🟢 ${deptPrefix}Time-In Open: ${updated.title}`,
        message: `Attendance scanning is now active at ${updated.venue}. Scan your QR code now!`,
        priority: 'urgent',
        tags: ['white_check_mark', 'alarm_clock'],
      }).catch(() => {});
    } else if (timeOutOpenAt && (!existing.timeOutOpenAt || new Date(timeOutOpenAt) > new Date(existing.timeOutOpenAt))) {
      sendPushNotification({
        topic: targetTopic,
        title: `🟡 ${deptPrefix}Time-Out Open: ${updated.title}`,
        message: `Morning check-out is now active at ${updated.venue}. Complete your attendance!`,
        priority: 'urgent',
        tags: ['hourglass_flowing_sand', 'bell'],
      }).catch(() => {});
    } else if (afternoonInOpenAt && (!existing.afternoonInOpenAt || new Date(afternoonInOpenAt) > new Date(existing.afternoonInOpenAt))) {
      sendPushNotification({
        topic: targetTopic,
        title: `🟢 ${deptPrefix}PM Time-In Open: ${updated.title}`,
        message: `Afternoon attendance scanning is now active at ${updated.venue}. Scan your QR code now!`,
        priority: 'urgent',
        tags: ['white_check_mark', 'alarm_clock'],
      }).catch(() => {});
    } else if (afternoonOutOpenAt && (!existing.afternoonOutOpenAt || new Date(afternoonOutOpenAt) > new Date(existing.afternoonOutOpenAt))) {
      sendPushNotification({
        topic: targetTopic,
        title: `🟡 ${deptPrefix}PM Time-Out Open: ${updated.title}`,
        message: `Afternoon dismissal check-out is now active at ${updated.venue}. Complete your attendance!`,
        priority: 'urgent',
        tags: ['hourglass_flowing_sand', 'bell'],
      }).catch(() => {});
    }

    return NextResponse.json({ success: true, event: updated });
  } catch (error) {
    console.error('Update event error:', error);
    return NextResponse.json({ error: 'Failed to update event' }, { status: 500 });
  }
}

// DELETE — Soft-delete an event (or permanently remove with ?permanent=true)
export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const { searchParams } = new URL(req.url);
    const permanent = searchParams.get('permanent') === 'true';

    const existingEvent = await prisma.event.findUnique({ where: { id } });
    if (!existingEvent) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    if (permanent) {
      await prisma.event.delete({ where: { id } });
      return NextResponse.json({
        success: true,
        message: `Event "${existingEvent.title}" permanently removed.`,
      });
    }

    await prisma.event.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    return NextResponse.json({
      success: true,
      message: `Event "${existingEvent.title}" moved to Deleted Events. You can retrieve it anytime.`,
    });
  } catch (error) {
    console.error('Delete event error:', error);
    return NextResponse.json({ error: 'Failed to delete event' }, { status: 500 });
  }
}
