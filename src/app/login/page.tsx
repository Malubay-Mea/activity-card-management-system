'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { User, Lock, Eye, EyeOff, AlertCircle, ArrowRight, X, Bell, KeyRound, CheckCircle2, Mail } from 'lucide-react';
import { StudentNotificationModal } from '@/components/dashboard/student/StudentNotificationModal';

export default function LoginPage() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showNotificationModal, setShowNotificationModal] = useState(false);

  // Enforce auto-logout when browser was previously closed
  useEffect(() => {
    const isSessionActive = typeof window !== 'undefined' && sessionStorage.getItem('tcc_actipass_session_active');
    if (!isSessionActive) {
      // Browser was closed! Invalidate any persisting session cookie
      fetch('/api/auth/me', { method: 'POST' }).catch(() => {});
      return;
    }

    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (data?.user) {
          if (data.user.role === 'OFFICER' || data.user.role === 'ADMIN') {
            window.location.replace('/officer');
          } else {
            window.location.replace('/student');
          }
        }
      })
      .catch(() => {});
  }, []);

  // Error handling states
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ identifier?: string; password?: string }>({});
  const [showForgotPasswordInfo, setShowForgotPasswordInfo] = useState(false);
  const [resetStep, setResetStep] = useState<'request' | 'verify' | 'done'>('request');
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetInfo, setResetInfo] = useState('');

  const openForgotPasswordModal = () => {
    setResetStep('request');
    setResetIdentifier(identifier.trim());
    setResetCode('');
    setNewPassword('');
    setConfirmNewPassword('');
    setResetError('');
    setResetInfo('');
    setShowForgotPasswordInfo(true);
  };

  const parseJsonResponse = async (res: Response): Promise<{ error?: string; message?: string } | null> => {
    const text = await res.text();
    if (!text) return null;
    try {
      return JSON.parse(text);
    } catch {
      return null;
    }
  };

  const handleSendResetCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError('');
    setResetInfo('');

    if (!resetIdentifier.trim()) {
      setResetError('Please enter your registered email address or Student ID.');
      return;
    }

    setResetLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: resetIdentifier.trim() }),
      });
      const data = await parseJsonResponse(res);
      if (!res.ok) {
        setResetError(
          data?.error || `Server error (${res.status}) while sending OTP. Please check the server logs and try again.`
        );
        return;
      }
      setResetInfo(data?.message || 'Check your Gmail for the 6-digit OTP.');
      setResetStep('verify');
    } catch {
      setResetError('Could not reach the server while sending OTP. Make sure the server finished restarting and try again.');
    } finally {
      setResetLoading(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError('');

    if (!resetCode.trim()) {
      setResetError('Please enter the 6-digit code sent to your email.');
      return;
    }
    if (newPassword.length < 6) {
      setResetError('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setResetError('Passwords do not match.');
      return;
    }

    setResetLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: resetIdentifier.trim(),
          code: resetCode.trim(),
          newPassword,
        }),
      });
      const data = await parseJsonResponse(res);
      if (!res.ok) {
        setResetError(
          data?.error || `Server error (${res.status}) while resetting password. Please try again.`
        );
        return;
      }
      setResetStep('done');
    } catch {
      setResetError('Could not reach the server while resetting password. Make sure the server finished restarting and try again.');
    } finally {
      setResetLoading(false);
    }
  };

  // Clear specific field error when user starts typing
  const handleIdentifierChange = (value: string) => {
    setIdentifier(value);
    if (fieldErrors.identifier) {
      setFieldErrors((prev) => ({ ...prev, identifier: undefined }));
    }
    if (errorMessage) {
      setErrorMessage('');
    }
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    if (fieldErrors.password) {
      setFieldErrors((prev) => ({ ...prev, password: undefined }));
    }
    if (errorMessage) {
      setErrorMessage('');
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    // Client-side field validations
    const cleanIdentifier = identifier.trim();
    const errors: { identifier?: string; password?: string } = {};

    if (!cleanIdentifier) {
      errors.identifier = 'Username or email address is required.';
    }

    if (!password) {
      errors.password = 'Password is required.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanIdentifier, password }),
      });

      let data;
      try {
        data = await res.json();
      } catch {
        throw new Error('Invalid response received from server.');
      }

      if (res.ok && data?.user) {
        // Mark session active for current browser window/tab
        sessionStorage.setItem('tcc_actipass_session_active', '1');

        if (data.user.role === 'OFFICER' || data.user.role === 'ADMIN') {
          window.location.replace('/officer');
        } else {
          window.location.replace('/student');
        }
      } else {
        setErrorMessage(data?.error || 'Authentication failed. Please verify your credentials.');
      }
    } catch (err: unknown) {
      console.error('Login request failed:', err);
      setErrorMessage(
        'Unable to connect to the authentication server. Please check your network connection and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-[calc(100dvh-4rem)] flex items-center justify-center p-3.5 sm:p-6 lg:p-10 overflow-hidden bg-gradient-to-br from-[#38060a] via-[#5c0e14] to-[#260508]">
      {/* Ambient background lighting */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-20 left-10 w-96 h-96 bg-red-900/30 rounded-full blur-3xl pointer-events-none" />

      {/* Main Grid: Left Side Emblem & Right Side Card */}
      <div className="relative z-10 w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left Column: Official Tagoloan Community College Seal */}
        <div className="hidden lg:flex lg:col-span-6 flex-col items-center justify-center text-center p-6 space-y-6">
          <div className="relative group">
            <div className="absolute inset-0 rounded-full bg-amber-400/20 blur-2xl group-hover:bg-amber-400/30 transition-all" />
            <img
              src="/tcc-seal.png"
              alt="Tagoloan Community College Official Seal"
              className="relative w-80 h-80 xl:w-96 xl:h-96 object-contain drop-shadow-[0_20px_35px_rgba(0,0,0,0.65)] hover:scale-105 transition-transform duration-500"
            />
          </div>

          <div className="space-y-1">
            <h2 className="text-2xl xl:text-3xl font-serif font-black tracking-wide text-white drop-shadow">
              TAGOLOAN COMMUNITY COLLEGE
            </h2>
            <p className="text-xs xl:text-sm font-semibold tracking-widest uppercase text-amber-300/90">
              Vincit Omnia Veritas &bull; Founded 2003
            </p>
          </div>

          <p className="text-xs text-amber-100/70 max-w-md mx-auto leading-relaxed italic">
            "Official Institutional Portal for Digital Activity Card Tracking, Attendance Validation, and Academic Clearance Management."
          </p>
        </div>

        {/* Right Column: Institutional Login Card */}
        <div className="w-full lg:col-span-6 flex justify-center">
          <div className="w-full max-w-md bg-[#faf6ed] rounded-3xl shadow-[0_25px_60px_-15px_rgba(0,0,0,0.7)] border-2 border-[#e8dbc5] p-5 sm:p-9 relative overflow-hidden">
            {/* Top gold institutional accent band */}
            <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-[#d49b27] via-amber-300 to-[#d49b27]" />

            {/* Mobile emblem header */}
            <div className="flex flex-col items-center text-center mb-6 lg:hidden">
              <img
                src="/tcc-seal.png"
                alt="TCC Seal"
                className="w-20 h-20 object-contain drop-shadow-md mb-2"
              />
              <span className="font-serif font-black text-xs text-[#500c14] tracking-wider uppercase">
                Tagoloan Community College
              </span>
            </div>

            {/* Title Header */}
            <div className="text-center sm:text-left mb-6">
              <h1 className="text-2xl sm:text-3xl font-serif font-black text-[#500c14] tracking-tight">
                Welcome Back
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 font-medium">
                Sign in to your student or officer institutional account
              </p>
            </div>

            {/* General Alert banner for network or server errors */}
            {errorMessage && (
              <div
                className="mb-5 p-3.5 bg-rose-50 border border-rose-300 text-rose-900 rounded-2xl text-xs flex items-start gap-2.5 shadow-xs animate-shake"
                role="alert"
              >
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div className="flex-1 font-medium leading-relaxed">{errorMessage}</div>
                <button
                  type="button"
                  onClick={() => setErrorMessage('')}
                  className="text-rose-500 hover:text-rose-800 p-0.5 rounded-md"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleLogin} className="space-y-4" noValidate>
              {/* Username / Email Field */}
              <div>
                <label
                  htmlFor="identifier"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                >
                  Username or Email Address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    id="identifier"
                    type="text"
                    autoComplete="username"
                    required
                    value={identifier}
                    onChange={(e) => handleIdentifierChange(e.target.value)}
                    placeholder="student.202410023 or user@tcc.edu.ph"
                    className={`w-full pl-10 pr-4 py-3 bg-white border ${
                      fieldErrors.identifier
                        ? 'border-rose-400 focus:ring-rose-500'
                        : 'border-[#d9cbba] focus:border-[#500c14] focus:ring-[#500c14]'
                    } rounded-2xl text-base sm:text-sm text-slate-900 placeholder:text-slate-400 font-medium focus:outline-none focus:ring-2 focus:ring-opacity-20 shadow-inner transition-all`}
                  />
                </div>
                {fieldErrors.identifier && (
                  <p className="text-[11px] font-bold text-rose-600 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    <span>{fieldErrors.identifier}</span>
                  </p>
                )}
              </div>

              {/* Password Field */}
              <div>
                <label
                  htmlFor="password"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => handlePasswordChange(e.target.value)}
                    placeholder="Enter your confidential password"
                    className={`w-full pl-10 pr-11 py-3 bg-white border ${
                      fieldErrors.password
                        ? 'border-rose-400 focus:ring-rose-500'
                        : 'border-[#d9cbba] focus:border-[#500c14] focus:ring-[#500c14]'
                    } rounded-2xl text-base sm:text-sm text-slate-900 placeholder:text-slate-400 font-medium focus:outline-none focus:ring-2 focus:ring-opacity-20 shadow-inner transition-all`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 focus:outline-none"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="text-[11px] font-bold text-rose-600 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    <span>{fieldErrors.password}</span>
                  </p>
                )}
                <div className="flex justify-end mt-1.5">
                  <button
                    type="button"
                    onClick={openForgotPasswordModal}
                    className="text-xs font-bold text-[#500c14] hover:text-[#d49b27] transition-colors"
                  >
                    Forgot Password?
                  </button>
                </div>
              </div>

              {/* Remember Me Checkbox */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  id="remember-me"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 text-[#500c14] border-slate-300 rounded focus:ring-[#500c14]"
                />
                <label
                  htmlFor="remember-me"
                  className="text-xs font-semibold text-slate-700 cursor-pointer select-none"
                >
                  Remember my username on this device
                </label>
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-4 bg-gradient-to-r from-[#500c14] to-[#6d131e] hover:from-[#3e080e] hover:to-[#5c0e14] text-white font-bold text-sm rounded-2xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {loading ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-amber-300 border-t-transparent rounded-full animate-spin" />
                      <span>Authenticating Credentials...</span>
                    </div>
                  ) : (
                    <>
                      <span>Sign In to Portal</span>
                      <ArrowRight className="w-4 h-4 text-amber-300" />
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Institutional Footer divider */}
            <div className="mt-8 pt-5 border-t border-[#ebdcc8] text-center">
              <p className="text-xs text-slate-600 font-medium">
                Don&apos;t have an institutional account yet?{' '}
                <Link
                  href="/register"
                  className="font-bold text-[#500c14] hover:text-[#d49b27] transition-colors underline ml-1"
                >
                  Register Student Profile
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgotPasswordInfo && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowForgotPasswordInfo(false)}
        >
          <div
            className="bg-[#faf6ed] border-2 border-[#e8dbc5] rounded-3xl p-6 sm:p-7 max-w-sm w-full shadow-2xl relative text-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowForgotPasswordInfo(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="w-12 h-12 rounded-2xl bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-800 mb-3 shadow-inner">
              <KeyRound className="w-6 h-6" />
            </div>
            <h3 className="text-base font-black text-[#500c14] font-serif">
              Reset Password
            </h3>

            {resetError && (
              <div className="mt-3 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{resetError}</span>
              </div>
            )}

            {resetInfo && resetStep !== 'done' && (
              <div className="mt-3 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
                {resetInfo}
              </div>
            )}

            {resetStep === 'request' && (
              <form onSubmit={handleSendResetCode} className="mt-3 space-y-3">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Enter your registered Gmail/email address or Student ID. We&apos;ll send a 6-digit OTP to your email.
                </p>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    value={resetIdentifier}
                    onChange={(e) => setResetIdentifier(e.target.value)}
                    placeholder="Gmail / Email or Student ID"
                    className="w-full pl-9 pr-3 py-2.5 bg-white border border-[#d9cbba] rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#500c14]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={resetLoading}
                  className="w-full py-2.5 bg-[#500c14] hover:bg-[#3e080e] disabled:opacity-60 text-white text-xs font-bold rounded-xl shadow-md transition-all"
                >
                  {resetLoading ? 'Sending OTP...' : 'Send OTP to Email'}
                </button>
              </form>
            )}

            {resetStep === 'verify' && (
              <form onSubmit={handleConfirmReset} className="mt-3 space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#500c14] mb-1">
                    6-Digit OTP from Gmail
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="000000"
                    className="w-full px-3 py-2 bg-white border border-[#d9cbba] rounded-xl text-sm font-mono tracking-widest text-center text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#500c14]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#500c14] mb-1">
                    New Password (min. 6 chars)
                  </label>
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3 py-2 bg-white border border-[#d9cbba] rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#500c14]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#500c14] mb-1">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    required
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3 py-2 bg-white border border-[#d9cbba] rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#500c14]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={resetLoading}
                  className="w-full py-2.5 bg-[#500c14] hover:bg-[#3e080e] disabled:opacity-60 text-white text-xs font-bold rounded-xl shadow-md transition-all"
                >
                  {resetLoading ? 'Resetting...' : 'Update Password'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setResetStep('request');
                    setResetError('');
                  }}
                  className="w-full text-[11px] font-semibold text-slate-500 hover:text-[#500c14]"
                >
                  Resend or change email
                </button>
              </form>
            )}

            {resetStep === 'done' && (
              <div className="mt-3 space-y-4">
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                  <span>Your password has been updated! You can now sign in with your new password.</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowForgotPasswordInfo(false)}
                  className="w-full py-2.5 bg-[#500c14] hover:bg-[#3e080e] text-white text-xs font-bold rounded-xl shadow-md transition-all"
                >
                  Back to Sign In
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quick Access GCash-style Push Notification Button */}
      <button
        type="button"
        onClick={() => setShowNotificationModal(true)}
        className="fixed bottom-4 right-4 z-40 bg-white/95 backdrop-blur-md border border-[#ebdcc8] text-[#500b11] px-3.5 py-2 rounded-2xl shadow-lg hover:shadow-xl transition-all text-xs font-bold flex items-center gap-2 group cursor-pointer"
        title="Get GCash-style lock screen event notifications directly on your phone"
      >
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        <Bell className="w-4 h-4 text-amber-600 group-hover:rotate-12 transition-transform" />
        <span className="hidden sm:inline">Phone Push Alerts</span>
        <span className="sm:hidden">Alerts</span>
      </button>

      {/* Student Notification Setup Modal */}
      <StudentNotificationModal
        isOpen={showNotificationModal}
        onClose={() => setShowNotificationModal(false)}
      />

      {/* Elegant Bottom Wavy Accent matching the design mockup */}
      <svg
        className="absolute bottom-0 left-0 w-full h-16 sm:h-24 md:h-32 pointer-events-none"
        viewBox="0 0 1440 180"
        fill="none"
        preserveAspectRatio="none"
      >
        <path
          d="M0,120 C320,180 720,80 1100,140 C1280,165 1380,135 1440,120 L1440,180 L0,180 Z"
          fill="#d49b27"
          opacity="0.9"
        />
        <path
          d="M0,135 C300,195 680,95 1060,150 C1240,175 1360,150 1440,135 L1440,180 L0,180 Z"
          fill="#ffffff"
        />
      </svg>
    </div>
  );
}
