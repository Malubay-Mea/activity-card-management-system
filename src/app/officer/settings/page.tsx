'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ChevronLeft, KeyRound, ShieldCheck, Eye, EyeOff, CheckCircle2, AlertCircle, Lock, RefreshCw, Info } from 'lucide-react';

export default function OfficerSettingsPage() {
  const [activePasscode, setActivePasscode] = useState<string>('');
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [showActivePasscode, setShowActivePasscode] = useState(false);
  const [loading, setLoading] = useState(true);

  // Form State
  const [currentPasscode, setCurrentPasscode] = useState('');
  const [newPasscode, setNewPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' | null }>({
    text: '',
    type: null,
  });

  const fetchPasscode = () => {
    fetch('/api/officer/settings/passcode')
      .then((res) => res.json())
      .then((data) => {
        setActivePasscode(data.passcode || 'ADMIN2026');
        setLastUpdated(data.lastUpdated);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchPasscode();
  }, []);

  const handleUpdatePasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage({ text: '', type: null });

    if (newPasscode !== confirmPasscode) {
      setStatusMessage({ text: 'New passcodes do not match.', type: 'error' });
      return;
    }

    if (newPasscode.length < 6) {
      setStatusMessage({ text: 'New passcode must be at least 6 characters long.', type: 'error' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/officer/settings/passcode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPasscode,
          newPasscode,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setStatusMessage({
          text: 'Private Council Authorization Passcode successfully changed!',
          type: 'success',
        });
        setActivePasscode(data.passcode);
        setCurrentPasscode('');
        setNewPasscode('');
        setConfirmPasscode('');
        fetchPasscode();
      } else {
        setStatusMessage({
          text: data.error || 'Failed to update passcode.',
          type: 'error',
        });
      }
    } catch (err) {
      setStatusMessage({ text: 'Network error communicating with settings server.', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-4 border-amber-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200 shadow-sm flex items-center gap-3">
        <Link
          href="/officer"
          className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-slate-900 leading-tight">
            Council Security & Master Passcode
          </h1>
          <p className="text-xs text-slate-500">
            Manage the secret registration key required to create Student Government officer accounts.
          </p>
        </div>
      </div>

      {/* Main Settings Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Change Passcode Form */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8">
          <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-100">
            <KeyRound className="w-5 h-5 text-amber-600" />
            <h2 className="text-base font-bold text-slate-900">
              Change Private Authorization Passcode
            </h2>
          </div>

          {/* Current Active Key Display */}
          <div className="mb-6 p-4 rounded-2xl bg-amber-50/70 border border-amber-200">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 block">
                  Active Council Passcode:
                </span>
                <div className="font-mono text-base font-bold text-amber-950 mt-0.5">
                  {showActivePasscode ? activePasscode : '••••••••••••'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowActivePasscode(!showActivePasscode)}
                className="p-2 rounded-xl bg-white/80 hover:bg-white text-amber-800 border border-amber-300 text-xs font-semibold flex items-center gap-1 transition-all"
              >
                {showActivePasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                <span>{showActivePasscode ? 'Hide' : 'Reveal'}</span>
              </button>
            </div>
            {lastUpdated && (
              <p className="text-[10px] text-amber-700/80 mt-2">
                Last modified: {new Date(lastUpdated).toLocaleString()}
              </p>
            )}
          </div>

          {/* Feedback Banner */}
          {statusMessage.type && (
            <div
              className={`mb-6 p-4 rounded-xl text-xs font-semibold flex items-center gap-2 border ${
                statusMessage.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border-rose-200'
              }`}
            >
              {statusMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{statusMessage.text}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleUpdatePasscode} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Current Passcode *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="password"
                  required
                  placeholder="Enter current passcode..."
                  value={currentPasscode}
                  onChange={(e) => setCurrentPasscode(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                New Private Passcode *
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  placeholder="e.g. ADMIN2026"
                  value={newPasscode}
                  onChange={(e) => setNewPasscode(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none font-mono"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Choose a strong code known only to council executives and advisers (min 6 characters).
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Confirm New Private Passcode *
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  placeholder="Re-enter new passcode..."
                  value={confirmPasscode}
                  onChange={(e) => setConfirmPasscode(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none font-mono"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-4 py-3 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl shadow-md shadow-amber-200 transition-all flex items-center justify-center gap-2 disabled:opacity-50 text-sm"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{submitting ? 'Updating Passcode...' : 'Save New Council Passcode'}</span>
            </button>
          </form>
        </div>

        {/* Right Column: Explanations & Security Guidelines */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6">
            <div className="flex items-center gap-2 text-indigo-700 mb-3">
              <Info className="w-4 h-4" />
              <h3 className="text-sm font-bold">Why is this Passcode Important?</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed mb-3">
              This passcode guards the <strong>Student Government Officer Registration Gate</strong>. Without it, ordinary students would be able to register themselves as officers and scan attendance passes without supervision.
            </p>
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 text-xs text-slate-500 space-y-2">
              <p className="font-semibold text-slate-700">When should you rotate this passcode?</p>
              <ul className="list-disc pl-4 space-y-1 text-[11px]">
                <li>After annual Supreme Student Council elections.</li>
                <li>When an officer steps down or graduates.</li>
                <li>If the code has been accidentally shared outside the council.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
