'use client';

import { useState } from 'react';
import { X, Bell, Smartphone, Send, CheckCircle2, AlertCircle, ExternalLink, QrCode } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

interface MobilePushModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function MobilePushModal({ isOpen, onClose }: MobilePushModalProps) {
  const [testStatus, setTestStatus] = useState<{ loading: boolean; message?: string; success?: boolean } | null>(null);

  if (!isOpen) return null;

  const topic = 'tcc-actipass-announcements';
  const subscribeUrl = `https://ntfy.sh/${topic}`;

  const handleSendTestNotification = async () => {
    setTestStatus({ loading: true });
    try {
      const res = await fetch('/api/notifications/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: '🔔 TCC ActiPass: System Alert',
          message: 'Testing push notification from Tagoloan Community College! Your smartphone is active.',
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setTestStatus({ loading: false, success: true, message: 'Push notification sent! Check your smartphone lock screen.' });
      } else {
        setTestStatus({ loading: false, success: false, message: data.error || 'Failed to send notification.' });
      }
    } catch (err: any) {
      setTestStatus({ loading: false, success: false, message: err?.message || 'Network error' });
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-[#faf6ed] rounded-3xl border-2 border-[#ebdcc8] max-w-lg w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 bg-[#500b11] text-white flex items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-900 flex items-center justify-center shadow-sm">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white leading-tight">Mobile Push Notifications</h3>
              <p className="text-[11px] text-amber-200">Powered by ntfy &bull; Android &amp; Apple iOS</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto">
          {/* Quick Explanation */}
          <div className="p-4 rounded-2xl bg-white border border-[#ebdcc8] shadow-2xs space-y-2">
            <h4 className="text-xs font-bold text-[#500b11] uppercase tracking-wider flex items-center gap-1.5">
              <Smartphone className="w-4 h-4 text-amber-600" />
              <span>How Students &amp; Officers Receive Alerts</span>
            </h4>
            <p className="text-xs text-slate-700 leading-relaxed">
              Whenever a <strong>Campus Announcement</strong> is published, a <strong>New Event</strong> is created, or an <strong>Attendance Time-In/Time-Out</strong> window is opened, instant push alerts buzz on connected smartphones.
            </p>
          </div>

          {/* 2-Step Smartphone Setup */}
          <div className="space-y-3">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#500b11]">
              How to Connect Your Smartphone (2 Minutes):
            </span>

            {/* Step 1: Install App */}
            <div className="p-4 rounded-2xl bg-white border border-[#ebdcc8] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs">
              <div className="space-y-0.5">
                <span className="text-xs font-bold text-slate-900 block">Step 1: Install the free "ntfy" app</span>
                <span className="text-[11px] text-slate-500 block">Available on Android (Play Store) and Apple (App Store)</span>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href="https://play.google.com/store/apps/details?id=io.heckel.ntfy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition-all inline-flex items-center gap-1 shadow-2xs"
                >
                  <span>Google Play</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href="https://apps.apple.com/us/app/ntfy/id1625396347"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold transition-all inline-flex items-center gap-1 shadow-2xs"
                >
                  <span>App Store</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            {/* Step 2: Subscribe to Topic */}
            <div className="p-4 rounded-2xl bg-white border border-[#ebdcc8] flex flex-col sm:flex-row items-center gap-4 shadow-2xs">
              <div className="p-2 rounded-xl bg-white border border-amber-200 shadow-xs shrink-0">
                <QRCodeSVG value={subscribeUrl} size={88} />
              </div>
              <div className="space-y-1 text-center sm:text-left flex-1">
                <span className="text-xs font-bold text-slate-900 block">Step 2: Scan QR or Subscribe to Topic</span>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Inside the ntfy app on your phone, tap <strong>"+"</strong> and subscribe to topic:
                </p>
                <div className="inline-block px-2.5 py-1 rounded-lg bg-amber-100 text-[#500b11] font-mono text-xs font-bold border border-amber-300">
                  {topic}
                </div>
              </div>
            </div>
          </div>

          {/* Test Notification Trigger */}
          <div className="pt-2 border-t border-[#ebdcc8] space-y-3">
            <button
              onClick={handleSendTestNotification}
              disabled={testStatus?.loading}
              className="w-full py-3 bg-[#500b11] hover:bg-[#78121a] text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-60 active:scale-98"
            >
              <Send className="w-4 h-4 text-amber-300" />
              <span>{testStatus?.loading ? 'Dispatching Push Notification...' : 'Send Live Test Push Notification to Phone'}</span>
            </button>

            {testStatus && (
              <div
                className={`p-3 rounded-xl border flex items-center gap-2 text-xs font-semibold ${
                  testStatus.success
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                    : 'bg-rose-50 border-rose-300 text-rose-900'
                }`}
              >
                {testStatus.success ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>{testStatus.message}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
