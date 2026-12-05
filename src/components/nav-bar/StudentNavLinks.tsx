import Link from 'next/link';
import { UserCheck } from 'lucide-react';

export function StudentNavLinks() {
  return (
    <div className="flex items-center gap-2">
      <Link
        href="/student"
        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200"
      >
        <UserCheck className="w-4 h-4" />
        <span>My Activity Pass</span>
      </Link>
    </div>
  );
}
