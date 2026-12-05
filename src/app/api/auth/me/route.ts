import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { decodeSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const sessionCookie = cookies().get('actipass_session');
    if (!sessionCookie?.value) {
      return NextResponse.json({ user: null });
    }

    const session = decodeSession(sessionCookie.value);
    if (!session?.userId) {
      // Clear malformed cookie
      cookies().set('actipass_session', '', { path: '/', maxAge: 0, expires: new Date(0) });
      return NextResponse.json({ user: null });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      include: {
        studentProfile: true,
        officerProfile: true,
      },
    });

    if (!user) {
      // Clear stale cookie for deleted/non-existent user
      cookies().set('actipass_session', '', { path: '/', maxAge: 0, expires: new Date(0) });
      return NextResponse.json({ user: null });
    }

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        studentProfile: user.studentProfile,
        officerProfile: user.officerProfile,
      },
    });
  } catch (err) {
    return NextResponse.json({ user: null });
  }
}

export async function POST() {
  // Clear cookie completely on logout
  cookies().set('actipass_session', '', {
    path: '/',
    maxAge: 0,
    expires: new Date(0),
    httpOnly: true,
  });
  return NextResponse.json({ success: true, message: 'Logged out successfully' });
}
