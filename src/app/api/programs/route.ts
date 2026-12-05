import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import { decodeSession } from '@/lib/auth';
import { saveDepartmentsList } from '@/lib/departments';

export const dynamic = 'force-dynamic';

const DEFAULT_PROGRAMS = [
  { code: 'BSBA', name: 'Bachelor of Science in Business Administration (BSBA)', department: 'College of Business' },
  { code: 'BSHM', name: 'Bachelor of Science in Hospitality Management (BSHM)', department: 'College of Hospitality Management' },
  { code: 'BSED', name: 'Bachelor of Secondary Education (BSED)', department: 'College of Education' },
  { code: 'BEED', name: 'Bachelor of Elementary Education (BEED)', department: 'College of Education' },
  { code: 'BSIT', name: 'Bachelor of Science in Information Technology (BSIT)', department: 'College of Computer Studies' },
  { code: 'BSM', name: 'Bachelor of Science in Midwifery', department: 'College of Midwifery' },
  { code: 'BSCRIM', name: 'Bachelor of Science in Criminology', department: 'College of Criminology' },
  { code: 'BAS', name: 'Bachelor of Arts in Science (BAS)', department: 'College of Arts and Sciences' },
  { code: 'BSCD', name: 'Bachelor of Science in Community Development (BSCD)', department: 'College of Community Development' },
];

async function syncDepartmentsFromPrograms() {
  const all = await prisma.program.findMany({ orderBy: { code: 'asc' } });
  await saveDepartmentsList(all.map((p) => p.name));
}

export async function GET() {
  try {
    let programs = await prisma.program.findMany({
      orderBy: { code: 'asc' },
    });

    // Auto-seed defaults if table is empty
    if (programs.length === 0) {
      await prisma.program.createMany({
        data: DEFAULT_PROGRAMS,
        skipDuplicates: true,
      });
      programs = await prisma.program.findMany({
        orderBy: { code: 'asc' },
      });
    }

    // Also get count of students enrolled in each program
    const studentCounts = await prisma.studentProfile.groupBy({
      by: ['course'],
      _count: { id: true },
    });

    const countMap: Record<string, number> = {};
    studentCounts.forEach((c) => {
      countMap[c.course.toUpperCase()] = c._count.id;
    });

    const result = programs.map((p) => ({
      id: p.id,
      code: p.code,
      name: p.name,
      department: p.department || 'Tagoloan Community College',
      studentCount: countMap[p.name.toUpperCase()] || countMap[p.code.toUpperCase()] || 0,
      createdAt: p.createdAt.toISOString(),
    }));

    return NextResponse.json({ programs: result });
  } catch (error: any) {
    console.error('Error fetching programs:', error);
    return NextResponse.json({ error: 'Failed to fetch programs.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const sessionCookie = cookies().get('actipass_session');
    if (!sessionCookie?.value) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    const session = decodeSession(sessionCookie.value);
    if (!session?.userId) {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    if (!user || (user.role !== 'OFFICER' && user.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized officer access' }, { status: 403 });
    }

    const body = await req.json();
    const { code, name, department } = body;

    if (!code || !name) {
      return NextResponse.json({ error: 'Program code and program name are required.' }, { status: 400 });
    }

    const cleanCode = code.trim().toUpperCase();
    const existing = await prisma.program.findUnique({
      where: { code: cleanCode },
    });

    if (existing) {
      return NextResponse.json({ error: `Program with code "${cleanCode}" already exists.` }, { status: 409 });
    }

    const program = await prisma.program.create({
      data: {
        code: cleanCode,
        name: name.trim(),
        department: department?.trim() || 'Tagoloan Community College',
      },
    });

    await syncDepartmentsFromPrograms();

    return NextResponse.json({
      success: true,
      message: `Program ${cleanCode} added successfully.`,
      program,
    });
  } catch (error: any) {
    console.error('Error creating program:', error);
    return NextResponse.json({ error: 'Failed to create program.' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const sessionCookie = cookies().get('actipass_session');
    if (!sessionCookie?.value) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    const session = decodeSession(sessionCookie.value);
    if (!session?.userId) {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    if (!user || (user.role !== 'OFFICER' && user.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized officer access' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const code = searchParams.get('code');

    if (!id && !code) {
      return NextResponse.json({ error: 'Program ID or code required for deletion.' }, { status: 400 });
    }

    if (id) {
      await prisma.program.delete({ where: { id } });
    } else if (code) {
      await prisma.program.delete({ where: { code: code.toUpperCase() } });
    }

    await syncDepartmentsFromPrograms();

    return NextResponse.json({ success: true, message: 'Program deleted successfully.' });
  } catch (error: any) {
    console.error('Error deleting program:', error);
    return NextResponse.json({ error: 'Failed to delete program.' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const sessionCookie = cookies().get('actipass_session');
    if (!sessionCookie?.value) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    const session = decodeSession(sessionCookie.value);
    if (!session?.userId) {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    if (!user || (user.role !== 'OFFICER' && user.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized officer access' }, { status: 403 });
    }

    const body = await req.json();
    const { id, name, code, department } = body;
    const newName = typeof name === 'string' ? name.trim() : '';

    if (!id || !newName) {
      return NextResponse.json(
        { error: 'Program ID and new program name are required.' },
        { status: 400 }
      );
    }

    const existing = await prisma.program.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Program not found.' }, { status: 404 });
    }

    const newCode = typeof code === 'string' && code.trim() ? code.trim().toUpperCase() : existing.code;
    const newDept =
      typeof department === 'string' && department.trim()
        ? department.trim()
        : existing.department;

    if (newCode !== existing.code) {
      const conflict = await prisma.program.findUnique({ where: { code: newCode } });
      if (conflict) {
        return NextResponse.json(
          { error: `Program code "${newCode}" already exists.` },
          { status: 409 }
        );
      }
    }

    const updated = await prisma.program.update({
      where: { id },
      data: {
        code: newCode,
        name: newName,
        department: newDept,
      },
    });

    // Sync renamed program across students, officers, events, and announcements
    if (existing.name !== newName || existing.code !== newCode) {
      await Promise.all([
        prisma.studentProfile.updateMany({
          where: { course: { in: [existing.name, existing.code] } },
          data: { course: newName },
        }),
        prisma.officerProfile.updateMany({
          where: { department: existing.name },
          data: { department: newName },
        }),
        prisma.event.updateMany({
          where: { department: existing.name },
          data: { department: newName },
        }),
        prisma.announcement.updateMany({
          where: { department: existing.name },
          data: { department: newName },
        }),
      ]);
    }

    await syncDepartmentsFromPrograms();

    return NextResponse.json({
      success: true,
      message: `Program updated to "${newName}" and synced across the system.`,
      program: updated,
    });
  } catch (error: any) {
    console.error('Error updating program:', error);
    return NextResponse.json({ error: 'Failed to update program.' }, { status: 500 });
  }
}
