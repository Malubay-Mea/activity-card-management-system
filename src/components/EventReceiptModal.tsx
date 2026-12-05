'use client';

import { useState, useEffect } from 'react';
import { X, Printer, Download, Award, Calendar, MapPin, Users, CheckCircle2, ShieldCheck } from 'lucide-react';
import { EventSessionMode, detectEventSessionMode } from '@/lib/event-session';

interface Attendee {
  id: string;
  studentNumber: string;
  fullName: string;
  course: string;
  yearLevel: number;
  section: string;
  checkedInAt: string;
  timeIn?: string | null;
  timeOut?: string | null;
  afternoonTimeIn?: string | null;
  afternoonTimeOut?: string | null;
  verifiedBy: string;
  remarks: string;
}

interface EventReceiptData {
  receiptNumber: string;
  id: string;
  title: string;
  description: string;
  venue: string;
  academicTerm: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  isMandatory: boolean;
  status: string;
  sessionMode?: EventSessionMode;
  scanOpenAt?: string | null;
  scanCloseAt?: string | null;
  timeOutOpenAt?: string | null;
  timeOutCloseAt?: string | null;
  afternoonInOpenAt?: string | null;
  afternoonInCloseAt?: string | null;
  afternoonOutOpenAt?: string | null;
  afternoonOutCloseAt?: string | null;
  summary: {
    totalVerifiedAttendees: number;
    totalEnrolledStudents: number;
    turnoutPercentage: number;
    courseBreakdown: Record<string, number>;
    certifiedDate: string;
  };
  attendees: Attendee[];
}

