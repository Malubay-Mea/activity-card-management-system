import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { hashPassword, getOfficerPasscode, generateStudentQRToken, encodeSession } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      role,
      fullName,
      email: rawEmail,
      password,
      // Student-specific fields
      studentNumber: rawStudentNumber,
      course,
      yearLevel,
      section,
      // Officer-specific fields
      officerPasscode,
      position,
      department,
    } = body;

    // 1. Basic validation
    if (!fullName?.trim() || !rawEmail?.trim() || !password || !role) {
      return NextResponse.json(
        { error: 'Full name, email, password, and role are all required.' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters long.' },
        { status: 400 }
      );
    }

    const email = rawEmail.trim().toLowerCase();

    // 2. Check if email is already registered
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return NextResponse.json(
        {
          error: `An account with "${email}" already exists. Please go to the Sign In page to log in.`,
        },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(password);

    // 3. STUDENT REGISTRATION FLOW
    if (role === 'STUDENT') {
      const studentNumber = (rawStudentNumber || '').trim();

      if (!studentNumber || !course?.trim() || !yearLevel) {
        return NextResponse.json(
          { error: 'Student ID number, degree program/course, and year level are required for student accounts.' },
          { status: 400 }
        );
      }

      // Check if student number is already taken
      const existingStudent = await prisma.studentProfile.findUnique({
        where: { studentNumber },
      });

      if (existingStudent) {
        return NextResponse.json(
          {
            error: `Student ID "${studentNumber}" is already registered. If this is your account, please sign in.`,
          },
          { status: 409 }
        );
      }

      const qrToken = generateStudentQRToken(studentNumber);

      const user = await prisma.user.create({
        data: {
          name: fullName.trim(),
          email,
          passwordHash,
          role: 'STUDENT',
          studentProfile: {
            create: {
              studentNumber,
              course: course.trim(),
              yearLevel: Number(yearLevel) || 1,
              section: (section || 'A').trim().toUpperCase(),
              qrToken,
            },
          },
        },
        include: {
          studentProfile: true,
        },
      });

      // Set session cookie (RFC 6265 compliant base64url token)
      cookies().set('actipass_session', encodeSession({ userId: user.id, role: user.role }), {
        httpOnly: true,
        path: '/',
        maxAge: 60 * 60 * 24 * 7, // 7 days
        sameSite: 'lax',
      });

      return NextResponse.json({
        success: true,
        message: 'Student account created successfully!',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          studentProfile: user.studentProfile,
        },
      });
    }

    // 4. STUDENT GOVERNMENT OFFICER REGISTRATION FLOW
    if (role === 'OFFICER') {
      const enteredPasscode = (officerPasscode || '').trim();

      if (!enteredPasscode) {
        return NextResponse.json(
          {
            error: 'Student Government authorization passcode is required to create an officer account.',
          },
          { status: 403 }
        );
      }

      const activeSecretPasscode = await getOfficerPasscode();

      if (enteredPasscode !== activeSecretPasscode.trim()) {
        return NextResponse.json(
          {
            error: `Invalid Council Authorization Passcode. (Development default: ${activeSecretPasscode})`,
          },
          { status: 403 }
        );
      }

      const user = await prisma.user.create({
        data: {
          name: fullName.trim(),
          email,
          passwordHash,
          role: 'OFFICER',
          officerProfile: {
            create: {
              position: (position || 'SSC Attendance Officer').trim(),
              department: (department || 'Supreme Student Council').trim(),
            },
          },
        },
        include: {
          officerProfile: true,
        },
      });

      // Set session cookie (strictly destroyed when browser/system is closed)
      cookies().set('actipass_session', encodeSession({ userId: user.id, role: user.role }), {
        httpOnly: true,
        path: '/',
        sameSite: 'lax',
      });

      return NextResponse.json({
        success: true,
        message: 'Student Government Officer account verified and registered!',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          officerProfile: user.officerProfile,
        },
      });
    }

    return NextResponse.json({ error: 'Invalid role specified.' }, { status: 400 });
  } catch (err) {
    console.error('Registration error:', err);
    return NextResponse.json({ error: 'Server error during registration. Please try again.' }, { status: 500 });
  }
}
