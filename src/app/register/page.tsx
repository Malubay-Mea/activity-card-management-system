'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { UserCheck, ShieldCheck, Lock, Mail, User, IdCard, GraduationCap, KeyRound, AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react';
import { SearchableSelect } from '@/components/SearchableSelect';
import { DEFAULT_DEPARTMENTS } from '@/lib/departments-constants';

export default function RegisterPage() {
  const [departments, setDepartments] = useState<string[]>(DEFAULT_DEPARTMENTS);
  const [activeTab, setActiveTab] = useState<'STUDENT' | 'OFFICER'>('STUDENT');

  useEffect(() => {
    fetch('/api/departments')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.departments) && data.departments.length > 0) {
          setDepartments(data.departments);
        }
      })
      .catch(() => {});
  }, []);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Student Form Fields
  const [studentForm, setStudentForm] = useState({
    fullName: '',
    email: '',
    studentNumber: '',
    course: '',
    yearLevel: '1',
    section: 'A',
    password: '',
    confirmPassword: '',
  });

  // Officer Form Fields
  const [officerForm, setOfficerForm] = useState({
    fullName: '',
    email: '',
    officerPasscode: '',
    password: '',
    confirmPassword: '',
  });

  const handleStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!studentForm.course) {
      setErrorMessage('Please select your degree program / course.');
      return;
    }

    if (studentForm.password !== studentForm.confirmPassword) {
      setErrorMessage('Passwords do not match. Please re-enter your password.');
      return;
    }

    if (studentForm.password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: 'STUDENT',
          fullName: studentForm.fullName.trim(),
          email: studentForm.email.trim(),
          studentNumber: studentForm.studentNumber.trim(),
          course: studentForm.course.trim(),
          yearLevel: Number(studentForm.yearLevel) || 1,
          section: (studentForm.section || 'A').trim().toUpperCase(),
          password: studentForm.password,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('tcc_actipass_session_active', '1');
        }
        setSuccessMessage('Student account created! Redirecting to your Activity Card...');
        setTimeout(() => {
          window.location.replace('/student');
        }, 800);
      } else {
        setErrorMessage(data.error || 'Failed to create student account.');
      }
    } catch (err) {
      setErrorMessage('Network error while connecting to the registration server.');
    } finally {
      setLoading(false);
    }
  };

  const handleOfficerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (officerForm.password !== officerForm.confirmPassword) {
      setErrorMessage('Passwords do not match. Please re-enter your password.');
      return;
    }

    if (officerForm.password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }

    if (!officerForm.officerPasscode.trim()) {
      setErrorMessage('Student Government authorization passcode is required.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: 'OFFICER',
          fullName: officerForm.fullName.trim(),
          email: officerForm.email.trim(),
          officerPasscode: officerForm.officerPasscode.trim(),
          password: officerForm.password,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('tcc_actipass_session_active', '1');
        }
        setSuccessMessage('Officer credentials verified! Redirecting to council portal...');
        setTimeout(() => {
          window.location.replace('/officer');
        }, 800);
      } else {
        setErrorMessage(data.error || 'Authorization failed.');
      }
    } catch (err) {
      setErrorMessage('Network error while verifying officer registration.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto py-5 sm:py-8 px-3 sm:px-4">
      {/* Header with College Emblem */}
      <div className="text-center mb-5 sm:mb-6">
        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full overflow-hidden mx-auto mb-2 border-2 border-[#d49b27] shadow-md bg-[#5c0e14] p-0.5">
          <img src="/tcc-seal-clean.png" alt="TCC Logo" className="w-full h-full object-contain" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-serif font-black text-[#500c14] tracking-tight">
          Create an Account
        </h1>
        <p className="text-xs sm:text-sm text-[#754f4f] mt-1 font-serif italic">
          Tagoloan Community College &bull; Digital Activity Card Portal
        </p>
      </div>

      {/* Role Selection Tabs */}
      <div className="grid grid-cols-2 gap-1.5 sm:gap-2 p-1.5 bg-[#f0e6d6] rounded-2xl mb-5 sm:mb-6 border border-[#d8c5b0]">
        <button
          type="button"
          onClick={() => {
            setActiveTab('STUDENT');
            setErrorMessage('');
          }}
          className={`flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 sm:py-3 px-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
            activeTab === 'STUDENT'
              ? 'bg-[#5c0e14] text-white shadow-md'
              : 'text-[#6b4242] hover:text-[#500c14]'
          }`}
        >
          <UserCheck className="w-4 h-4 shrink-0" />
          <span>I am a Student</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('OFFICER');
            setErrorMessage('');
          }}
          className={`flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 sm:py-3 px-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
            activeTab === 'OFFICER'
              ? 'bg-[#5c0e14] text-white shadow-md'
              : 'text-[#6b4242] hover:text-[#500c14]'
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-amber-300 shrink-0" />
          <span>Council Officer</span>
        </button>
      </div>

      {/* Feedback Alert Banners */}
      {errorMessage && (
        <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-sm flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Registration Alert</p>
            <p className="text-xs mt-0.5">{errorMessage}</p>
          </div>
        </div>
      )}

      {successMessage && (
        <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-sm flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span className="font-semibold">{successMessage}</span>
        </div>
      )}

      {/* Form Container */}
      <div className="bg-[#faf6ed] rounded-3xl border-2 border-[#e8dbc5] shadow-lg p-4 sm:p-8">
        {activeTab === 'STUDENT' ? (
          /* Student Form */
          <form onSubmit={handleStudentSubmit} className="space-y-4">
            <div className="pb-2 border-b border-[#e8dbc5]">
              <span className="text-xs font-bold uppercase tracking-wider text-[#5c0e14]">
                Student Pass Information
              </span>
              <p className="text-xs text-[#754f4f]">Your digital activity card QR will be generated automatically.</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#500c14] mb-1">Full Name *</label>
              <div className="relative">
                <User className="w-4 h-4 text-[#8a6666] absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  placeholder="e.g. Juan Dela Cruz"
                  value={studentForm.fullName}
                  onChange={(e) => setStudentForm({ ...studentForm, fullName: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#d8c5b0] rounded-xl focus:ring-2 focus:ring-[#5c0e14] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#500c14] mb-1">Student ID Number *</label>
                <div className="relative">
                  <IdCard className="w-4 h-4 text-[#8a6666] absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. 2026-10492"
                    value={studentForm.studentNumber}
                    onChange={(e) => setStudentForm({ ...studentForm, studentNumber: e.target.value })}
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#d8c5b0] rounded-xl focus:ring-2 focus:ring-[#5c0e14] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#500c14] mb-1">Email Address *</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#8a6666] absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    placeholder="name@university.edu"
                    value={studentForm.email}
                    onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })}
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#d8c5b0] rounded-xl focus:ring-2 focus:ring-[#5c0e14] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#500c14] mb-1">Degree Program / Course *</label>
              <SearchableSelect
                options={departments}
                value={studentForm.course}
                onChange={(course) => setStudentForm({ ...studentForm, course })}
                placeholder="Select your course..."
                searchPlaceholder="Search course..."
                icon={<GraduationCap className="w-4 h-4" />}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#500c14] mb-1">Year Level</label>
                <select
                  value={studentForm.yearLevel}
                  onChange={(e) => setStudentForm({ ...studentForm, yearLevel: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#d8c5b0] rounded-xl focus:ring-2 focus:ring-[#5c0e14] focus:outline-none font-semibold text-[#500c14]"
                >
                  <option value="1">1st Year</option>
                  <option value="2">2nd Year</option>
                  <option value="3">3rd Year</option>
                  <option value="4">4th Year</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#500c14] mb-1">Section</label>
                <input
                  type="text"
                  placeholder="e.g. A"
                  value={studentForm.section}
                  onChange={(e) => setStudentForm({ ...studentForm, section: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#d8c5b0] rounded-xl focus:ring-2 focus:ring-[#5c0e14] focus:outline-none uppercase font-semibold text-[#500c14]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div>
                <label className="block text-xs font-bold text-[#500c14] mb-1">Password * (Min. 6 chars)</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#8a6666] absolute left-3 top-3" />
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={studentForm.password}
                    onChange={(e) => setStudentForm({ ...studentForm, password: e.target.value })}
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#d8c5b0] rounded-xl focus:ring-2 focus:ring-[#5c0e14] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#500c14] mb-1">Confirm Password *</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#8a6666] absolute left-3 top-3" />
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={studentForm.confirmPassword}
                    onChange={(e) => setStudentForm({ ...studentForm, confirmPassword: e.target.value })}
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#d8c5b0] rounded-xl focus:ring-2 focus:ring-[#5c0e14] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-4 py-3.5 bg-gradient-to-r from-[#500c14] to-[#6d121c] hover:from-[#40080f] hover:to-[#5a0d16] text-white font-bold rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <span>{loading ? 'Creating Student Pass...' : 'Register Student Account'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        ) : (
          /* Student Government Form with Security Passcode */
          <form onSubmit={handleOfficerSubmit} className="space-y-4">
            <div className="pb-2 border-b border-[#e8dbc5]">
              <span className="text-xs font-bold uppercase tracking-wider text-[#5c0e14]">
                Council Officer Verification
              </span>
              <p className="text-xs text-[#754f4f]">
                Granted to Supreme Student Council members with scanning privileges.
              </p>
            </div>

            {/* Security Passcode Field */}
            <div className="p-4 rounded-2xl bg-amber-100/60 border border-amber-300">
              <div className="flex items-center gap-2 text-amber-900 mb-1">
                <KeyRound className="w-4 h-4 text-amber-700" />
                <label className="text-xs font-extrabold uppercase tracking-wider">
                  Council Authorization Passcode *
                </label>
              </div>
              <p className="text-[11px] text-amber-800 mb-2">
                Enter the secret passcode to register as a student government officer.
              </p>
              <input
                type="text"
                required
                placeholder="Enter secret council passcode..."
                value={officerForm.officerPasscode}
                onChange={(e) => setOfficerForm({ ...officerForm, officerPasscode: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-amber-300 text-amber-950 font-mono tracking-wider rounded-xl focus:ring-2 focus:ring-[#5c0e14] focus:outline-none placeholder:text-slate-400"
              />
              <p className="text-[10px] text-amber-700 mt-1 italic">
                (Default passcode: <code className="font-bold">ADMIN2026</code>)
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#500c14] mb-1">Full Name *</label>
              <div className="relative">
                <User className="w-4 h-4 text-[#8a6666] absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  placeholder="e.g. Alex Santos"
                  value={officerForm.fullName}
                  onChange={(e) => setOfficerForm({ ...officerForm, fullName: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#d8c5b0] rounded-xl focus:ring-2 focus:ring-[#5c0e14] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#500c14] mb-1">Official Council Email *</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#8a6666] absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  placeholder="officer@studentcouncil.edu"
                  value={officerForm.email}
                  onChange={(e) => setOfficerForm({ ...officerForm, email: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#d8c5b0] rounded-xl focus:ring-2 focus:ring-[#5c0e14] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div>
                <label className="block text-xs font-bold text-[#500c14] mb-1">Password * (Min. 6 chars)</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#8a6666] absolute left-3 top-3" />
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={officerForm.password}
                    onChange={(e) => setOfficerForm({ ...officerForm, password: e.target.value })}
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#d8c5b0] rounded-xl focus:ring-2 focus:ring-[#5c0e14] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#500c14] mb-1">Confirm Password *</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#8a6666] absolute left-3 top-3" />
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={officerForm.confirmPassword}
                    onChange={(e) => setOfficerForm({ ...officerForm, confirmPassword: e.target.value })}
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#d8c5b0] rounded-xl focus:ring-2 focus:ring-[#5c0e14] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-4 py-3.5 bg-gradient-to-r from-[#500c14] to-[#6d121c] hover:from-[#40080f] hover:to-[#5a0d16] text-white font-bold rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <span>{loading ? 'Verifying Authorization...' : 'Register Council Officer'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        <div className="mt-6 pt-4 border-t border-[#e8dbc5] text-center text-xs text-[#754f4f]">
          Already have an account?{' '}
          <Link href="/login" className="text-[#5c0e14] font-bold hover:underline">
            Sign In here
          </Link>
        </div>
      </div>
    </div>
  );
}
