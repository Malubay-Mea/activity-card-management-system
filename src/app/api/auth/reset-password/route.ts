import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword, verifyPassword } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const cleanIdentifier = (body.identifier || body.email || '').trim();
    const code = (body.code || '').trim();
    const newPassword = body.newPassword || '';

    if (!cleanIdentifier || !code || !newPassword) {
      return NextResponse.json(
        { error: 'Email/Student ID, 6-digit code, and new password are all required.' },
        { status: 400 }
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: 'New password must be at least 6 characters long.' },
        { status: 400 }
      );
    }

    let user = await prisma.user.findUnique({
      where: { email: cleanIdentifier.toLowerCase() },
    });

    if (!user) {
      const student = await prisma.studentProfile.findUnique({
        where: { studentNumber: cleanIdentifier },
        include: { user: true },
      });
      if (student) {
        user = student.user;
      }
    }

    if (
      !user ||
      !user.resetCodeHash ||
      !user.resetCodeExpiry ||
      user.resetCodeExpiry.getTime() < Date.now()
    ) {
      return NextResponse.json(
        { error: 'Invalid or expired reset code. Please request a new one.' },
        { status: 400 }
      );
    }

    const isCodeValid = verifyPassword(code, user.resetCodeHash);
    if (!isCodeValid) {
      return NextResponse.json(
        { error: 'Invalid reset code. Please check the 6-digit code and try again.' },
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
      message: 'Your password has been reset. You can now sign in with your new password.',
    });
  } catch (error) {
    console.error('[ResetPassword] Error:', error);
    return NextResponse.json(
      { error: 'Unable to reset password right now. Please try again.' },
      { status: 500 }
    );
  }
}
