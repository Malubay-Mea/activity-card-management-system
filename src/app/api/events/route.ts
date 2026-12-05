import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateEventQRToken } from '@/lib/auth';
import { sendPushNotification, getDepartmentNtfyTopic } from '@/lib/notifications';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const department = searchParams.get('department')?.trim();
    const deletedOnly = searchParams.get('deleted') === 'true';

    const whereClause: any = {
      deletedAt: deletedOnly ? { not: null } : null,
    };

    if (department === 'WHOLE_SCHOOL') {
      whereClause.department = null;
    } else if (department && department !== 'ALL') {
      whereClause.department = department;
    }

    const events = await prisma.event.findMany({
      where: whereClause,
      orderBy: deletedOnly ? { deletedAt: 'desc' } : { eventDate: 'desc' },
      include: {
        _count: {
          select: { attendances: true },
        },
      },
    });

    const totalStudents = await prisma.studentProfile.count();

    const formatted = events.map((event) => ({
      id: event.id,
      title: event.title,
      description: event.description,
      venue: event.venue,
      department: event.department,
      academicTerm: event.academicTerm,
      eventDate: event.eventDate.toISOString(),
      startTime: event.startTime,
      endTime: event.endTime,
      isMandatory: event.isMandatory,
      status: event.status,
      deletedAt: event.deletedAt?.toISOString() || null,
      // Event's own unique QR code (students scan this to attend)
      qrToken: event.qrToken,
      // Scan window for time-in (Morning AM)
      scanOpenAt: event.scanOpenAt?.toISOString() || null,
      scanCloseAt: event.scanCloseAt?.toISOString() || null,
      // Scan window for time-out (Morning AM)
      timeOutOpenAt: event.timeOutOpenAt?.toISOString() || null,
      timeOutCloseAt: event.timeOutCloseAt?.toISOString() || null,
      // Scan windows for Afternoon (PM)
      afternoonInOpenAt: event.afternoonInOpenAt?.toISOString() || null,
      afternoonInCloseAt: event.afternoonInCloseAt?.toISOString() || null,
      afternoonOutOpenAt: event.afternoonOutOpenAt?.toISOString() || null,
      afternoonOutCloseAt: event.afternoonOutCloseAt?.toISOString() || null,
      attendeeCount: event._count.attendances,
      totalStudents,
      turnoutRate: totalStudents > 0 ? Math.round((event._count.attendances / totalStudents) * 100) : 0,
    }));

    return NextResponse.json(formatted);
  } catch (error) {
    console.error('Failed to fetch events:', error);
    return NextResponse.json({ error: 'Failed to fetch events' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      title,
      description,
      venue,
      department,
      academicTerm,
      eventDate,
      startTime,
      endTime,
      isMandatory,
      points,
      fineAmount,
      scanOpenAt,
      scanCloseAt,
      timeOutOpenAt,
      timeOutCloseAt,
      afternoonInOpenAt,
      afternoonInCloseAt,
      afternoonOutOpenAt,
      afternoonOutCloseAt,
    } = body;

    if (!title || !venue || !eventDate) {
      return NextResponse.json({ error: 'Title, venue, and date are required' }, { status: 400 });
    }

    // Auto-generate a unique QR token for this event
    const qrToken = generateEventQRToken(title);

    const newEvent = await prisma.event.create({
      data: {
        title,
        description: description || '',
        venue,
        department: department?.trim() || null,
        academicTerm: academicTerm || '1st Sem 2026-2027',
        eventDate: new Date(eventDate),
        startTime: startTime || '08:00 AM',
        endTime: endTime || '05:00 PM',
        isMandatory: isMandatory !== undefined ? Boolean(isMandatory) : true,
        points: 0,
        fineAmount: 0,
        status: 'UPCOMING',
        qrToken,
        scanOpenAt: scanOpenAt ? new Date(scanOpenAt) : null,
        scanCloseAt: scanCloseAt ? new Date(scanCloseAt) : null,
        timeOutOpenAt: timeOutOpenAt ? new Date(timeOutOpenAt) : null,
        timeOutCloseAt: timeOutCloseAt ? new Date(timeOutCloseAt) : null,
        afternoonInOpenAt: afternoonInOpenAt ? new Date(afternoonInOpenAt) : null,
        afternoonInCloseAt: afternoonInCloseAt ? new Date(afternoonInCloseAt) : null,
        afternoonOutOpenAt: afternoonOutOpenAt ? new Date(afternoonOutOpenAt) : null,
        afternoonOutCloseAt: afternoonOutCloseAt ? new Date(afternoonOutCloseAt) : null,
      },
    });

    // Notify all students via Push Notification (Browser, Mobile App, Lock-Screen)
    const formattedDate = new Date(newEvent.eventDate).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const typeLabel = newEvent.isMandatory ? 'MANDATORY Event' : 'Campus Event';

    const deptPrefix = newEvent.department ? `[${newEvent.department}] ` : '';
    sendPushNotification({
      topic: getDepartmentNtfyTopic(newEvent.department),
      title: `📅 ${newEvent.isMandatory ? '🚨 ' : ''}${deptPrefix}New ${typeLabel}: ${newEvent.title}`,
      message: `${newEvent.title} is scheduled on ${formattedDate} (${newEvent.startTime} - ${newEvent.endTime}) at ${newEvent.venue}. Check your ActiPass for attendance details!`,
      priority: newEvent.isMandatory ? 'urgent' : 'high',
      tags: ['calendar', 'mortar_board', 'school', 'tada'],
      clickUrl: `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/student`,
    }).catch((err) => {
      console.warn('[PushNotification] Error dispatching push to students:', err);
    });

    return NextResponse.json(newEvent, { status: 201 });
  } catch (error) {
    console.error('Failed to create event:', error);
    return NextResponse.json({ error: 'Failed to create event' }, { status: 500 });
  }
}
