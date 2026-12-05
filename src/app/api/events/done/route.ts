import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import { decodeSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const showDeleted = searchParams.get('deleted') === 'true';

    const doneEvents = await prisma.event.findMany({
      where: {
        status: 'DONE',
        deletedAt: showDeleted ? { not: null } : null,
      },
      select: {
        id: true,
        title: true,
        venue: true,
        eventDate: true,
        status: true,
        deletedAt: true,
        _count: {
          select: { attendances: true },
        },
      },
      orderBy: showDeleted ? { deletedAt: 'desc' } : { eventDate: 'desc' },
    });

    return NextResponse.json({
      count: doneEvents.length,
      events: doneEvents.map((e) => ({
        id: e.id,
        title: e.title,
        venue: e.venue,
        eventDate: e.eventDate.toISOString(),
        status: e.status,
        deletedAt: e.deletedAt?.toISOString() || null,
        attendeeCount: e._count.attendances,
      })),
    });
  } catch (error: any) {
    console.error('Error fetching done events:', error);
    return NextResponse.json({ error: 'Failed to fetch completed events.' }, { status: 500 });
  }
}

async function requireOfficerOrAdmin() {
  const sessionCookie = cookies().get('actipass_session');
  if (!sessionCookie?.value) {
    return { error: NextResponse.json({ error: 'Not authenticated' }, { status: 401 }) };
  }
  const session = decodeSession(sessionCookie.value);
  if (!session?.userId) {
    return { error: NextResponse.json({ error: 'Invalid session' }, { status: 401 }) };
  }

  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!user || (user.role !== 'OFFICER' && user.role !== 'ADMIN')) {
    return { error: NextResponse.json({ error: 'Unauthorized officer access' }, { status: 403 }) };
  }

  return { user };
}

export async function DELETE(req: Request) {
  try {
    const auth = await requireOfficerOrAdmin();
    if (auth.error) return auth.error;

    const { searchParams } = new URL(req.url);
    const specificId = searchParams.get('id');
    const permanent = searchParams.get('permanent') === 'true';

    if (specificId) {
      const target = await prisma.event.findUnique({ where: { id: specificId } });
      if (!target) {
        return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
      }
      if (target.status !== 'DONE') {
        return NextResponse.json({ error: 'Only completed events (status: DONE) can be deleted via this action.' }, { status: 400 });
      }

      if (permanent) {
        await prisma.event.delete({ where: { id: specificId } });
        return NextResponse.json({
          success: true,
          message: `Completed event "${target.title}" was permanently deleted.`,
        });
      }

      await prisma.event.update({
        where: { id: specificId },
        data: { deletedAt: new Date() },
      });
      return NextResponse.json({
        success: true,
        message: `Completed event "${target.title}" was moved to Deleted Events.`,
      });
    }

    if (permanent) {
      const deleteResult = await prisma.event.deleteMany({
        where: { status: 'DONE', deletedAt: { not: null } },
      });
      return NextResponse.json({
        success: true,
        message: `Permanently deleted ${deleteResult.count} completed event(s).`,
        deletedCount: deleteResult.count,
      });
    }

    // Soft-delete ALL active events that are marked as DONE
    const updateResult = await prisma.event.updateMany({
      where: { status: 'DONE', deletedAt: null },
      data: { deletedAt: new Date() },
    });

    if (updateResult.count === 0) {
      return NextResponse.json({
        success: true,
        message: 'There are no completed (DONE) events to delete.',
        deletedCount: 0,
      });
    }

    return NextResponse.json({
      success: true,
      message: `Moved ${updateResult.count} completed event(s) to Deleted Events.`,
      deletedCount: updateResult.count,
    });
  } catch (error: any) {
    console.error('Error deleting done events:', error);
    return NextResponse.json({ error: 'Failed to delete completed events.' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const auth = await requireOfficerOrAdmin();
    if (auth.error) return auth.error;

    const body = await req.json().catch(() => ({}));
    const specificId = typeof body?.id === 'string' ? body.id : null;

    if (specificId) {
      const target = await prisma.event.findUnique({ where: { id: specificId } });
      if (!target) {
        return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
      }
      if (target.status !== 'DONE') {
        return NextResponse.json({ error: 'Only completed events (status: DONE) can be retrieved here.' }, { status: 400 });
      }

      await prisma.event.update({
        where: { id: specificId },
        data: { deletedAt: null },
      });
      return NextResponse.json({
        success: true,
        message: `Retrieved completed event "${target.title}".`,
      });
    }

    const restoreResult = await prisma.event.updateMany({
      where: { status: 'DONE', deletedAt: { not: null } },
      data: { deletedAt: null },
    });

    return NextResponse.json({
      success: true,
      message: `Retrieved ${restoreResult.count} completed event(s).`,
      restoredCount: restoreResult.count,
    });
  } catch (error: any) {
    console.error('Error retrieving done events:', error);
    return NextResponse.json({ error: 'Failed to retrieve completed events.' }, { status: 500 });
  }
}
