'use client';

import { useState, useEffect, useRef } from 'react';
import { Bell, Calendar, X, ExternalLink, Sparkles } from 'lucide-react';
import { DEFAULT_NTFY_TOPIC, getDepartmentNtfyTopic } from '@/lib/notifications';

interface StudentNotificationListenerProps {
  onNewEventNotification?: () => void;
  onOpenEventsTab?: () => void;
}

interface LiveNotification {
  id: string;
  title: string;
  message: string;
  time: string;
}

export function StudentNotificationListener({
  onNewEventNotification,
  onOpenEventsTab,
}: StudentNotificationListenerProps) {
  const [toastNotification, setToastNotification] = useState<LiveNotification | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Play audio chime
  const playChime = () => {
    try {
      if (!audioCtxRef.current) {
        const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioContextClass) {
          audioCtxRef.current = new AudioContextClass();
        }
      }
      const ctx = audioCtxRef.current;
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      // Pleasant double-chime (G5 -> C6)
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      gain.connect(ctx.destination);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

      osc1.frequency.setValueAtTime(783.99, now); // G5
      osc1.connect(gain);
      osc1.start(now);
      osc1.stop(now + 0.2);

      osc2.frequency.setValueAtTime(1046.5, now + 0.15); // C6
      osc2.connect(gain);
      osc2.start(now + 0.15);
      osc2.stop(now + 0.45);
    } catch {}
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let eventSource: EventSource | null = null;
    let cancelled = false;

    const connectSse = async () => {
      let topics = DEFAULT_NTFY_TOPIC;
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          const course = data?.user?.studentProfile?.course;
          if (course) {
            const deptTopic = getDepartmentNtfyTopic(course);
            if (deptTopic !== DEFAULT_NTFY_TOPIC) {
              topics = `${DEFAULT_NTFY_TOPIC},${deptTopic}`;
            }
          }
        }
      } catch {
        // Fallback to global topic only
      }

      if (cancelled) return;

      try {
        eventSource = new EventSource(`https://ntfy.sh/${topics}/sse`);

        eventSource.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            // Only process message events
            if (data.event === 'message') {
              const title = data.title || '🔔 Campus Notification';
              const message = data.message || '';

              playChime();

              // Native Browser Notification if permitted
              if ('Notification' in window && Notification.permission === 'granted') {
                new Notification(title, {
                  body: message,
                  icon: '/tcc-seal.png',
                });
              }

              // In-app Floating Toast
              setToastNotification({
                id: data.id || String(Date.now()),
                title,
                message,
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              });

              // Automatically refresh student event list
              onNewEventNotification?.();
            }
          } catch {
            /* ignore parse error */
          }
        };

        eventSource.onerror = () => {
          // EventSource will automatically retry connecting
        };
      } catch (err) {
        console.warn('[NotificationListener] EventSource connection skipped:', err);
      }
    };

    connectSse();

    return () => {
      cancelled = true;
      eventSource?.close();
    };
  }, [onNewEventNotification]);

  // Auto-dismiss in-app toast after 9 seconds
  useEffect(() => {
    if (!toastNotification) return;
    const timer = setTimeout(() => {
      setToastNotification(null);
    }, 9000);
    return () => clearTimeout(timer);
  }, [toastNotification]);

  if (!toastNotification) return null;

  return (
    <div className="fixed top-20 left-3 right-3 sm:left-auto sm:right-6 z-50 sm:max-w-sm sm:w-full animate-bounceIn shadow-2xl">
      <div className="p-4 rounded-2xl bg-[#500b11] text-white border-2 border-amber-400 shadow-xl flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-900 flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
          <Calendar className="w-5 h-5 text-[#500b11]" />
        </div>

        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-amber-300">
              New Campus Alert
            </span>
            <span className="text-[10px] text-amber-200/80">{toastNotification.time}</span>
          </div>

          <h4 className="font-extrabold text-xs text-white leading-tight">
            {toastNotification.title}
          </h4>

          <p className="text-[11px] text-amber-100 line-clamp-3 leading-snug">
            {toastNotification.message}
          </p>

          <div className="pt-2 flex items-center gap-2">
            {onOpenEventsTab && (
              <button
                type="button"
                onClick={() => {
                  onOpenEventsTab();
                  setToastNotification(null);
                }}
                className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold transition-all shadow-xs flex items-center gap-1"
              >
                <span>View Event Logs</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setToastNotification(null)}
              className="text-[11px] text-amber-200 hover:text-white underline ml-auto"
            >
              Dismiss
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setToastNotification(null)}
          className="text-white/60 hover:text-white p-1 rounded-lg hover:bg-white/10"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
