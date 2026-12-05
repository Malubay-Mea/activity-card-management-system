'use client';

import { useState, useEffect } from 'react';
import { Printer, Download, CheckCircle2, XCircle, Calendar, MapPin, Clock, RefreshCw } from 'lucide-react';
import { ClearanceSheet, ClearanceSheetEvent } from './types';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatTimeCell(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function getAttendanceSlots(ev: ClearanceSheetEvent) {
  const mode = ev.sessionMode || 'BOTH';
  if (mode === 'MORNING') {
    return [
      { label: 'AM Time-In', iso: ev.timeIn },
      { label: 'AM Time-Out', iso: ev.timeOut },
    ];
  }
  if (mode === 'AFTERNOON') {
    return [
      { label: 'PM Time-In', iso: ev.afternoonTimeIn },
      { label: 'PM Time-Out', iso: ev.afternoonTimeOut },
    ];
  }
  return [
    { label: 'AM Time-In', iso: ev.timeIn },
    { label: 'AM Time-Out', iso: ev.timeOut },
    { label: 'PM Time-In', iso: ev.afternoonTimeIn },
    { label: 'PM Time-Out', iso: ev.afternoonTimeOut },
  ];
}

export function PrintableClearanceSheet({
  sheet,
  onRefresh,
  refreshing = false,
}: {
  sheet: ClearanceSheet;
  onRefresh?: () => void;
  refreshing?: boolean;
}) {
  const [eventScope, setEventScope] = useState<'ALL' | 'CAMPUS' | 'DEPARTMENT'>('ALL');
  const filteredEvents = sheet.doneEvents.filter((ev) => {
    if (eventScope === 'CAMPUS') return !ev.department;
    if (eventScope === 'DEPARTMENT') return Boolean(ev.department);
    return true;
  });

  const [selectedEventId, setSelectedEventId] = useState<string>(sheet.doneEvents[0]?.id || '');

  useEffect(() => {
    if (filteredEvents.length > 0 && !filteredEvents.some((e) => e.id === selectedEventId)) {
      setSelectedEventId(filteredEvents[0].id);
    }
  }, [filteredEvents, selectedEventId]);

  const selectedEvent =
    filteredEvents.find((e) => e.id === selectedEventId) || filteredEvents[0] || null;
  const campusEvents = filteredEvents.filter((e) => !e.department);
  const deptEvents = filteredEvents.filter((e) => Boolean(e.department));

  const handlePrint = () => window.print();

  const handleDownload = () => {
    if (!selectedEvent) return;

    const slots = getAttendanceSlots(selectedEvent);
    const slotsHtml = slots
      .map(
        (slot) => `
          <div style="border:1px solid ${slot.iso ? '#86efac' : '#fecdd3'};background:${slot.iso ? '#f0fdf4' : '#fff1f2'};border-radius:8px;padding:7px 8px;text-align:center;">
            <div style="font-size:8px;font-weight:800;text-transform:uppercase;color:#475569;">${slot.label}</div>
            <div style="font-family:monospace;font-size:11px;font-weight:700;color:#0f172a;margin:3px 0;">${formatTimeCell(slot.iso)}</div>
            <span style="display:inline-block;padding:1px 6px;border-radius:999px;font-size:8px;font-weight:800;background:${slot.iso ? '#dcfce7' : '#ffe4e6'};color:${slot.iso ? '#166534' : '#be123c'};">
              ${slot.iso ? 'PRESENT' : 'ABSENT'}
            </span>
          </div>`
      )
      .join('');

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Activity Card - ${escapeHtml(selectedEvent.title)} - ${escapeHtml(sheet.studentNumber)}</title>
  <style>
    @page { size: auto; margin: 10mm; }
    body { font-family: Arial, sans-serif; color: #0f172a; margin: 16px; background: #f8fafc; }
    .card {
      width: 6.75in;
      height: 4.25in;
      box-sizing: border-box;
      background: #ffffff;
      border: 1.5px solid #cbd5e1;
      border-radius: 14px;
      padding: 14px 16px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .kicker { font-size: 8.5px; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; color: #4f46e5; }
    h1 { margin: 1px 0 0; font-size: 16px; }
    .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
    .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 5px 7px; }
    .label { font-size: 7.5px; text-transform: uppercase; color: #64748b; font-weight: 700; display: block; }
    .val { font-size: 10px; font-weight: 700; margin-top: 1px; display: block; }
    .event-box { background: #faf6ed; border: 1px solid #e8dbc5; border-radius: 10px; padding: 8px 10px; }
    .slots { display: grid; grid-template-columns: repeat(${slots.length}, 1fr); gap: 7px; }
    .sigs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; padding-top: 6px; border-top: 1px solid #e2e8f0; text-align: center; font-size: 8px; color: #64748b; text-transform: uppercase; }
    .line { border-bottom: 1.5px solid #cbd5e1; height: 20px; margin-bottom: 3px; }
  </style>
</head>
<body>
  <div class="card">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:1px solid #e2e8f0;padding-bottom:6px;">
      <div>
        <div class="kicker">Official Student Attendance Record</div>
        <h1>Activity Card</h1>
      </div>
      <div style="text-align:right;">
        <span style="display:inline-block;padding:3px 9px;border-radius:999px;font-size:9px;font-weight:800;background:${selectedEvent.isPresent ? '#dcfce7' : '#ffe4e6'};color:${selectedEvent.isPresent ? '#166534' : '#be123c'};border:1px solid ${selectedEvent.isPresent ? '#86efac' : '#fda4af'};">
          ${selectedEvent.isPresent ? 'PRESENT' : 'ABSENT'}
        </span>
        <div style="font-size:8.5px;color:#64748b;margin-top:3px;">Printed: ${new Date(sheet.printedAt).toLocaleDateString()}</div>
      </div>
    </div>

    <div class="grid">
      <div class="box"><span class="label">Full Name</span><span class="val">${escapeHtml(sheet.studentName)}</span></div>
      <div class="box"><span class="label">Student ID</span><span class="val">${escapeHtml(sheet.studentNumber)}</span></div>
      <div class="box"><span class="label">Course / Program</span><span class="val">${escapeHtml(sheet.course || 'Not Assigned')}</span></div>
      <div class="box"><span class="label">Year &amp; Section</span><span class="val">Year ${escapeHtml(String(sheet.yearLevel))} – Sec ${escapeHtml(sheet.section)}</span></div>
    </div>

    <div class="event-box">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <strong style="font-size:12px;color:#0f172a;">${escapeHtml(selectedEvent.title)}</strong>
        <span style="font-size:8px;font-weight:800;text-transform:uppercase;padding:2px 6px;border-radius:6px;background:${selectedEvent.isMandatory ? '#ffe4e6' : '#f1f5f9'};color:${selectedEvent.isMandatory ? '#be123c' : '#475569'};">
          ${selectedEvent.isMandatory ? 'Mandatory' : 'Optional'}
        </span>
      </div>
      <div style="font-size:9.5px;color:#475569;margin-top:3px;">
        Venue: <strong>${escapeHtml(selectedEvent.venue)}</strong> &bull;
        Date: <strong>${new Date(selectedEvent.eventDate).toLocaleDateString()}</strong> &bull;
        Time: <strong>${escapeHtml(selectedEvent.startTime)} – ${escapeHtml(selectedEvent.endTime)}</strong>
      </div>
    </div>

    <div class="slots">${slotsHtml}</div>

    <div class="sigs">
      <div><div class="line"></div>Student Signature</div>
      <div><div class="line"></div>SSC Officer / Certifier</div>
      <div><div class="line"></div>Date Issued</div>
    </div>
  </div>
</body>
</html>`;

    const safeTitle = selectedEvent.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `activity-card-${sheet.studentNumber}-${safeTitle || 'event'}.html`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Print-specific styles: exact 2x standard student ID card size (6.75in x 4.25in) */}
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #clearance-print-area,
          #clearance-print-area * {
            visibility: visible !important;
          }
          #clearance-print-area {
            position: fixed !important;
            top: 0 !important;
            left: 0 !important;
            width: 6.75in !important;
            height: 4.25in !important;
            max-width: 6.75in !important;
            margin: 0 !important;
            padding: 12px 14px !important;
            background: white !important;
            z-index: 9999 !important;
            border: 1.5px solid #cbd5e1 !important;
            border-radius: 12px !important;
            box-shadow: none !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      {/* Event Selector & Action Controls (hidden when printing) */}
      <div className="no-print max-w-[648px] mx-auto bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Select Event to Print ({filteredEvents.length} shown)
          </span>
          <div className="flex items-center gap-1">
            {[
              { id: 'ALL', label: `All (${sheet.doneEvents.length})` },
              { id: 'CAMPUS', label: `Whole-Campus (${sheet.doneEvents.filter((e) => !e.department).length})` },
              { id: 'DEPARTMENT', label: `Department (${sheet.doneEvents.filter((e) => Boolean(e.department)).length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setEventScope(tab.id as 'ALL' | 'CAMPUS' | 'DEPARTMENT')}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-colors ${
                  eventScope === tab.id
                    ? 'bg-[#500b11] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex-1 min-w-0">
            <select
              value={selectedEvent?.id || ''}
              onChange={(e) => setSelectedEventId(e.target.value)}
              disabled={filteredEvents.length === 0}
              className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {filteredEvents.length === 0 ? (
                <option value="">No events in this category</option>
              ) : (
                <>
                  {campusEvents.length > 0 && (
                    <optgroup label="Whole-Campus Events">
                      {campusEvents.map((ev) => (
                        <option key={ev.id} value={ev.id}>
                          {ev.title} — {new Date(ev.eventDate).toLocaleDateString()} ({ev.isPresent ? 'Present' : 'Absent'})
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {deptEvents.length > 0 && (
                    <optgroup label="Department Events">
                      {deptEvents.map((ev) => (
                        <option key={ev.id} value={ev.id}>
                          [{ev.department}] {ev.title} — {new Date(ev.eventDate).toLocaleDateString()} ({ev.isPresent ? 'Present' : 'Absent'})
                        </option>
                      ))}
                    </optgroup>
                  )}
                </>
              )}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto">
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={refreshing}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 text-xs font-bold transition-all"
                title="Refresh attendance"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            )}
          <button
            onClick={handlePrint}
            disabled={!selectedEvent}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold shadow-sm transition-all"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / PDF
          </button>
          <button
            onClick={handleDownload}
            disabled={!selectedEvent}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold shadow-sm transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            Download
          </button>
          </div>
        </div>
      </div>

      {/* Individual Activity Card sized to twice a standard student ID card (6.75in = 648px x 4.25in = 408px) */}
      {selectedEvent ? (
        <div
          id="clearance-print-area"
          className="w-full max-w-[648px] sm:min-h-[408px] mx-auto bg-white rounded-2xl border-2 border-slate-200 shadow-sm p-3.5 sm:p-5 flex flex-col justify-between gap-3"
        >
          {/* Card Header */}
          <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-200">
            <div>
              <span className="text-[9px] font-extrabold uppercase tracking-widest text-indigo-600 block">
                Official Student Attendance Record
              </span>
              <h2 className="text-lg font-black text-slate-900 leading-tight">Activity Card</h2>
            </div>
            <div className="text-right">
              {selectedEvent.isPresent ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 font-extrabold text-[10px]">
                  <CheckCircle2 className="w-3 h-3" /> PRESENT
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-300 font-extrabold text-[10px]">
                  <XCircle className="w-3 h-3" /> ABSENT
                </span>
              )}
              <div className="text-[9px] text-slate-400 mt-0.5">
                Printed: {new Date(sheet.printedAt).toLocaleDateString()}
              </div>
            </div>
          </div>

          {/* Student Info */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { label: 'Full Name', value: sheet.studentName },
              { label: 'Student ID', value: sheet.studentNumber },
              { label: 'Course / Program', value: sheet.course || 'Not Assigned' },
              { label: 'Year & Section', value: `Year ${sheet.yearLevel} – Sec ${sheet.section}` },
            ].map((f) => (
              <div key={f.label} className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
                <span className="text-[8px] uppercase font-bold text-slate-400 block">{f.label}</span>
                <span className="text-[11px] font-bold text-slate-900 block truncate">{f.value}</span>
              </div>
            ))}
          </div>

          {/* Selected Event Details */}
          <div className="px-3 py-2 rounded-xl bg-[#faf6ed] border border-[#e8dbc5] space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-slate-900 truncate">{selectedEvent.title}</h3>
              <span
                className={`px-2 py-0.5 rounded-md font-bold text-[9px] uppercase shrink-0 ${
                  selectedEvent.isMandatory
                    ? 'bg-rose-100 text-rose-700'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {selectedEvent.isMandatory ? 'Mandatory' : 'Optional'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-600">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3 h-3 text-[#500b11]" />
                {selectedEvent.venue}
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3 h-3 text-[#500b11]" />
                {new Date(selectedEvent.eventDate).toLocaleDateString()}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3 h-3 text-[#500b11]" />
                {selectedEvent.startTime} – {selectedEvent.endTime}
              </span>
            </div>
          </div>

          {/* Attendance Time Slots (Morning, Afternoon, or Both) */}
          {(() => {
            const slots = getAttendanceSlots(selectedEvent);
            return (
              <div className={`grid gap-2 ${slots.length === 2 ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'}`}>
                {slots.map((slot) => (
                  <div
                    key={slot.label}
                    className={`p-2 rounded-xl border text-center ${
                      slot.iso
                        ? 'bg-emerald-50/70 border-emerald-200'
                        : 'bg-rose-50/60 border-rose-200'
                    }`}
                  >
                    <span className="text-[8px] font-extrabold uppercase tracking-wider text-slate-600 block">
                      {slot.label}
                    </span>
                    <span className="font-mono text-xs font-bold text-slate-900 block my-0.5">
                      {formatTimeCell(slot.iso)}
                    </span>
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-[8px] font-extrabold uppercase ${
                        slot.iso
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {slot.iso ? 'Present' : 'Absent'}
                    </span>
                  </div>
                ))}
              </div>
            );
          })()}

          {/* Signature Block */}
          <div className="grid grid-cols-3 gap-2 sm:gap-4 pt-2 border-t border-slate-200">
            {['Student Signature', 'SSC Officer / Certifier', 'Date Issued'].map((label) => (
              <div key={label} className="text-center">
                <div className="border-b border-slate-300 h-6 mb-1" />
                <span className="text-[8px] text-slate-500 uppercase font-semibold">{label}</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="max-w-[648px] mx-auto bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-400">
          No events found for your account yet.
        </div>
      )}
    </div>
  );
}
