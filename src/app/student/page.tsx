'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, AlertCircle, X, QrCode, CalendarCheck, ShieldCheck, FileSpreadsheet, MessageSquare, ArrowRight } from 'lucide-react';
import { StudentData } from '@/components/dashboard/student/types';
import { StudentSidebar, StudentTab } from '@/components/dashboard/student/StudentSidebar';
import { StudentTopBar } from '@/components/dashboard/student/StudentTopBar';
import { StudentInfoCard } from '@/components/dashboard/student/StudentInfoCard';
import { EventQRScanner } from '@/components/dashboard/student/EventQRScanner';
import { StudentScanSection } from '@/components/dashboard/student/StudentScanSection';
import { StudentClearanceSection } from '@/components/dashboard/student/StudentClearanceSection';
import { StudentAttendanceList } from '@/components/dashboard/student/StudentAttendanceList';
import { EventFeedbackModal } from '@/components/dashboard/student/EventFeedbackModal';
import { StudentFeedbackView } from '@/components/dashboard/student/StudentFeedbackView';
import { StudentAnnouncementsView } from '@/components/dashboard/student/StudentAnnouncementsView';
import { StudentNotificationModal } from '@/components/dashboard/student/StudentNotificationModal';
import { StudentNotificationListener } from '@/components/dashboard/student/StudentNotificationListener';
import { StudentMobileNav } from '@/components/dashboard/student/StudentMobileNav';
import {
  StudentLoadingView,
  StudentUnauthenticatedGate,
  OfficerViewingNotice,
} from '@/components/dashboard/student/StudentAuthGate';

