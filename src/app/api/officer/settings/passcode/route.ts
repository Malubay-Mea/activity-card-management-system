import { NextResponse } from 'next/server';
import { getOfficerPasscode, setOfficerPasscode } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const currentPasscode = await getOfficerPasscode();
    const setting = await prisma.systemSetting.findUnique({
      where: { key: 'OFFICER_REGISTRATION_PASSCODE' },
    });

    return NextResponse.json({
      passcode: currentPasscode,
      lastUpdated: setting?.updatedAt || null,
    });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to retrieve council settings' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { currentPasscode, newPasscode } = body;

    if (!currentPasscode || !newPasscode) {
      return NextResponse.json(
        { error: 'Both current passcode and new passcode are required' },
        { status: 400 }
      );
    }

    const activePasscode = await getOfficerPasscode();

    // Verify authorization
    if (currentPasscode.trim() !== activePasscode.trim()) {
      return NextResponse.json(
        { error: 'Current passcode is incorrect. Access denied.' },
        { status: 403 }
      );
    }

    if (newPasscode.trim().length < 6) {
      return NextResponse.json(
        { error: 'New passcode must be at least 6 characters long' },
        { status: 400 }
      );
    }

    const updatedPasscode = await setOfficerPasscode(newPasscode.trim());

    return NextResponse.json({
      success: true,
      message: 'Council Authorization Passcode successfully changed!',
      passcode: updatedPasscode,
    });
  } catch (error) {
    console.error('Update passcode error:', error);
    return NextResponse.json({ error: 'Server error while updating passcode' }, { status: 500 });
  }
}
