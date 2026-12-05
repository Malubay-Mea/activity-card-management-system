import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { decodeSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const eventId = params.id;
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
      include: { studentProfile: true },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const isOfficer = user.role === 'OFFICER' || user.role === 'ADMIN';

    // If officer, return all feedback for this event; if student, return their submissions
    const feedbacks = await prisma.eventFeedback.findMany({
      where: {
        eventId,
        ...(isOfficer ? {} : { userId: user.id }),
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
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

    return NextResponse.json({
      feedbacks: feedbacks.map((fb) => ({
        id: fb.id,
        eventId: fb.eventId,
        type: fb.type,
        subject: fb.subject,
        message: fb.message,
        rating: fb.rating,
        isAnonymous: fb.isAnonymous,
        status: fb.status,
        adminNote: fb.adminNote,
        createdAt: fb.createdAt.toISOString(),
        studentName: fb.isAnonymous && !isOfficer ? 'Anonymous' : fb.user.name,
        studentNumber: fb.isAnonymous && !isOfficer ? 'Hidden' : fb.user.studentProfile?.studentNumber,
      })),
    });
  } catch (error: any) {
    console.error('Error fetching event feedback:', error);
    return NextResponse.json(
      { error: 'Failed to fetch event feedback.' },
      { status: 500 }
    );
  }
}

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const eventId = params.id;
    const sessionCookie = cookies().get('actipass_session');
    if (!sessionCookie?.value) {
      return NextResponse.json(
        { error: 'You must be logged in to leave feedback.' },
        { status: 401 }
      );
    }

    const session = decodeSession(sessionCookie.value);
    if (!session?.userId) {
      return NextResponse.json({ error: 'Invalid session.' }, { status: 401 });
    }

    const event = await prisma.event.findUnique({
      where: { id: eventId },
    });

    if (!event) {
      return NextResponse.json({ error: 'Target event not found.' }, { status: 404 });
    }

    const body = await req.json();
    const { type, subject, message, rating, isAnonymous } = body;

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return NextResponse.json(
        { error: 'Please enter a message for your suggestion or complaint.' },
        { status: 400 }
      );
    }

    const validTypes = ['SUGGESTION', 'COMPLAINT'];
    const feedbackType = validTypes.includes(type) ? type : 'SUGGESTION';

    const newFeedback = await prisma.eventFeedback.create({
      data: {
        eventId,
        userId: session.userId,
        type: feedbackType,
        subject: subject?.trim() || null,
        message: message.trim(),
        rating: typeof rating === 'number' && rating >= 1 && rating <= 5 ? rating : null,
        isAnonymous: Boolean(isAnonymous),
        status: 'PENDING',
      },
    });

    return NextResponse.json({
      success: true,
      message: `${feedbackType === 'SUGGESTION' ? 'Suggestion' : 'Complaint'} submitted successfully. Thank you for your feedback!`,
      feedback: newFeedback,
    });
  } catch (error: any) {
    console.error('Error submitting feedback:', error);
    return NextResponse.json(
      { error: 'Failed to submit feedback. Please try again.' },
      { status: 500 }
    );
  }
}
