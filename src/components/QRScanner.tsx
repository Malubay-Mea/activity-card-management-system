'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CheckCircle, AlertTriangle, RefreshCw, Volume2, Search, ArrowRight } from 'lucide-react';

interface QRScannerProps {
  eventId: string;
  eventName: string;
  onScanResult: (token: string) => Promise<{ success: boolean; message: string; studentName?: string; studentNumber?: string }>;
}

export function QRScanner({ eventId, eventName, onScanResult }: QRScannerProps) {
  const [scannerStarted, setScannerStarted] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' | 'idle' }>({
    text: 'Position the student QR code inside the camera box.',
    type: 'idle',
  });
  const [manualToken, setManualToken] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [recentScans, setRecentScans] = useState<Array<{ name: string; number: string; time: string; success: boolean }>>([]);

  const html5QrCodeRef = useRef<Html5Qrcode | null>(null);
  const isCooldownRef = useRef(false);

  // Synthesize clean audio beeps via Web Audio API
  const playBeep = (isSuccess: boolean) => {
    try {
      const audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (isSuccess) {
        osc.frequency.setValueAtTime(880, audioCtx.currentTime); // A5 note
        gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.15);
        osc.start(audioCtx.currentTime);
        osc.stop(audioCtx.currentTime + 0.15);
      } else {
        osc.frequency.setValueAtTime(220, audioCtx.currentTime); // Low buzz
        gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3);
        osc.start(audioCtx.currentTime);
        osc.stop(audioCtx.currentTime + 0.3);
      }
    } catch (e) {
      // Audio autoplay may be muted by browser
    }
  };

  const handleDecoded = useCallback(
    async (decodedText: string) => {
      if (isCooldownRef.current || isProcessing) return;

      isCooldownRef.current = true;
      setIsProcessing(true);

      const res = await onScanResult(decodedText.trim());
      const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

      if (res.success) {
        playBeep(true);
        if (navigator.vibrate) navigator.vibrate(100);

        setStatusMessage({
          text: `Marked Present: ${res.studentName} (${res.studentNumber})`,
          type: 'success',
        });

        setRecentScans((prev) => [
          {
            name: res.studentName || 'Student',
            number: res.studentNumber || decodedText,
            time: now,
            success: true,
          },
          ...prev.slice(0, 9),
        ]);
      } else {
        playBeep(false);
        if (navigator.vibrate) navigator.vibrate([100, 50, 100]);

        setStatusMessage({
          text: res.message,
          type: 'error',
        });

        setRecentScans((prev) => [
          {
            name: res.message,
            number: decodedText.slice(0, 8),
            time: now,
            success: false,
          },
          ...prev.slice(0, 9),
        ]);
      }

      setIsProcessing(false);

      // 2.0s cooldown before scanning the next code to prevent jitter
      setTimeout(() => {
        isCooldownRef.current = false;
      }, 2000);
    },
    [isProcessing, onScanResult]
  );

  useEffect(() => {
    const scannerId = 'reader';
    const html5QrCode = new Html5Qrcode(scannerId);
    html5QrCodeRef.current = html5QrCode;

    const config = {
      fps: 10,
      qrbox: { width: 250, height: 250 },
      aspectRatio: 1.0,
    };

    html5QrCode
      .start({ facingMode: 'environment' }, config, (decodedText) => {
        handleDecoded(decodedText);
      }, () => {
        // ignore per-frame scan errors
      })
      .then(() => setScannerStarted(true))
      .catch((err) => {
        console.warn('Camera could not be started directly:', err);
        setScannerStarted(false);
      });

    return () => {
      if (html5QrCodeRef.current && html5QrCodeRef.current.isScanning) {
        html5QrCodeRef.current.stop().then(() => html5QrCodeRef.current?.clear()).catch(console.error);
      }
    };
  }, [handleDecoded]);

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualToken.trim()) return;
    await handleDecoded(manualToken.trim());
    setManualToken('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Scanner Viewport */}
      <div className="lg:col-span-7 flex flex-col items-center">
        <div className="w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider">
                Live Attendance Scanner
              </span>
              <h2 className="text-lg font-bold text-slate-800">{eventName}</h2>
            </div>
            <div className="flex items-center gap-2">
              <span className={`w-3 h-3 rounded-full ${scannerStarted ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'}`} />
              <span className="text-xs text-slate-500 font-medium">
                {scannerStarted ? 'Camera Active' : 'Initializing...'}
              </span>
            </div>
          </div>

          {/* Camera Frame */}
          <div className="relative overflow-hidden rounded-2xl bg-black aspect-square max-w-md mx-auto flex items-center justify-center">
            <div id="reader" className="w-full h-full" />

            {/* Target Reticle Overlay */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="w-60 h-60 border-2 border-emerald-400/80 rounded-2xl relative">
                <span className="absolute -top-1 -left-1 w-5 h-5 border-t-4 border-l-4 border-emerald-400" />
                <span className="absolute -top-1 -right-1 w-5 h-5 border-t-4 border-r-4 border-emerald-400" />
                <span className="absolute -bottom-1 -left-1 w-5 h-5 border-b-4 border-l-4 border-emerald-400" />
                <span className="absolute -bottom-1 -right-1 w-5 h-5 border-b-4 border-r-4 border-emerald-400" />
              </div>
            </div>
          </div>

          {/* Status Feedback Banner */}
          <div
            className={`mt-4 p-3.5 rounded-xl border text-sm font-semibold flex items-center gap-3 transition-colors ${
              statusMessage.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                : statusMessage.type === 'error'
                ? 'bg-rose-50 text-rose-800 border-rose-300'
                : 'bg-slate-50 text-slate-600 border-slate-200'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : statusMessage.type === 'error' ? (
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
            ) : (
              <Camera className="w-5 h-5 text-slate-400 shrink-0" />
            )}
            <span className="truncate">{statusMessage.text}</span>
          </div>

          {/* Manual Entry Fallback */}
          <form onSubmit={handleManualSubmit} className="mt-4 pt-4 border-t border-slate-100 flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Manual Student Number / QR Token..."
                value={manualToken}
                onChange={(e) => setManualToken(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <button
              type="submit"
              disabled={isProcessing || !manualToken.trim()}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg flex items-center gap-1 transition-all"
            >
              <span>Submit</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Real-time Scan Log Feed */}
      <div className="lg:col-span-5">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 h-full flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-800">Recent Scans Session</h3>
            <span className="text-xs bg-slate-100 text-slate-600 font-semibold px-2 py-0.5 rounded-full">
              {recentScans.filter((s) => s.success).length} Verified
            </span>
          </div>

          <div className="mt-3 flex-1 overflow-y-auto space-y-2 max-h-[420px]">
            {recentScans.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs">
                No scans recorded yet this session. Point scanner at a student's activity QR badge.
              </div>
            ) : (
              recentScans.map((scan, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-xl border flex items-center justify-between text-xs transition-all ${
                    scan.success
                      ? 'bg-emerald-50/60 border-emerald-200 text-emerald-950'
                      : 'bg-rose-50/60 border-rose-200 text-rose-950'
                  }`}
                >
                  <div>
                    <p className="font-bold">{scan.name}</p>
                    <p className="text-[10px] text-slate-500 font-mono">{scan.number}</p>
                  </div>
                  <div className="text-right">
                    <span className="font-semibold block">{scan.time}</span>
                    <span
                      className={`text-[9px] uppercase font-bold px-1.5 py-0.5 rounded ${
                        scan.success ? 'bg-emerald-200/80 text-emerald-800' : 'bg-rose-200/80 text-rose-800'
                      }`}
                    >
                      {scan.success ? 'Recorded' : 'Failed'}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
