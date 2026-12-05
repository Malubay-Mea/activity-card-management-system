'use client';

import { useState, useEffect } from 'react';
import {
  X, Smartphone, Send, CheckCircle2, AlertCircle, ExternalLink,
  BellRing, ShieldCheck, Copy, Check, Building2, Globe
} from 'lucide-react';
import { DEFAULT_NTFY_TOPIC, getDepartmentNtfyTopic } from '@/lib/notifications';
import { DEFAULT_DEPARTMENTS } from '@/lib/departments-constants';

interface StudentNotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function StudentNotificationModal({
  isOpen,
  onClose,
}: StudentNotificationModalProps) {
  const [testMobileStatus, setTestMobileStatus] = useState<{ loading: boolean; message?: string; success?: boolean } | null>(null);
  const [studentCourse, setStudentCourse] = useState<string>('');
  const [departments, setDepartments] = useState<string[]>(DEFAULT_DEPARTMENTS);
  const [selectedProgram, setSelectedProgram] = useState<string>(DEFAULT_DEPARTMENTS[0]);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const topic = DEFAULT_NTFY_TOPIC;
  const activeProgram = studentCourse || selectedProgram;
  const deptTopic = activeProgram ? getDepartmentNtfyTopic(activeProgram) : '';

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode((prev) => (prev === code ? null : prev)), 2000);
    } catch {
      /* fallback ignored */
    }
  };

  // Load student's program & available departments when opened
  useEffect(() => {
    if (isOpen) {
      fetch('/api/auth/me')
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          const course = data?.user?.studentProfile?.course;
          if (course) {
            setStudentCourse(course);
            setSelectedProgram(course);
          }
        })
        .catch(() => {});

      fetch('/api/departments')
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (Array.isArray(data?.departments) && data.departments.length > 0) {
            setDepartments(data.departments);
          }
        })
        .catch(() => {});
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Test Mobile Phone Push (ntfy)
  const handleSendTestMobileNotification = async () => {
    setTestMobileStatus({ loading: true });
    try {
      const res = await fetch('/api/notifications/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: '📅 New Event: TCC Campus Assembly',
          message: 'Mandatory Event at TCC Gymnasium. Scan windows: AM In (07:30-09:00). Open ActiPass for details!',
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setTestMobileStatus({
          loading: false,
          success: true,
          message: 'Push notification broadcasted! Check your phone lock screen.',
        });
      } else {
        setTestMobileStatus({
          loading: false,
          success: false,
          message: data.error || 'Failed to dispatch test notification.',
        });
      }
    } catch (err: any) {
      setTestMobileStatus({
        loading: false,
        success: false,
        message: err?.message || 'Network error',
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4 animate-fadeIn">
      <div className="bg-[#faf6ed] rounded-3xl border-2 border-[#ebdcc8] max-w-lg w-full shadow-2xl overflow-hidden flex flex-col max-h-[92dvh]">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-[#500b11] text-white flex items-center justify-between gap-2.5 shadow-md shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-400 text-slate-900 flex items-center justify-center shadow-sm shrink-0">
              <BellRing className="w-5 h-5 text-[#500b11]" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-white leading-tight truncate">Student Event Notifications</h3>
              <p className="text-[11px] text-amber-200 truncate">Get instant alerts when new events are created</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 space-y-4 sm:space-y-5 overflow-y-auto flex-1">
          <div className="space-y-4">
              {/* Step 1: Install ntfy app */}
              <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 shadow-2xs space-y-3">
                <div className="flex items-center gap-2 text-emerald-900 font-extrabold text-xs uppercase tracking-wider">
                  <Smartphone className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>Step 1: Install the ntfy App</span>
                </div>
                <p className="text-xs text-emerald-950 leading-relaxed font-medium">
                  You have to install the free <strong>ntfy</strong> app on <strong>Google Play Store</strong> or <strong>Apple App Store</strong>, then open it, tap <strong>&ldquo;+&rdquo;</strong>, and paste/subscribe to the codes below.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href="https://play.google.com/store/apps/details?id=io.heckel.ntfy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-xs"
                  >
                    <span>Play Store</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                  <a
                    href="https://apps.apple.com/us/app/ntfy/id1625396347"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-xs"
                  >
                    <span>App Store</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                </div>
              </div>

              {/* Step 2: Designated ntfy Subscription Codes */}
              <div className="space-y-3">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#500b11] block">
                  Step 2: Paste &amp; Subscribe to Both Codes in ntfy
                </span>

                {/* Whole-Campus Code */}
                <div className="p-4 bg-white rounded-2xl border border-[#ebdcc8] shadow-2xs space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                      <Globe className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span>Whole-Campus Code</span>
                    </div>
                    <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase">
                      All Students
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    For campus-wide events, scan alerts, and general announcements.
                  </p>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs font-bold text-[#500b11] break-all select-all">
                      {topic}
                    </code>
                    <button
                      type="button"
                      onClick={() => handleCopyCode(topic)}
                      className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition-all"
                    >
                      {copiedCode === topic ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Specific Department Code */}
                <div className="p-4 bg-white rounded-2xl border border-[#ebdcc8] shadow-2xs space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                      <Building2 className="w-4 h-4 text-[#500b11] shrink-0" />
                      <span>Specific Department Code</span>
                    </div>
                    <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[10px] font-extrabold uppercase">
                      Your Program
                    </span>
                  </div>

                  {studentCourse ? (
                    <p className="text-[11px] text-slate-600">
                      Matched to your enrolled program: <strong className="text-[#500b11]">{studentCourse}</strong>
                    </p>
                  ) : (
                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-600 block">
                        Select your degree program to view its department code:
                      </label>
                      <select
                        value={selectedProgram}
                        onChange={(e) => setSelectedProgram(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#500b11]"
                      >
                        {departments.map((dept) => (
                          <option key={dept} value={dept}>
                            {dept}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {deptTopic && deptTopic !== topic && (
                    <div className="flex items-center gap-2">
                      <code className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-amber-50/70 border border-amber-200 font-mono text-xs font-bold text-[#500b11] break-all select-all">
                        {deptTopic}
                      </code>
                      <button
                        type="button"
                        onClick={() => handleCopyCode(deptTopic)}
                        className="px-3 py-2 rounded-xl bg-[#500b11] hover:bg-[#3e080e] text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition-all"
                      >
                        {copiedCode === deptTopic ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Test Phone Notification Button */}
              <div className="pt-2">
                <button
                  type="button"
                  disabled={testMobileStatus?.loading}
                  onClick={handleSendTestMobileNotification}
                  className="w-full py-3 rounded-2xl bg-[#500b11] hover:bg-[#680f17] text-white font-extrabold text-xs shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Send className="w-4 h-4 text-amber-300" />
                  <span>{testMobileStatus?.loading ? 'Dispatching test...' : 'Test Lock-Screen Push Now (Buzz Phone)'}</span>
                </button>
              </div>

              {testMobileStatus?.message && (
                <div
                  className={`p-3 rounded-2xl border text-xs text-center font-bold flex items-center justify-center gap-2 ${
                    testMobileStatus.success
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  {testMobileStatus.success ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                  <span>{testMobileStatus.message}</span>
                </div>
              )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-3.5 sm:p-4 bg-white border-t border-[#ebdcc8] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 shrink-0">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl transition-all shadow-xs"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
