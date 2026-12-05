'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  Users,
  Calendar,
  LogOut,
  X,
  Trash2,
  Building2,
  MessageSquare,
} from 'lucide-react';
import { useState } from 'react';
import { DeleteDoneEventsModal } from './DeleteDoneEventsModal';

interface OfficerSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onLogout: () => void;
}

export function OfficerSidebar({ isOpen, onClose, onLogout }: OfficerSidebarProps) {
  const pathname = usePathname();
  const [showDeleteDoneModal, setShowDeleteDoneModal] = useState(false);

  const navItems = [
    {
      label: 'Dashboard',
      href: '/officer',
      icon: Home,
      isActive: pathname === '/officer',
    },
    {
      label: 'Departments',
      href: '/officer/departments',
      icon: Building2,
      isActive: pathname.startsWith('/officer/departments'),
    },
    {
      label: 'Whole-School Events',
      href: '/officer/events',
      icon: Calendar,
      isActive: pathname.startsWith('/officer/events'),
    },
    {
      label: 'Suggestions & Complaints',
      href: '/officer/complaints',
      icon: MessageSquare,
      isActive: pathname.startsWith('/officer/complaints'),
      isSubItem: true,
    },
    {
      label: 'Students',
      href: '/officer/students',
      icon: Users,
      isActive: pathname.startsWith('/officer/students'),
    },
  ];

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden transition-opacity"
        />
      )}

      {/* Sidebar container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-[#500b11] text-white flex flex-col justify-between py-6 px-4 overflow-y-auto transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        <div>
          {/* Mobile close button */}
          <div className="flex justify-end lg:hidden mb-2">
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-white/70 hover:text-white hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Logo & ACTI PASS Branding */}
          <div className="flex flex-col items-center text-center pb-6">
            <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-amber-400 shadow-md mb-3 bg-[#5c0e14] p-0.5">
              <img
                src="/tcc-seal.png"
                alt="Tagoloan Community College"
                className="w-full h-full object-contain"
              />
            </div>
            <h1 className="text-xl font-black tracking-widest text-white uppercase drop-shadow-sm font-sans">
              ACTI PASS
            </h1>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5 mt-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={onClose}
                  className={`flex items-center gap-3 px-4 py-2.5 rounded-2xl text-sm font-semibold transition-all ${
                    item.isSubItem ? 'pl-8 text-xs' : ''
                  } ${
                    item.isActive
                      ? 'bg-[#faf6ed] text-[#500b11] shadow-md font-bold'
                      : 'text-white/85 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      item.isActive ? 'text-[#500b11]' : 'text-white/80'
                    }`}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            {/* Delete Done Events Option */}
            <button
              type="button"
              onClick={() => {
                onClose();
                setShowDeleteDoneModal(true);
              }}
              className="w-full flex items-center gap-3 px-4 py-2.5 rounded-2xl text-sm font-semibold text-amber-200/90 hover:text-white hover:bg-rose-950/40 transition-all text-left group"
            >
              <Trash2 className="w-4 h-4 shrink-0 text-amber-400 group-hover:text-red-300 transition-colors" />
              <span>Delete Done Events</span>
            </button>
          </nav>
        </div>

        {/* Bottom Logout Button */}
        <div className="pt-4 border-t border-white/10">
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-2xl text-sm font-semibold text-white/80 hover:text-white hover:bg-red-900/40 transition-all text-left"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Log-out</span>
          </button>
        </div>
      </aside>

      {/* Delete Done Events Modal */}
      <DeleteDoneEventsModal
        isOpen={showDeleteDoneModal}
        onClose={() => setShowDeleteDoneModal(false)}
      />
    </>
  );
}
