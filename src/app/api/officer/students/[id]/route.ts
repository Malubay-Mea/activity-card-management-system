import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { decodeSession, getOfficerPasscode } from '@/lib/auth';

async function requireOfficerOrAdmin() {
  const token = cookies().get('actipass_session')?.value;
  const session = token ? decodeSession(token) : null;

  if (!session || (session.role !== 'OFFICER' && session.role !== 'ADMIN')) {
    return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }

  return { session };
}

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requireOfficerOrAdmin();
    if (auth.error) return auth.error;

    const student = await prisma.studentProfile.findUnique({
      where: { id: params.id },
      include: { user: true },
    });

    if (!student) {
      return NextResponse.json({ error: 'Student not found.' }, { status: 404 });
    }

    const body = await req.json();
    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const studentNumber = typeof body.studentNumber === 'string' ? body.studentNumber.trim() : '';
    const course = typeof body.course === 'string' ? body.course.trim() : '';
    const section = typeof body.section === 'string' ? body.section.trim() : '';
    const yearLevel = Number(body.yearLevel);

    if (!fullName || !email || !studentNumber || !course || !section || !Number.isInteger(yearLevel) || yearLevel < 1 || yearLevel > 5) {
      return NextResponse.json(
        { error: 'Full name, email, student ID, program, year level, and section are required.' },
        { status: 400 }
      );
    }

    const duplicateEmail = await prisma.user.findFirst({
      where: { email, id: { not: student.userId } },
      select: { id: true },
    });
    if (duplicateEmail) {
      return NextResponse.json({ error: 'Email is already in use by another account.' }, { status: 409 });
    }

    const duplicateNumber = await prisma.studentProfile.findFirst({
      where: { studentNumber, id: { not: student.id } },
      select: { id: true },
    });
    if (duplicateNumber) {
      return NextResponse.json({ error: 'Student ID number is already in use.' }, { status: 409 });
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: student.userId },
        data: { name: fullName, email },
      }),
      prisma.studentProfile.update({
        where: { id: student.id },
        data: { studentNumber, course, yearLevel, section },
      }),
    ]);

    return NextResponse.json({ success: true, message: `Updated ${fullName} successfully.` });
  } catch (error) {
    console.error('[OfficerUpdateStudent] Error:', error);
    return NextResponse.json({ error: 'Failed to update student account.' }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requireOfficerOrAdmin();
    if (auth.error) return auth.error;

    const student = await prisma.studentProfile.findUnique({
      where: { id: params.id },
      include: { user: true },
    });

    if (!student) {
      return NextResponse.json({ error: 'Student not found.' }, { status: 404 });
    }

    const body = await req.json().catch(() => ({}));
    const passcode = typeof body?.passcode === 'string' ? body.passcode.trim() : '';
    if (!passcode) {
      return NextResponse.json(
        { error: 'Please enter the Private Authorization Passcode to confirm deletion.' },
        { status: 400 }
      );
    }

    const expectedPasscode = await getOfficerPasscode();
    if (passcode !== expectedPasscode) {
      return NextResponse.json(
        { error: 'Invalid Private Authorization Passcode. Student account was not deleted.' },
        { status: 403 }
      );
    }

    await prisma.user.delete({
      where: { id: student.userId },
    });

    return NextResponse.json({
      success: true,
      message: `Deleted student account "${student.user.name}" (${student.studentNumber}).`,
    });
  } catch (error) {
    console.error('[OfficerDeleteStudent] Error:', error);
    return NextResponse.json({ error: 'Failed to delete student account.' }, { status: 500 });
  }
}
