import Link from 'next/link';
import { LogIn, UserPlus } from 'lucide-react';

interface GuestNavLinksProps {
  pathname: string;
}

export function GuestNavLinks({ pathname }: GuestNavLinksProps) {
  return (
    <div className="flex items-center gap-2">
      <Link
        href="/login"
        className={`flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold rounded-xl transition-all ${
          pathname === '/login'
            ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
            : 'text-slate-600 hover:text-indigo-600 hover:bg-slate-50'
        }`}
      >
        <LogIn className="w-4 h-4" />
        <span>Sign In</span>
      </Link>

      <Link
        href="/register"
        className={`flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold rounded-xl shadow-sm transition-all ${
          pathname === '/register'
            ? 'bg-indigo-700 text-white'
            : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-100'
        }`}
      >
        <UserPlus className="w-4 h-4" />
        <span>Create Account</span>
      </Link>
    </div>
  );
}
