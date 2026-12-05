'use client';

import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { BrandLogo } from './BrandLogo';
import { UserProfileMenu, CurrentUser } from './UserProfileMenu';
import { NavBar } from '../nav-bar/NavBar';

export function TopBar() {
  const pathname = usePathname();
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);

  // If in officer or student dashboard area, TopBar yields to the dedicated dashboard layout
  if (pathname.startsWith('/officer') || pathname.startsWith('/student')) {
    return null;
  }

  const fetchSession = () => {
    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        setCurrentUser(data.user || null);
        setLoading(false);
      })
      .catch(() => {
        setCurrentUser(null);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchSession();
  }, [pathname]);

  const handleLogout = async () => {
    try {
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('tcc_actipass_session_active');
      }
      await fetch('/api/auth/me', { method: 'POST' });
    } catch (e) {}
    setCurrentUser(null);
    window.location.replace('/login');
  };

  const isOfficer = currentUser?.role === 'OFFICER' || currentUser?.role === 'ADMIN';
  const isStudent = currentUser?.role === 'STUDENT';

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-2 h-16">
          {/* Top-Bar: Logo & Brand Identity */}
          <BrandLogo isOfficer={isOfficer} isStudent={isStudent} />

          {/* Nav-Bar: Navigation Links & User Menu */}
          <nav className="flex items-center gap-1 sm:gap-2 shrink-0">
            <NavBar
              currentUser={currentUser}
              loading={loading}
              pathname={pathname}
              isOfficer={isOfficer}
              isStudent={isStudent}
            />

            {/* Top-Bar: User Profile Badge & Logout Action */}
            {currentUser && (
              <UserProfileMenu
                user={currentUser}
                isOfficer={isOfficer}
                onLogout={handleLogout}
              />
            )}
          </nav>
        </div>
      </div>
    </header>
  );
}
