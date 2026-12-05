import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { decodeSession } from '@/lib/auth';
import { sendPushNotification, getDepartmentNtfyTopic } from '@/lib/notifications';
import { getDepartmentMatchCandidates } from '@/lib/departments-constants';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const department = searchParams.get('department')?.trim();

    const token = cookies().get('actipass_session')?.value;
    const session = token ? decodeSession(token) : null;

    let whereClause: any =
      department && department !== 'ALL' ? { department } : undefined;

    // Students can ONLY receive whole-campus (null) announcements or announcements for their own department.
    if (session?.userId && session.role === 'STUDENT') {
      const student = await prisma.studentProfile.findUnique({
        where: { userId: session.userId },
        select: { course: true },
      });
      if (student?.course) {
        const candidates = getDepartmentMatchCandidates(student.course);
        whereClause = {
          OR: [{ department: null }, { department: { in: candidates } }],
        };
      } else {
        whereClause = { department: null };
      }
    }

    const announcements = await prisma.announcement.findMany({
      where: whereClause,
      include: {
        author: {
          select: {
            name: true,
            role: true,
          },
        },
      },
      orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
    });

    return NextResponse.json({ announcements });
  } catch (error: any) {
    console.error('Error fetching announcements:', error);
    return NextResponse.json({ error: 'Failed to retrieve announcements.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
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

    const body = await req.json();
    const { title, content, category, isPinned, department } = body;

    if (!title || !content) {
      return NextResponse.json({ error: 'Title and content are required.' }, { status: 400 });
    }

    const newAnnouncement = await prisma.announcement.create({
      data: {
        title: title.trim(),
        content: content.trim(),
        category: category || 'GENERAL',
        department: department?.trim() || null,
        isPinned: Boolean(isPinned),
        authorId: user.id,
      },
    });

    // Send push notification to the specific department (or all students if campus-wide)
    const deptPrefix = newAnnouncement.department ? `[${newAnnouncement.department}] ` : '';
    sendPushNotification({
      topic: getDepartmentNtfyTopic(newAnnouncement.department),
      title: `📣 ${deptPrefix}TCC Announcement: ${newAnnouncement.title}`,
      message: newAnnouncement.content.slice(0, 160),
      priority: newAnnouncement.isPinned ? 'urgent' : 'high',
      tags: ['loudspeaker', 'bell'],
    }).catch(() => {});

    return NextResponse.json({
      success: true,
      message: 'Announcement published successfully.',
      announcement: newAnnouncement,
    });
  } catch (error: any) {
    console.error('Error creating announcement:', error);
    return NextResponse.json({ error: 'Failed to post announcement.' }, { status: 500 });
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

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Announcement ID required.' }, { status: 400 });
    }

    await prisma.announcement.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, message: 'Announcement deleted.' });
  } catch (error: any) {
    console.error('Error deleting announcement:', error);
    return NextResponse.json({ error: 'Failed to delete announcement.' }, { status: 500 });
  }
}
