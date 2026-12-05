import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { decodeSession } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const { eventId, qrToken } = await req.json();

    if (!eventId || !qrToken) {
      return NextResponse.json({ error: 'Event ID and QR token are required' }, { status: 400 });
    }

    // Find the event
    const event = await prisma.event.findUnique({
      where: { id: eventId },
    });

    if (!event) {
      return NextResponse.json({ error: 'Target event not found' }, { status: 404 });
    }

    // Find student either by qrToken or fallback studentNumber
    const student = await prisma.studentProfile.findFirst({
      where: {
        OR: [
          { qrToken: qrToken },
          { studentNumber: qrToken },
        ],
      },
      include: {
        user: true,
      },
    });

    if (!student) {
      return NextResponse.json(
        { error: 'Invalid QR Code: Student record not found in system.' },
        { status: 404 }
      );
    }

    // Check if student is already scanned for this event
    const existingAttendance = await prisma.attendance.findUnique({
      where: {
        eventId_studentId: {
          eventId: event.id,
          studentId: student.id,
        },
      },
    });

    if (existingAttendance) {
      const timeStr = existingAttendance.checkedInAt.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      return NextResponse.json(
        {
          error: `Duplicate: ${student.user.name} already checked in at ${timeStr}.`,
          studentName: student.user.name,
          studentNumber: student.studentNumber,
          isDuplicate: true,
        },
        { status: 409 }
      );
    }

    // Associate the logged-in officer/admin who scanned the student
    const token = cookies().get('actipass_session')?.value;
    const session = token ? decodeSession(token) : null;
    const scannerUser = session?.userId
      ? await prisma.user.findUnique({
          where: { id: session.userId },
          select: { id: true, role: true },
        })
      : null;
    const scannerId =
      scannerUser && (scannerUser.role === 'OFFICER' || scannerUser.role === 'ADMIN')
        ? scannerUser.id
        : null;

    // Record attendance
    const attendance = await prisma.attendance.create({
      data: {
        eventId: event.id,
        studentId: student.id,
        scannedById: scannerId,
        remarks: 'Checked In via QR Scanner',
      },
    });

    return NextResponse.json({
      success: true,
      message: `Successfully verified attendance!`,
      studentName: student.user.name,
      studentNumber: student.studentNumber,
      course: `${student.course} - ${student.yearLevel}${student.section}`,
      timestamp: attendance.checkedInAt.toISOString(),
    });
  } catch (error) {
    console.error('Scan attendance error:', error);
    return NextResponse.json({ error: 'Failed to process attendance' }, { status: 500 });
  }
}
