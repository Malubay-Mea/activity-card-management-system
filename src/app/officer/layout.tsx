'use client';

import { useState, useEffect } from 'react';
import { OfficerSidebar } from '@/components/dashboard/officer/OfficerSidebar';
import { OfficerTopBar } from '@/components/dashboard/officer/OfficerTopBar';
import { OfficerMobileNav } from '@/components/dashboard/officer/OfficerMobileNav';

export default function OfficerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [officerName, setOfficerName] = useState('Admin');

  useEffect(() => {
    // If browser was closed or session is inactive, force auto-logout
    if (typeof window !== 'undefined' && !sessionStorage.getItem('tcc_actipass_session_active')) {
      fetch('/api/auth/me', { method: 'POST' }).finally(() => {
        window.location.replace('/login');
      });
      return;
    }

    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (data.user?.name) {
          setOfficerName(data.user.name);
        }
      })
      .catch(() => {});
  }, []);

  const handleLogout = async () => {
    try {
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('tcc_actipass_session_active');
      }
      await fetch('/api/auth/me', { method: 'POST' });
    } catch (e) {}
    window.location.replace('/login');
  };

  return (
    <div className="min-h-screen bg-[#f5efe3] flex text-slate-800 font-sans">
      {/* 1. Left Dark Crimson Sidebar */}
      <OfficerSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={handleLogout}
      />

      {/* 2. Main Content Area */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        {/* Top Bar with hamburger menu, bell (badge 2), and profile dropdown */}
        <OfficerTopBar
          onToggleSidebar={() => setSidebarOpen((v) => !v)}
          userName={officerName}
          onLogout={handleLogout}
        />

        {/* Page Content */}
        <main className="flex-1 p-3.5 sm:p-6 lg:p-8 pb-24 lg:pb-8 max-w-7xl w-full mx-auto space-y-5 sm:space-y-6">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <OfficerMobileNav />
    </div>
  );
}
