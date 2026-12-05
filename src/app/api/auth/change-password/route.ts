import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { decodeSession, hashPassword, verifyPassword } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const token = cookies().get('actipass_session')?.value;
    const session = token ? decodeSession(token) : null;

    if (!session?.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const currentPassword = body.currentPassword || '';
    const newPassword = body.newPassword || '';

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { error: 'Current password and new password are required.' },
        { status: 400 }
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: 'New password must be at least 6 characters long.' },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    const isCurrentValid = verifyPassword(currentPassword, user.passwordHash);
    if (!isCurrentValid) {
      return NextResponse.json(
        { error: 'Current password is incorrect.' },
        { status: 400 }
      );
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: hashPassword(newPassword),
        resetCodeHash: null,
        resetCodeExpiry: null,
        resetCodeSentAt: null,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Your password has been updated.',
    });
  } catch (error) {
    console.error('[ChangePassword] Error:', error);
    return NextResponse.json(
      { error: 'Unable to update password right now.' },
      { status: 500 }
    );
  }
}
