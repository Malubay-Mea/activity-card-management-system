import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword } from '@/lib/auth';
import { isMailerConfigured, sendPasswordResetEmail } from '@/lib/mailer';

const COOLDOWN_MS = 60 * 1000; // 60 seconds between OTP requests per account
const EXPIRY_MS = 15 * 60 * 1000; // 15 minutes

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const cleanIdentifier = (body.identifier || body.email || '').trim();

    if (!cleanIdentifier) {
      return NextResponse.json(
        { error: 'Please enter your registered email address or Student ID.' },
        { status: 400 }
      );
    }

    if (!isMailerConfigured()) {
      return NextResponse.json(
        {
          error:
            'Gmail OTP sender is not configured yet. Add SMTP_USER and SMTP_PASS in .env and restart the server.',
        },
        { status: 503 }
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

    const genericSuccess = NextResponse.json({
      success: true,
      message:
        'If an account matches that email or Student ID, a 6-digit OTP has been sent to its Gmail/email.',
    });

    if (!user) {
      return genericSuccess;
    }

    if (user.resetCodeSentAt && Date.now() - user.resetCodeSentAt.getTime() < COOLDOWN_MS) {
      const secondsLeft = Math.ceil(
        (COOLDOWN_MS - (Date.now() - user.resetCodeSentAt.getTime())) / 1000
      );
      return NextResponse.json(
        { error: `Please wait ${secondsLeft} seconds before requesting another OTP.` },
        { status: 429 }
      );
    }

    const code = crypto.randomInt(100000, 1000000).toString();
    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetCodeHash: hashPassword(code),
        resetCodeExpiry: new Date(Date.now() + EXPIRY_MS),
        resetCodeSentAt: new Date(),
      },
    });

    try {
      await sendPasswordResetEmail({
        to: user.email,
        name: user.name,
        code,
      });
    } catch (mailError) {
      // Revert cooldown/code if sending failed so the user can retry after fixing SMTP
      await prisma.user.update({
        where: { id: user.id },
        data: {
          resetCodeHash: null,
          resetCodeExpiry: null,
          resetCodeSentAt: null,
        },
      }).catch(() => {});
      throw mailError;
    }

    return genericSuccess;
  } catch (error: unknown) {
    console.error('[ForgotPassword] Error:', error);
    const mailErr = error as { code?: string; responseCode?: number } | null;
    if (mailErr?.code === 'EAUTH' || mailErr?.responseCode === 535) {
      return NextResponse.json(
        {
          error:
            'Gmail rejected the SMTP login (535). Please update SMTP_USER and generate a new Gmail App Password for SMTP_PASS in .env, then restart the server.',
        },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to send OTP email. Please check your SMTP settings and try again.' },
      { status: 500 }
    );
  }
}
