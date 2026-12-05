'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Calendar, ArrowRight, Info } from 'lucide-react';

export default function OfficerScanPage() {
  const router = useRouter();

  useEffect(() => {
    // Automatically redirect to attendance management
    router.replace('/officer/attendance');
  }, [router]);

  return (
    <div className="max-w-md mx-auto py-16 px-4 text-center">
      <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm space-y-4">
        <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto">
          <Info className="w-7 h-7" />
        </div>
        <h1 className="text-xl font-bold text-slate-900">Attendance Method Updated</h1>
        <p className="text-xs text-slate-500 leading-relaxed">
          Students now self-scan the official <strong>Event QR Code</strong> at the venue entrance using their own smartphones. Officers display the event QR code from the Events dashboard.
        </p>
        <Link
          href="/officer/events"
          className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 text-sm"
        >
          <span>Go to Campus Events</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
