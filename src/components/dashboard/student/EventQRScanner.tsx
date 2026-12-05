'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { X, AlertCircle, ArrowLeft, Camera, UserCheck } from 'lucide-react';

interface EventQRScannerProps {
  onScan: (token: string) => void;
  onClose: () => void;
}

export function EventQRScanner({ onScan, onClose }: EventQRScannerProps) {
  const scannerRef = useRef<HTMLDivElement>(null);
  const html5QrRef = useRef<any>(null);
  const isStoppingRef = useRef(false);
  const [error, setError] = useState('');

  // Cleanly stop the camera scanner instance
  const stopScanner = useCallback(async () => {
    if (html5QrRef.current && !isStoppingRef.current) {
      isStoppingRef.current = true;
      try {
        await html5QrRef.current.stop();
      } catch {
        /* ignore camera already stopped */
      }
      try {
        await html5QrRef.current.clear();
      } catch {
        /* ignore */
      }
    }
  }, []);

  // Safe exit handler that respects browser history
  const handleSafeClose = useCallback(async () => {
    await stopScanner();
    // If our history state was pushed, pop it cleanly
    if (typeof window !== 'undefined' && window.location.hash === '#scanner') {
      window.history.back();
    } else {
      onClose();
    }
  }, [stopScanner, onClose]);

  // Intercept smartphone hardware / gesture back button to close scanner modal instead of logging out
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Push hash state so physical back button pops the hash rather than leaving the dashboard
    if (window.location.hash !== '#scanner') {
      window.history.pushState({ scannerActive: true }, '', '#scanner');
    }

    const handlePopState = async () => {
      // User tapped smartphone hardware back button or edge swipe gesture
      await stopScanner();
      onClose();
    };

    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
      stopScanner();
      // If modal was unmounted by scanning or clicking inside without popstate, revert hash cleanly
      if (typeof window !== 'undefined' && window.location.hash === '#scanner') {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    };
  }, [stopScanner, onClose]);

  // Initialize camera scanner
  useEffect(() => {
    let active = true;

    import('html5-qrcode')
      .then(({ Html5Qrcode }) => {
        if (!active || !scannerRef.current) return;
        const scanner = new Html5Qrcode('student-event-qr-reader');
        html5QrRef.current = scanner;

        scanner
          .start(
            { facingMode: 'environment' },
            { fps: 10, qrbox: { width: 250, height: 250 } },
            async (decodedText: string) => {
              if (decodedText.startsWith('ACT-EVT-')) {
                await stopScanner();
                if (typeof window !== 'undefined' && window.location.hash === '#scanner') {
                  window.history.replaceState(
                    null,
                    '',
                    window.location.pathname + window.location.search
                  );
                }
                onScan(decodedText);
              } else {
                setError('This is not a valid ActiPass event QR code.');
              }
            },
            () => {}
          )
          .catch((err) => {
            console.error('Camera start error:', err);
            setError('Could not start camera. Please ensure camera permission is granted in your browser settings.');
          });
      })
      .catch((err) => {
        console.error('Module load error:', err);
        setError('Failed to load scanner module.');
      });

    return () => {
      active = false;
      stopScanner();
    };
  }, [onScan, stopScanner]);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4 animate-fadeIn">
      <div className="bg-[#faf6ed] rounded-3xl border-2 border-[#ebdcc8] max-w-sm w-full max-h-[92dvh] shadow-2xl overflow-hidden flex flex-col">
        {/* Top Header Bar with prominent Back Button */}
        <div className="p-3 sm:p-4 bg-[#500b11] text-white flex items-center justify-between gap-2 sm:gap-3 shadow-md shrink-0">
          <button
            onClick={handleSafeClose}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <div className="text-center flex-1 min-w-0">
            <span className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-widest text-amber-300 block truncate">
              Tagoloan Community College
            </span>
            <h3 className="text-xs sm:text-sm font-bold text-white leading-tight truncate">Event Attendance Scanner</h3>
          </div>

          <button
            onClick={handleSafeClose}
            className="p-1.5 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-colors shrink-0"
            aria-label="Close scanner"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-5 space-y-3.5 sm:space-y-4 overflow-y-auto flex-1">
          <div className="text-center space-y-1">
            <p className="text-xs text-slate-600">
              Point your smartphone camera at the official event QR code displayed at the venue entrance.
            </p>
          </div>

          {/* Camera Viewport Container */}
          <div className="relative rounded-2xl overflow-hidden bg-black border-2 border-[#ebdcc8] shadow-inner aspect-square">
            <div id="student-event-qr-reader" ref={scannerRef} className="w-full h-full" />
          </div>

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {/* Admin ID Check-In reminder note instead of manual typing */}
          <div className="p-3 rounded-2xl bg-amber-50/80 border border-amber-200/80 flex items-start gap-2.5 text-left">
            <div className="w-7 h-7 rounded-lg bg-[#500b11] text-amber-300 flex items-center justify-center shrink-0 mt-0.5">
              <UserCheck className="w-4 h-4" />
            </div>
            <div className="space-y-0.5">
              <h4 className="font-bold text-[11px] text-[#500b11] uppercase tracking-wider">
                Having camera issues?
              </h4>
              <p className="text-[11px] text-slate-700 leading-relaxed">
                Admins and council officers at the venue desk can search your Student ID to mark you present directly.
              </p>
            </div>
          </div>

          {/* Clear Bottom Return Button for Phone Users */}
          <button
            onClick={handleSafeClose}
            className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center justify-center gap-2 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Cancel &amp; Return to Dashboard</span>
          </button>
        </div>
      </div>
    </div>
  );
}
