'use client';

import { QrCode, Camera, Info, ArrowLeft, CalendarCheck, CheckCircle2, Clock } from 'lucide-react';
import { EventPresenceItem } from './types';

interface StudentScanSectionProps {
  activeScanEvents: EventPresenceItem[];
  onOpenScanner: () => void;
  onBack?: () => void;
}

export function StudentScanSection({
  activeScanEvents,
  onOpenScanner,
  onBack,
}: StudentScanSectionProps) {
  return (
    <div className="bg-[#faf6ed] rounded-3xl border border-[#e8dbc5] shadow-xs p-4 sm:p-8 space-y-5 sm:space-y-6">
      {/* Back button to return to Student Information view */}
      {onBack && (
        <div>
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs font-bold text-[#500b11] hover:text-[#78121a] bg-white hover:bg-amber-50 px-3.5 py-2 rounded-xl border border-[#e8dbc5] transition-colors shadow-2xs"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Student Information</span>
          </button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#ebdcc8]">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-0.5 rounded-full bg-amber-100 text-[#500b11] text-xs font-bold border border-amber-200 mb-1.5">
            <QrCode className="w-3.5 h-3.5" />
            <span>Event Attendance Scanner</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Scan Event Attendance QR
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            At the campus event venue, tap below to launch the camera and scan the official event QR code.
          </p>
        </div>

        <button
          onClick={onOpenScanner}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#500b11] hover:bg-[#78121a] text-white font-bold text-sm shadow-md transition-all active:scale-95"
        >
          <Camera className="w-4 h-4 text-amber-300" />
          <span>Launch Camera Scanner</span>
        </button>
      </div>

      {/* Currently open scan windows */}
      {activeScanEvents.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[#500b11] uppercase tracking-wider">
            <CalendarCheck className="w-4 h-4 text-amber-600" />
            <span>Events Open for Scanning Right Now:</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {activeScanEvents.map((ev) => {
              const isGreen = ev.scanWindowStatus === 'TIMEIN_OPEN' || ev.scanWindowStatus === 'PM_TIMEIN_OPEN';
              const activeWindowRecordedAt =
                ev.scanWindowStatus === 'TIMEIN_OPEN'
                  ? ev.timeIn
                  : ev.scanWindowStatus === 'TIMEOUT_OPEN'
                  ? ev.timeOut
                  : ev.scanWindowStatus === 'PM_TIMEIN_OPEN'
                  ? ev.afternoonTimeIn
                  : ev.afternoonTimeOut;
              const isCurrentWindowScanned = Boolean(activeWindowRecordedAt);

              const slotName =
                ev.scanWindowStatus === 'TIMEIN_OPEN'
                  ? '☀️ Morning Time-In'
                  : ev.scanWindowStatus === 'TIMEOUT_OPEN'
                  ? '☀️ Morning Time-Out'
                  : ev.scanWindowStatus === 'PM_TIMEIN_OPEN'
                  ? '🌤️ Afternoon Time-In'
                  : '🌤️ Afternoon Time-Out';
              const label = isCurrentWindowScanned ? `${slotName} Scanned` : `${slotName} Open`;

              const sessionLabel =
                ev.sessionMode === 'MORNING'
                  ? '☀️ Morning Only'
                  : ev.sessionMode === 'AFTERNOON'
                  ? '🌤️ Afternoon Only'
                  : '☀️🌤️ Morning & Afternoon (Both)';
              const scopeLabel = ev.department ? `Department: ${ev.department}` : 'Whole-Campus Event';

              const recordedSlots = [
                ev.sessionMode !== 'AFTERNOON' && ev.timeIn
                  ? { label: 'Morning Time-In', time: ev.timeIn }
                  : null,
                ev.sessionMode !== 'AFTERNOON' && ev.timeOut
                  ? { label: 'Morning Time-Out', time: ev.timeOut }
                  : null,
                ev.sessionMode !== 'MORNING' && ev.afternoonTimeIn
                  ? { label: 'Afternoon Time-In', time: ev.afternoonTimeIn }
                  : null,
                ev.sessionMode !== 'MORNING' && ev.afternoonTimeOut
                  ? { label: 'Afternoon Time-Out', time: ev.afternoonTimeOut }
                  : null,
              ].filter((s): s is { label: string; time: string } => Boolean(s));

              return (
                <div
                  key={ev.id}
                  className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs bg-white ${
                    isCurrentWindowScanned || isGreen ? 'border-emerald-300' : 'border-amber-300'
                  }`}
                >
                  <div className="space-y-1.5 min-w-0">
                    <span className="font-extrabold text-sm text-slate-900 block leading-snug">
                      {ev.title}
                    </span>
                    <span className="text-xs text-slate-500 block">{ev.venue}</span>
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                        {scopeLabel}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-50 text-[#500b11] border border-amber-200">
                        {sessionLabel}
                      </span>
                    </div>
                    {recordedSlots.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {recordedSlots.map((slot) => (
                          <span
                            key={slot.label}
                            className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200"
                          >
                            <Clock className="w-3 h-3 text-emerald-600" />
                            <span>
                              {slot.label}:{' '}
                              {new Date(slot.time).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-lg shrink-0 self-start sm:self-center ${
                      isCurrentWindowScanned || isGreen
                        ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                        : 'bg-amber-100 text-amber-900 border border-amber-300'
                    }`}
                  >
                    {isCurrentWindowScanned && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />}
                    <span>{label}</span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeScanEvents.length === 0 && (
        <div className="p-4 rounded-2xl bg-white border border-[#ebdcc8] text-xs text-slate-600 flex items-center gap-2.5">
          <Info className="w-4 h-4 shrink-0 text-amber-700" />
          <span>
            No event QR scan windows are currently open right now. Scanning windows open during event Time-In and Time-Out schedules.
          </span>
        </div>
      )}
    </div>
  );
}
