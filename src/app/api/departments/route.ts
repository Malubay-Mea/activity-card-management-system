import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { decodeSession } from '@/lib/auth';
import { getDepartmentsList, saveDepartmentsList } from '@/lib/departments';

export const dynamic = 'force-dynamic';

export async function GET() {
  const departments = await getDepartmentsList();
  return NextResponse.json({ departments });
}

export async function POST(req: Request) {
  try {
    const token = cookies().get('actipass_session')?.value;
    const session = token ? decodeSession(token) : null;

    if (!session?.userId) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { role: true },
    });

    if (!user || (user.role !== 'OFFICER' && user.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized officer access' }, { status: 403 });
    }

    const body = await req.json();
    const name = typeof body.name === 'string' ? body.name.trim() : '';

    if (!name) {
      return NextResponse.json({ error: 'Department name is required.' }, { status: 400 });
    }

    const current = await getDepartmentsList();
    const exists = current.some((d) => d.toLowerCase() === name.toLowerCase());

    if (exists) {
      return NextResponse.json(
        { error: `"${name}" already exists in the departments list.` },
        { status: 409 }
      );
    }

    const departments = await saveDepartmentsList([...current, name]);

    // Also mirror into Program table if not already present
    const codeCandidate =
      name
        .replace(/[^a-zA-Z0-9\s]/g, '')
        .split(/\s+/)
        .filter(Boolean)
        .map((w: string) => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 10) || `DEPT${Date.now().toString().slice(-4)}`;

    const existingProg = await prisma.program.findFirst({
      where: { OR: [{ name }, { code: codeCandidate }] },
    });
    if (!existingProg) {
      await prisma.program.create({
        data: {
          code: codeCandidate,
          name,
          department: 'Tagoloan Community College',
        },
      });
    }

    return NextResponse.json({ success: true, departments, added: name });
  } catch (error) {
    console.error('[Departments POST] Error:', error);
    return NextResponse.json({ error: 'Failed to add department.' }, { status: 500 });
  }
}
