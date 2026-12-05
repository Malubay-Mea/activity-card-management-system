import Link from 'next/link';
import { Lock, LogIn, UserPlus, Info } from 'lucide-react';

export function StudentLoadingView() {
  return (
    <div className="flex items-center justify-center min-h-[50vh]">
      <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

export function StudentUnauthenticatedGate() {
  return (
    <div className="max-w-md mx-auto py-12 px-4 text-center">
      <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm space-y-4">
        <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto border border-indigo-100">
          <Lock className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-black text-slate-900">Sign In Required</h1>
        <p className="text-xs text-slate-500 leading-relaxed">
          Your Activity Pass and attendance records are protected. Please sign in to continue.
        </p>
        <div className="pt-4 flex flex-col gap-2.5">
          <Link
            href="/login"
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 text-sm"
          >
            <LogIn className="w-4 h-4" />
            <span>Log In to Your Account</span>
          </Link>
          <Link
            href="/register"
            className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl transition-all flex items-center justify-center gap-2 text-xs"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Register New Student Account</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export function OfficerViewingNotice({ officerName }: { officerName: string }) {
  return (
    <div className="max-w-md mx-auto py-12 px-4 text-center">
      <div className="bg-amber-50 rounded-3xl p-8 border border-amber-200 shadow-sm space-y-3">
        <div className="w-14 h-14 bg-amber-100 text-amber-700 rounded-2xl flex items-center justify-center mx-auto">
          <Info className="w-7 h-7" />
        </div>
        <h1 className="text-xl font-black text-slate-900">Officer Account</h1>
        <p className="text-xs text-slate-500">
          You are logged in as <strong>{officerName}</strong> (Officer). Student Activity Passes
          are only available to enrolled students.
        </p>
        <Link
          href="/officer"
          className="inline-flex items-center gap-2 mt-2 px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm shadow-sm"
        >
          Go to Officer Dashboard
        </Link>
      </div>
    </div>
  );
}
