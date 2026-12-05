'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Calendar, Building2, Users } from 'lucide-react';

/**
 * Fixed bottom navigation bar on mobile/tablet screens for officer portal routes.
 */
export function OfficerMobileNav() {
  const pathname = usePathname();

  const items = [
    { label: 'Home', href: '/officer', icon: Home, active: pathname === '/officer' },
    { label: 'Events', href: '/officer/events', icon: Calendar, active: pathname.startsWith('/officer/events') },
    { label: 'Depts', href: '/officer/departments', icon: Building2, active: pathname.startsWith('/officer/departments') },
    { label: 'Students', href: '/officer/students', icon: Users, active: pathname.startsWith('/officer/students') },
  ];

  return (
    <nav
      aria-label="Officer mobile navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#faf6ed]/95 backdrop-blur-md border-t border-[#e8dbc5] shadow-[0_-4px_20px_rgba(80,11,17,0.08)] pb-safe print:hidden"
    >
      <div className="grid grid-cols-4 items-center px-1 pt-1.5 pb-1">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-bold transition-colors ${
                item.active
                  ? 'text-[#500b11] bg-amber-100/70'
                  : 'text-slate-500 hover:text-[#500b11]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
