import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { decodeSession } from '@/lib/auth';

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

    const officer = await prisma.user.findUnique({
      where: { id: session.userId },
    });

    if (!officer || (officer.role !== 'OFFICER' && officer.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized officer access' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const typeFilter = searchParams.get('type'); // 'ALL', 'SUGGESTION', 'COMPLAINT'
    const statusFilter = searchParams.get('status'); // 'ALL', 'PENDING', 'REVIEWED', 'RESOLVED'
    const eventIdFilter = searchParams.get('eventId');
    const departmentFilter = searchParams.get('department')?.trim() || '';
    const search = searchParams.get('search')?.toLowerCase().trim() || '';

    const whereClause: any = {};

    if (typeFilter && typeFilter !== 'ALL') {
      whereClause.type = typeFilter;
    }

    if (statusFilter && statusFilter !== 'ALL') {
      whereClause.status = statusFilter;
    }

    if (eventIdFilter && eventIdFilter !== 'ALL') {
      whereClause.eventId = eventIdFilter;
    }

    const rawFeedbacks = await prisma.eventFeedback.findMany({
      where: whereClause,
      include: {
        event: {
          select: {
            id: true,
            title: true,
            venue: true,
            department: true,
            eventDate: true,
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            studentProfile: {
              select: {
                studentNumber: true,
                course: true,
                yearLevel: true,
                section: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Filter by department and/or search query if provided
    const feedbacks = rawFeedbacks.filter((fb) => {
      if (departmentFilter && departmentFilter !== 'ALL') {
        const deptLower = departmentFilter.toLowerCase();
        const studentCourse = (fb.user.studentProfile?.course || '').toLowerCase();
        const eventDept = (fb.event.department || '').toLowerCase();
        if (studentCourse !== deptLower && eventDept !== deptLower) {
          return false;
        }
      }

      if (!search) return true;
      const studentName = fb.user.name.toLowerCase();
      const studentNumber = fb.user.studentProfile?.studentNumber.toLowerCase() || '';
      const eventTitle = fb.event.title.toLowerCase();
      const subject = fb.subject?.toLowerCase() || '';
      const message = fb.message.toLowerCase();

      return (
        studentName.includes(search) ||
        studentNumber.includes(search) ||
        eventTitle.includes(search) ||
        subject.includes(search) ||
        message.includes(search)
      );
    });

    const deptBase =
      departmentFilter && departmentFilter !== 'ALL' ? feedbacks : rawFeedbacks;

    // Counts for stats
    const totalCount = deptBase.length;
    const suggestionCount = deptBase.filter((f) => f.type === 'SUGGESTION').length;
    const complaintCount = deptBase.filter((f) => f.type === 'COMPLAINT').length;
    const pendingCount = deptBase.filter((f) => f.status === 'PENDING').length;
    const resolvedCount = deptBase.filter((f) => f.status === 'RESOLVED').length;

    return NextResponse.json({
      feedbacks: feedbacks.map((fb) => ({
        id: fb.id,
        eventId: fb.eventId,
        eventTitle: fb.event.title,
        eventVenue: fb.event.venue,
        eventDate: fb.event.eventDate.toISOString(),
        type: fb.type,
        subject: fb.subject,
        message: fb.message,
        rating: fb.rating,
        isAnonymous: fb.isAnonymous,
        status: fb.status,
        adminNote: fb.adminNote,
        createdAt: fb.createdAt.toISOString(),
        studentName: fb.user.name,
        studentNumber: fb.user.studentProfile?.studentNumber || 'N/A',
        course: fb.user.studentProfile?.course || 'N/A',
        yearLevel: fb.user.studentProfile?.yearLevel || null,
        section: fb.user.studentProfile?.section || 'N/A',
      })),
      stats: {
        total: totalCount,
        suggestions: suggestionCount,
        complaints: complaintCount,
        pending: pendingCount,
        resolved: resolvedCount,
      },
    });
  } catch (error: any) {
    console.error('Error fetching officer feedback:', error);
    return NextResponse.json({ error: 'Failed to retrieve feedback list.' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const sessionCookie = cookies().get('actipass_session');
    if (!sessionCookie?.value) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const session = decodeSession(sessionCookie.value);
    if (!session?.userId) {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
    }

    const officer = await prisma.user.findUnique({
      where: { id: session.userId },
    });

    if (!officer || (officer.role !== 'OFFICER' && officer.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized officer access' }, { status: 403 });
    }

    const body = await req.json();
    const { id, status, adminNote } = body;

    if (!id) {
      return NextResponse.json({ error: 'Feedback ID required.' }, { status: 400 });
    }

    const updated = await prisma.eventFeedback.update({
      where: { id },
      data: {
        ...(status ? { status } : {}),
        ...(adminNote !== undefined ? { adminNote } : {}),
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Feedback updated successfully.',
      feedback: updated,
    });
  } catch (error: any) {
    console.error('Error updating feedback:', error);
    return NextResponse.json({ error: 'Failed to update feedback status.' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const sessionCookie = cookies().get('actipass_session');
    if (!sessionCookie?.value) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const session = decodeSession(sessionCookie.value);
    if (!session?.userId) {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
    }

    const officer = await prisma.user.findUnique({
      where: { id: session.userId },
    });

    if (!officer || (officer.role !== 'OFFICER' && officer.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized officer access' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Feedback ID required.' }, { status: 400 });
    }

    await prisma.eventFeedback.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: 'Feedback deleted successfully.',
    });
  } catch (error: any) {
    console.error('Error deleting feedback:', error);
    return NextResponse.json({ error: 'Failed to delete feedback.' }, { status: 500 });
  }
}