export default function StudentDashboard() {
  const router = useRouter();
  const [student, setStudent] = useState<StudentData | null>(null);
  const [isOfficer, setIsOfficer] = useState(false);
  const [officerName, setOfficerName] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);

  // Navigation & Layout
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<StudentTab>('pass');

  // Scanner & Result states
  const [showScanner, setShowScanner] = useState(false);
  const [scanResult, setScanResult] = useState<{
    success: boolean;
    message: string;
    scanType?: string;
    scanLabel?: string;
    sessionLabel?: string;
    eventTitle?: string;
    department?: string | null;
    timestamp?: string;
  } | null>(null);

  // Clearance modal toggle
  const [showClearance, setShowClearance] = useState(false);

  // Notification modal state
  const [showNotificationModal, setShowNotificationModal] = useState(false);

  // Feedback modal state
  const [selectedFeedbackEvent, setSelectedFeedbackEvent] = useState<any>(null);

  // Presence Filters & Search
  const [presenceFilter, setPresenceFilter] = useState<'ALL' | 'PRESENT' | 'PENDING'>('ALL');
  const [searchEventQuery, setSearchEventQuery] = useState('');

  const fetchStudentData = () => {
    setRefreshing(true);
    fetch('/api/student/me', { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) {
          setAuthenticated(false);
          setLoading(false);
          setRefreshing(false);
          return;
        }
        const data = await res.json();
        setAuthenticated(true);
        if (data.isOfficer) {
          setIsOfficer(true);
          setOfficerName(data.userName);
        } else {
          setStudent(data.student);
        }
        setLoading(false);
        setRefreshing(false);
      })
      .catch(() => {
        setAuthenticated(false);
        setLoading(false);
        setRefreshing(false);
      });
  };

  useEffect(() => {
    // If browser was closed or session is inactive, force auto-logout
    if (typeof window !== 'undefined' && !sessionStorage.getItem('tcc_actipass_session_active')) {
      fetch('/api/auth/me', { method: 'POST' }).finally(() => {
        window.location.replace('/login');
      });
      return;
    }

    fetchStudentData();
  }, []);

  useEffect(() => {
    if (activeTab === 'clearance' || activeTab === 'campus-events' || activeTab === 'dept-events') {
      fetchStudentData();
    }
  }, [activeTab]);

  const handleLogout = async () => {
    try {
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('tcc_actipass_session_active');
      }
      await fetch('/api/auth/me', { method: 'POST' });
    } catch {
      /* ignore */
    }
    window.location.replace('/login');
  };

  // Handle successful QR scan
  const handleQRScan = async (qrToken: string) => {
    setShowScanner(false);
    setScanResult(null);

    const ev = student?.eventsPresenceList.find((e) => e.qrToken === qrToken);
    if (!ev) {
      setScanResult({
        success: false,
        message: 'No matching event found for this QR code. Make sure you are scanning the official event QR.',
      });
      return;
    }

    try {
      const res = await fetch(`/api/events/${ev.id}/attend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ qrToken }),
      });
      const data = await res.json();
      if (res.ok) {
        const fallbackSessionLabel =
          ev.sessionMode === 'MORNING'
            ? 'Morning Only'
            : ev.sessionMode === 'AFTERNOON'
            ? 'Afternoon Only'
            : 'Morning & Afternoon (Both)';
        setScanResult({
          success: true,
          message: data.message,
          scanType: data.scanType,
          scanLabel: data.scanLabel,
          sessionLabel: data.sessionLabel || fallbackSessionLabel,
          eventTitle: data.eventTitle || ev.title,
          department: data.department !== undefined ? data.department : ev.department || null,
          timestamp: data.timestamp,
        });
        fetchStudentData();
      } else {
        setScanResult({
          success: false,
          message: data.error || 'Scan failed.',
          eventTitle: ev.title,
          department: ev.department || null,
        });
      }
    } catch {
      setScanResult({ success: false, message: 'Network error. Please try again.' });
    }
  };

  if (loading) {
    return <StudentLoadingView />;
  }

  if (!authenticated) {
    return <StudentUnauthenticatedGate />;
  }

  if (isOfficer) {
    return <OfficerViewingNotice officerName={officerName} />;
  }

  if (!student) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#fcf9f2] text-slate-500">
        Student record not found. Please log in again.
      </div>
    );
  }

  const eventsList = student.eventsPresenceList || [];
  const filteredEvents = eventsList.filter((ev) => {
    const matchesSearch =
      ev.title.toLowerCase().includes(searchEventQuery.toLowerCase()) ||
      ev.venue.toLowerCase().includes(searchEventQuery.toLowerCase());
    const matchesFilter =
      presenceFilter === 'ALL' ||
      (presenceFilter === 'PRESENT' && ev.isPresent) ||
      (presenceFilter === 'PENDING' && !ev.isPresent);
    return matchesSearch && matchesFilter;
  });

  const campusEvents = eventsList.filter((e) => !e.department);
  const deptEvents = eventsList.filter((e) => Boolean(e.department));
  const filteredCampusEvents = filteredEvents.filter((e) => !e.department);
  const filteredDeptEvents = filteredEvents.filter((e) => Boolean(e.department));

  const doneEvents = eventsList.filter((e) => e.isDone);
  const activeScanEvents = eventsList.filter(
    (e) => e.scanWindowStatus !== 'CLOSED' && e.scanWindowStatus !== 'NOT_OPEN'
  );

  return (
    <div className="min-h-screen bg-[#fcf9f2]">
      {/* 1. Student Sidebar */}
      <StudentSidebar
        isOpen={sidebarOpen}
        activeTab={activeTab}
        onTabChange={(tab) => setActiveTab(tab)}
        onClose={() => setSidebarOpen(false)}
        onLogout={handleLogout}
        onOpenNotifications={() => setShowNotificationModal(true)}
        studentName={student.fullName}
        studentNumber={student.studentNumber}
      />

      {/* Main Content Area */}
      <div className="lg:pl-64 flex flex-col min-h-screen">
        {/* 2. Student Top Bar */}
        <StudentTopBar
          onToggleSidebar={() => setSidebarOpen(true)}
          studentName={student.fullName}
          isCleared={student.stats.isCleared}
          onLogout={handleLogout}
          onOpenNotifications={() => setShowNotificationModal(true)}
        />

        {/* 3. Main Dashboard Body */}
        <main className="flex-1 p-3.5 sm:p-6 lg:p-8 pb-24 lg:pb-8 max-w-7xl w-full mx-auto space-y-5 sm:space-y-6">
          {/* Scan Result Feedback Toast */}
          {scanResult && (
            <div
              className={`p-4 rounded-2xl shadow-md border flex items-start justify-between gap-3 animate-fadeIn ${
                scanResult.success
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : 'bg-rose-50 border-rose-300 text-rose-900'
              }`}
            >
              <div className="flex items-start gap-2.5 min-w-0">
                {scanResult.success ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1.5 min-w-0">
                  <span className="text-xs sm:text-sm font-bold block">{scanResult.message}</span>
                  {(scanResult.scanLabel || scanResult.sessionLabel || scanResult.eventTitle) && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {scanResult.eventTitle && (
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-white/80 border border-black/10 text-slate-800">
                          {scanResult.department ? `Department: ${scanResult.department}` : 'Whole-Campus Event'}
                        </span>
                      )}
                      {scanResult.scanLabel && (
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-extrabold bg-emerald-600 text-white">
                          {scanResult.scanLabel}
                        </span>
                      )}
                      {scanResult.sessionLabel && (
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                          Schedule: {scanResult.sessionLabel}
                        </span>
                      )}
                      {scanResult.timestamp && (
                        <span className="text-[11px] text-emerald-800 font-medium">
                          {new Date(scanResult.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
              <button
                onClick={() => setScanResult(null)}
                className="text-slate-400 hover:text-slate-600 p-1 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* TAB 1: Student Information & Profile (Default Home View) */}
          {activeTab === 'pass' && (
            <div className="space-y-6">
              {/* Comprehensive Student Info Card */}
              <StudentInfoCard student={student} />

              {/* Quick Actions Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <button
                  onClick={() => setActiveTab('campus-events')}
                  className="p-5 rounded-2xl bg-[#faf6ed] border border-[#e8dbc5] hover:border-[#500b11] transition-all text-left shadow-xs group"
                >
                  <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center text-[#500b11] mb-3 group-hover:bg-[#500b11] group-hover:text-amber-300 transition-colors">
                    <CalendarCheck className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-sm text-slate-900">Whole-Campus Events</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    View campus-wide events, arrival &amp; departure timestamps
                  </p>
                </button>

                <button
                  onClick={() => {
                    setActiveTab('scanner');
                    setShowScanner(true);
                  }}
                  className="p-5 rounded-2xl bg-[#faf6ed] border border-[#e8dbc5] hover:border-[#500b11] transition-all text-left shadow-xs group"
                >
                  <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center text-[#500b11] mb-3 group-hover:bg-[#500b11] group-hover:text-amber-300 transition-colors">
                    <QrCode className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-sm text-slate-900">Scan Event QR</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Self-scan event QR code using your phone camera
                  </p>
                </button>

                <button
                  onClick={() => setActiveTab('clearance')}
                  className="p-5 rounded-2xl bg-[#faf6ed] border border-[#e8dbc5] hover:border-[#500b11] transition-all text-left shadow-xs group"
                >
                  <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center text-[#500b11] mb-3 group-hover:bg-[#500b11] group-hover:text-amber-300 transition-colors">
                    <FileSpreadsheet className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-sm text-slate-900">Activity Card</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Check eligibility and print official activity card
                  </p>
                </button>
              </div>
            </div>
          )}

          {/* TAB 2A: Whole-Campus Events */}
          {activeTab === 'campus-events' && (
            <StudentAttendanceList
              eventsList={campusEvents}
              filteredEvents={filteredCampusEvents}
              presenceFilter={presenceFilter}
              searchQuery={searchEventQuery}
              refreshing={refreshing}
              onRefresh={fetchStudentData}
              onFilterChange={setPresenceFilter}
              onSearchChange={setSearchEventQuery}
              onOpenScanner={() => {
                setScanResult(null);
                setShowScanner(true);
              }}
              onLeaveFeedback={(ev) => setSelectedFeedbackEvent(ev)}
            />
          )}

          {/* TAB 2B: Department Events */}
          {activeTab === 'dept-events' && (
            <StudentAttendanceList
              eventsList={deptEvents}
              filteredEvents={filteredDeptEvents}
              presenceFilter={presenceFilter}
              searchQuery={searchEventQuery}
              refreshing={refreshing}
              onRefresh={fetchStudentData}
              onFilterChange={setPresenceFilter}
              onSearchChange={setSearchEventQuery}
              onOpenScanner={() => {
                setScanResult(null);
                setShowScanner(true);
              }}
              onLeaveFeedback={(ev) => setSelectedFeedbackEvent(ev)}
            />
          )}

          {/* TAB 3: Scan Event QR */}
          {activeTab === 'scanner' && (
            <div className="space-y-6">
              <StudentScanSection
                activeScanEvents={activeScanEvents}
                onOpenScanner={() => {
                  setScanResult(null);
                  setShowScanner(true);
                }}
                onBack={() => setActiveTab('pass')}
              />
            </div>
          )}

          {/* TAB 4: Activity Card */}
          {activeTab === 'clearance' && (
            <div className="space-y-6">
              <StudentClearanceSection
                doneEvents={eventsList}
                clearanceSheet={student.clearanceSheet}
                isOpen={true}
                onToggle={() => {}}
                onRefresh={fetchStudentData}
                refreshing={refreshing}
              />
            </div>
          )}

          {/* TAB 5: Announcements */}
          {activeTab === 'announcements' && <StudentAnnouncementsView />}

          {/* TAB 6: Suggestions & Complaints */}
          {activeTab === 'feedback' && (
            <StudentFeedbackView
              events={eventsList.map((e) => ({
                id: e.id,
                title: e.title,
                venue: e.venue,
              }))}
              onOpenFeedbackModal={(ev) => setSelectedFeedbackEvent(ev)}
            />
          )}
        </main>
      </div>

      {/* Camera QR Scanner Modal */}
      {showScanner && (
        <EventQRScanner onScan={handleQRScan} onClose={() => setShowScanner(false)} />
      )}

      {/* Event Feedback Modal (Suggestions & Complaints) */}
      {selectedFeedbackEvent && (
        <EventFeedbackModal
          event={{
            id: selectedFeedbackEvent.id,
            title: selectedFeedbackEvent.title,
            venue: selectedFeedbackEvent.venue,
            eventDate: selectedFeedbackEvent.eventDate,
          }}
          onClose={() => setSelectedFeedbackEvent(null)}
        />
      )}

      {/* Real-time Notification Listener & Banner Chime */}
      <StudentNotificationListener
        onNewEventNotification={fetchStudentData}
        onOpenEventsTab={() => setActiveTab('campus-events')}
      />

      {/* Push Notification Setup Modal */}
      <StudentNotificationModal
        isOpen={showNotificationModal}
        onClose={() => setShowNotificationModal(false)}
      />

      {/* Mobile Bottom Navigation */}
      <StudentMobileNav
        activeTab={activeTab}
        onTabChange={(tab) => setActiveTab(tab)}
        onOpenScanner={() => {
          setActiveTab('scanner');
          setScanResult(null);
          setShowScanner(true);
        }}
        onOpenMenu={() => setSidebarOpen(true)}
      />
    </div>
  );
}