export function EventReceiptModal({
  eventId,
  onClose,
}: {
  eventId: string;
  onClose: () => void;
}) {
  const [data, setData] = useState<EventReceiptData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/events/${eventId}`)
      .then((res) => res.json())
      .then((receiptData) => {
        setData(receiptData);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }, [eventId]);

  const sessionMode: EventSessionMode = data
    ? data.sessionMode || detectEventSessionMode(data)
    : 'BOTH';
  const showAm = sessionMode !== 'AFTERNOON';
  const showPm = sessionMode !== 'MORNING';

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadCSV = () => {
    if (!data) return;
    const headers = [
      'Student ID',
      'Student Name',
      'Course',
      'Year & Section',
      ...(showAm ? ['AM In', 'AM Out'] : []),
      ...(showPm ? ['PM In', 'PM Out'] : []),
      'Verified By',
    ];
    const rows = data.attendees.map((a) => [
      `"${a.studentNumber}"`,
      `"${a.fullName}"`,
      `"${a.course}"`,
      `"${a.yearLevel}-${a.section}"`,
      ...(showAm
        ? [
            `"${a.timeIn ? new Date(a.timeIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}"`,
            `"${a.timeOut ? new Date(a.timeOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}"`,
          ]
        : []),
      ...(showPm
        ? [
            `"${a.afternoonTimeIn ? new Date(a.afternoonTimeIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}"`,
            `"${a.afternoonTimeOut ? new Date(a.afternoonTimeOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}"`,
          ]
        : []),
      `"${a.verifiedBy}"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Receipt_${data.receiptNumber}_Attendees.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl relative my-4 sm:my-8 border border-slate-200 overflow-hidden flex flex-col max-h-[92dvh]">
        {/* Modal Top Action Bar (Hidden on print) */}
        <div className="print:hidden p-3 sm:p-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck className="w-5 h-5 text-amber-400 shrink-0" />
            <span className="font-bold text-xs sm:text-sm truncate">Official Event Summary & Receipt</span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 ml-auto">
            <button
              onClick={handlePrint}
              className="px-2.5 sm:px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / PDF</span>
            </button>
            <button
              onClick={handleDownloadCSV}
              className="px-2.5 sm:px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body / Printable Receipt Content */}
        <div className="p-4 sm:p-8 overflow-y-auto flex-1 space-y-5 sm:space-y-6 print:p-0 print:overflow-visible">
          {loading || !data ? (
            <div className="flex items-center justify-center py-16">
              <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="space-y-6">
              {/* Receipt Formal Header */}
              <div className="text-center pb-4 border-b-2 border-slate-900">
                <span className="text-[10px] font-bold tracking-widest uppercase text-slate-500 block">
                  Office of Student Affairs &bull; Supreme Student Council
                </span>
                <h2 className="text-lg sm:text-2xl font-black text-slate-900 uppercase tracking-tight mt-0.5">
                  Official Attendance Certification Receipt
                </h2>
                <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] sm:text-xs text-slate-500 mt-1 font-mono">
                  <span>Reference: <strong>{data.receiptNumber}</strong></span>
                  <span className="hidden sm:inline">&bull;</span>
                  <span>Academic Term: <strong>{data.academicTerm}</strong></span>
                  <span className="hidden sm:inline">&bull;</span>
                  <span>Issued: {new Date(data.summary.certifiedDate).toLocaleDateString()}</span>
                </div>
              </div>

              {/* Event Overview Card */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Event Title</span>
                  <h3 className="text-base font-bold text-slate-900 mt-0.5">{data.title}</h3>
                  <div className="flex items-center gap-1.5 text-slate-600 mt-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>{data.venue}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-600 mt-0.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>
                      {new Date(data.eventDate).toLocaleDateString()} ({data.startTime} - {data.endTime})
                    </span>
                  </div>
                </div>

                <div className="sm:text-right space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Compliance Classification</span>
                  <div>
                    {data.isMandatory ? (
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-extrabold uppercase bg-rose-100 text-rose-800 border border-rose-200">
                        Mandatory Activity
                      </span>
                    ) : (
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-extrabold uppercase bg-slate-100 text-slate-700 border border-slate-200">
                        Optional Activity
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Status: <strong className="text-slate-800 uppercase">{data.status}</strong>
                  </p>
                </div>
              </div>

              {/* Metrics Summary Boxes */}
              <div className="grid grid-cols-3 gap-2 sm:gap-3 text-center">
                <div className="p-2.5 sm:p-3 rounded-xl bg-indigo-50/70 border border-indigo-100">
                  <span className="text-[9px] sm:text-[10px] font-bold text-indigo-700 uppercase block">Verified Present</span>
                  <span className="text-xl sm:text-2xl font-black text-indigo-950 mt-1 block">
                    {data.summary.totalVerifiedAttendees}
                  </span>
                </div>
                <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[9px] sm:text-[10px] font-bold text-slate-600 uppercase block">Total Enrolled</span>
                  <span className="text-xl sm:text-2xl font-black text-slate-800 mt-1 block">
                    {data.summary.totalEnrolledStudents}
                  </span>
                </div>
                <div className="p-2.5 sm:p-3 rounded-xl bg-emerald-50/70 border border-emerald-100">
                  <span className="text-[9px] sm:text-[10px] font-bold text-emerald-700 uppercase block">Turnout Rate</span>
                  <span className="text-xl sm:text-2xl font-black text-emerald-700 mt-1 block">
                    {data.summary.turnoutPercentage}%
                  </span>
                </div>
              </div>

              {/* Department / Course Breakdown */}
              {Object.keys(data.summary.courseBreakdown).length > 0 && (
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                    Turnout Breakdown by Department:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(data.summary.courseBreakdown).map(([course, count]) => (
                      <span
                        key={course}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold border border-slate-200"
                      >
                        {course}: <strong>{count} attendee{count === 1 ? '' : 's'}</strong>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Verified Attendee Log Table */}
              <div>
                <div className="flex items-center justify-between pb-2 border-b border-slate-200 mb-2">
                  <span className="text-xs font-bold uppercase text-slate-800">
                    Certified Attendee Roster ({data.attendees.length})
                  </span>
                </div>

                <div className="overflow-x-auto max-h-56 print:max-h-none border border-slate-200 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                      <tr>
                        <th className="py-2 px-3">Student ID</th>
                        <th className="py-2 px-3">Student Name</th>
                        <th className="py-2 px-3">Course & Year</th>
                        {showAm && <th className="py-2 px-2 text-center">AM In</th>}
                        {showAm && <th className="py-2 px-2 text-center">AM Out</th>}
                        {showPm && <th className="py-2 px-2 text-center">PM In</th>}
                        {showPm && <th className="py-2 px-2 text-center">PM Out</th>}
                        <th className="py-2 px-3">Verification</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.attendees.length === 0 ? (
                        <tr>
                          <td colSpan={4 + (showAm ? 2 : 0) + (showPm ? 2 : 0)} className="py-6 text-center text-slate-400">
                            No attendance records logged for this event.
                          </td>
                        </tr>
                      ) : (
                        data.attendees.map((att) => (
                          <tr key={att.id} className="hover:bg-slate-50/50">
                            <td className="py-2 px-3 font-mono font-bold text-slate-800">{att.studentNumber}</td>
                            <td className="py-2 px-3 font-semibold text-slate-900">{att.fullName}</td>
                            <td className="py-2 px-3 text-slate-500">
                              {att.course} ({att.yearLevel}-{att.section})
                            </td>
                            {showAm && (
                              <>
                                <td className="py-2 px-2 text-center text-slate-700 font-mono text-[11px]">
                                  {att.timeIn ? new Date(att.timeIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                                </td>
                                <td className="py-2 px-2 text-center text-slate-700 font-mono text-[11px]">
                                  {att.timeOut ? new Date(att.timeOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                                </td>
                              </>
                            )}
                            {showPm && (
                              <>
                                <td className="py-2 px-2 text-center text-slate-700 font-mono text-[11px]">
                                  {att.afternoonTimeIn ? new Date(att.afternoonTimeIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                                </td>
                                <td className="py-2 px-2 text-center text-slate-700 font-mono text-[11px]">
                                  {att.afternoonTimeOut ? new Date(att.afternoonTimeOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                                </td>
                              </>
                            )}
                            <td className="py-2 px-3 text-emerald-700 font-medium text-[11px]">
                              ✓ {att.verifiedBy}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Official Council Signatures Stamp Footer */}
              <div className="pt-6 border-t-2 border-slate-900 grid grid-cols-2 gap-8 text-center text-xs">
                <div>
                  <div className="h-10 border-b border-slate-400 w-3/4 mx-auto mb-1" />
                  <p className="font-bold text-slate-900">SSC Chief Attendance Officer</p>
                  <p className="text-[10px] text-slate-400">Supreme Student Council</p>
                </div>
                <div>
                  <div className="h-10 border-b border-slate-400 w-3/4 mx-auto mb-1" />
                  <p className="font-bold text-slate-900">Dean / Director of Student Affairs</p>
                  <p className="text-[10px] text-slate-400">Office of Student Affairs</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
