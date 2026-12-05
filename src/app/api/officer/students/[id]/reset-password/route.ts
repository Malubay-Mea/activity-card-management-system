import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { decodeSession, hashPassword } from '@/lib/auth';

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const token = cookies().get('actipass_session')?.value;
    const session = token ? decodeSession(token) : null;

    if (!session || (session.role !== 'OFFICER' && session.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const customPassword = typeof body.newPassword === 'string' ? body.newPassword.trim() : '';

    if (customPassword && customPassword.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters long.' },
        { status: 400 }
      );
    }

    const student = await prisma.studentProfile.findUnique({
      where: { id: params.id },
      include: { user: true },
    });

    if (!student) {
      return NextResponse.json({ error: 'Student not found.' }, { status: 404 });
    }

    const finalPassword =
      customPassword || `TCC${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    await prisma.user.update({
      where: { id: student.userId },
      data: {
        passwordHash: hashPassword(finalPassword),
        resetCodeHash: null,
        resetCodeExpiry: null,
        resetCodeSentAt: null,
      },
    });

    return NextResponse.json({
      success: true,
      password: finalPassword,
      studentName: student.user.name,
    });
  } catch (error) {
    console.error('[OfficerResetPassword] Error:', error);
    return NextResponse.json(
      { error: 'Failed to reset student password.' },
      { status: 500 }
    );
  }
}
