import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { verifyPassword, encodeSession } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: 'Invalid request format. Please provide valid login credentials.' },
        { status: 400 }
      );
    }

    const rawIdentifier = body.email || body.username || body.identifier;
    const rawPassword = body.password;

    if (!rawIdentifier?.trim() && !rawPassword) {
      return NextResponse.json(
        { error: 'Please enter both your username/email and password.' },
        { status: 400 }
      );
    }

    if (!rawIdentifier?.trim()) {
      return NextResponse.json(
        { error: 'Username or email address is required.' },
        { status: 400 }
      );
    }

    if (!rawPassword) {
      return NextResponse.json(
        { error: 'Password is required.' },
        { status: 400 }
      );
    }

    const cleanIdentifier = rawIdentifier.trim();
    const emailCandidate = cleanIdentifier.toLowerCase();
    const password = rawPassword;

    // 1. Try finding user by email
    let user = await prisma.user.findUnique({
      where: { email: emailCandidate },
      include: {
        studentProfile: true,
        officerProfile: true,
      },
    });

    // 2. If not found by email, try matching by studentNumber (username)
    if (!user) {
      const studentProfile = await prisma.studentProfile.findUnique({
        where: { studentNumber: cleanIdentifier },
        include: {
          user: {
            include: {
              studentProfile: true,
              officerProfile: true,
            },
          },
        },
      });

      if (studentProfile?.user) {
        user = studentProfile.user;
      }
    }

    // 3. If still not found, try matching by name case-insensitively
    if (!user) {
      const userByName = await prisma.user.findFirst({
        where: {
          name: {
            equals: cleanIdentifier,
          },
        },
        include: {
          studentProfile: true,
          officerProfile: true,
        },
      });
      if (userByName) {
        user = userByName;
      }
    }

    if (!user) {
      return NextResponse.json(
        {
          error: `No account found for "${cleanIdentifier}". Please check your username/email or register an account.`,
        },
        { status: 401 }
      );
    }

    // Verify password against stored passwordHash securely
    const isPasswordValid = user.passwordHash
      ? verifyPassword(password, user.passwordHash)
      : false;

    if (!isPasswordValid) {
      return NextResponse.json(
        {
          error: 'Incorrect password. Please check your credentials and try again.',
        },
        { status: 401 }
      );
    }

    // Set session cookie (strictly destroyed when browser/system is closed)
    cookies().set('actipass_session', encodeSession({ userId: user.id, role: user.role }), {
      httpOnly: true,
      path: '/',
      sameSite: 'lax',
    });

    return NextResponse.json({
      success: true,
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
    console.error('Login error:', err);
    return NextResponse.json(
      { error: 'An unexpected server error occurred during authentication. Please try again.' },
      { status: 500 }
    );
  }
}
