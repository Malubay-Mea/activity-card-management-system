import { NextResponse } from 'next/server';
import { sendPushNotification, DEFAULT_NTFY_TOPIC } from '@/lib/notifications';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    topic: DEFAULT_NTFY_TOPIC,
    subscribeUrl: `https://ntfy.sh/${DEFAULT_NTFY_TOPIC}`,
    playStoreApp: 'https://play.google.com/store/apps/details?id=io.heckel.ntfy',
    appStoreApp: 'https://apps.apple.com/us/app/ntfy/id1625396347',
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const {
      title = 'TCC ActiPass Test Notification',
      message = 'Your smartphone is successfully connected to Tagoloan Community College push notifications!',
      topic = DEFAULT_NTFY_TOPIC,
    } = body;

    const result = await sendPushNotification({
      title,
      message,
      topic,
      priority: 'urgent',
      tags: ['tada', 'sparkles', 'mortar_board'],
    });

    if (result.success) {
      return NextResponse.json({
        success: true,
        message: `Push notification dispatched to topic: ${topic}`,
        topic,
      });
    } else {
      return NextResponse.json(
        { success: false, error: result.error || 'Failed to dispatch notification' },
        { status: 500 }
      );
    }
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Server error' },
      { status: 500 }
    );
  }
}
