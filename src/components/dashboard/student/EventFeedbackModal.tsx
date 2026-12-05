'use client';

import { useState, useEffect } from 'react';
import { X, Send, Lightbulb, AlertTriangle, Star, CheckCircle2, MessageSquare, ShieldCheck, RefreshCw, AlertCircle } from 'lucide-react';

interface FeedbackItem {
  id: string;
  type: 'SUGGESTION' | 'COMPLAINT';
  subject: string | null;
  message: string;
  rating: number | null;
  isAnonymous: boolean;
  status: 'PENDING' | 'REVIEWED' | 'RESOLVED';
  adminNote: string | null;
  createdAt: string;
}

interface EventFeedbackModalProps {
  event: {
    id: string;
    title: string;
    venue: string;
    eventDate: string;
  };
  onClose: () => void;
}

export function EventFeedbackModal({ event, onClose }: EventFeedbackModalProps) {
  const [type, setType] = useState<'SUGGESTION' | 'COMPLAINT'>('SUGGESTION');
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);

  const [loading, setLoading] = useState(false);
  const [fetchingHistory, setFetchingHistory] = useState(true);
  const [history, setHistory] = useState<FeedbackItem[]>([]);
  const [alert, setAlert] = useState<{ text: string; type: 'success' | 'error' | null }>({
    text: '',
    type: null,
  });

  const loadHistory = async () => {
    try {
      setFetchingHistory(true);
      const res = await fetch(`/api/events/${event.id}/feedback`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.feedbacks)) {
          setHistory(data.feedbacks);
        }
      }
    } catch (err) {
      console.error('Failed to load past feedback:', err);
    } finally {
      setFetchingHistory(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [event.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlert({ text: '', type: null });

    if (!message.trim()) {
      setAlert({ text: 'Please write your suggestion or complaint message.', type: 'error' });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/events/${event.id}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          rating,
          subject: subject.trim(),
          message: message.trim(),
          isAnonymous,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setAlert({
          text: data.message || 'Feedback submitted successfully! Thank you.',
          type: 'success',
        });
        setSubject('');
        setMessage('');
        loadHistory();
      } else {
        setAlert({
          text: data.error || 'Failed to submit feedback. Please try again.',
          type: 'error',
        });
      }
    } catch {
      setAlert({
        text: 'Network error. Please check your connection and try again.',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-[#faf6ed] border border-[#e8dbc5] w-full max-w-xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92dvh]">
        {/* Header */}
        <div className="bg-[#500b11] text-white px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-400/20 border border-amber-300/30 flex items-center justify-center text-amber-300 shrink-0">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="font-bold text-sm sm:text-base tracking-wide">Event Feedback</h3>
              <p className="text-xs text-amber-200/90 truncate">
                {event.title} &bull; {event.venue}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-white/10 text-white/80 hover:text-white transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 sm:space-y-6">
          {/* Status Alert */}
          {alert.text && (
            <div
              className={`p-3.5 rounded-xl text-xs font-semibold flex items-center gap-2.5 ${
                alert.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-red-50 text-red-800 border border-red-200'
              }`}
            >
              {alert.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              )}
              <span>{alert.text}</span>
            </div>
          )}

          {/* Type Selector: Suggestion vs Complaint */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Feedback Category
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setType('SUGGESTION')}
                className={`p-3.5 rounded-2xl border text-left transition-all flex items-center gap-3 ${
                  type === 'SUGGESTION'
                    ? 'bg-amber-500 text-white border-amber-600 shadow-md ring-2 ring-amber-400/30'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-amber-50/50'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    type === 'SUGGESTION' ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  <Lightbulb className="w-5 h-5" />
                </div>
                <div>
                  <span className="block font-bold text-sm">Suggestion</span>
                  <span
                    className={`block text-[11px] ${
                      type === 'SUGGESTION' ? 'text-amber-100' : 'text-slate-500'
                    }`}
                  >
                    Idea, improvement, or request
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setType('COMPLAINT')}
                className={`p-3.5 rounded-2xl border text-left transition-all flex items-center gap-3 ${
                  type === 'COMPLAINT'
                    ? 'bg-[#500b11] text-white border-[#500b11] shadow-md ring-2 ring-red-400/30'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-rose-50/50'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    type === 'COMPLAINT' ? 'bg-white/20 text-white' : 'bg-red-100 text-red-700'
                  }`}
                >
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <span className="block font-bold text-sm">Complaint</span>
                  <span
                    className={`block text-[11px] ${
                      type === 'COMPLAINT' ? 'text-red-200' : 'text-slate-500'
                    }`}
                  >
                    Issue, problem, or report
                  </span>
                </div>
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Rating */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Activity Experience Rating
              </label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setRating(star)}
                    className="p-1 focus:outline-none transition-transform hover:scale-110"
                  >
                    <Star
                      className={`w-6 h-6 ${
                        (hoverRating || rating) >= star
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
                <span className="text-xs font-bold text-slate-600 ml-2">
                  {rating === 5 && 'Excellent'}
                  {rating === 4 && 'Good'}
                  {rating === 3 && 'Fair'}
                  {rating === 2 && 'Needs Improvement'}
                  {rating === 1 && 'Poor'}
                </span>
              </div>
            </div>

            {/* Subject */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Subject / Title (Optional)
              </label>
              <input
                type="text"
                placeholder={
                  type === 'SUGGESTION'
                    ? 'e.g., Suggestion for audio setup or water stations'
                    : 'e.g., Issue with crowd control or seat allocation'
                }
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-4 py-2.5 bg-white border border-[#e8dbc5] rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#500b11]"
              />
            </div>

            {/* Message */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Detailed Message *
                </label>
                <span className="text-[11px] text-slate-400">{message.length}/500</span>
              </div>
              <textarea
                rows={4}
                maxLength={500}
                placeholder={
                  type === 'SUGGESTION'
                    ? 'Describe your idea or constructive suggestion for this event...'
                    : 'Describe the concern or grievance you encountered during this event...'
                }
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-4 py-3 bg-white border border-[#e8dbc5] rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#500b11] resize-none"
              />
            </div>

            {/* Anonymous Toggle */}
            <div className="flex items-center justify-between p-3.5 bg-white border border-[#e8dbc5] rounded-2xl">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
                  <ShieldCheck className="w-4 h-4 text-emerald-700" />
                </div>
                <div>
                  <span className="block font-bold text-xs text-slate-800">Submit Anonymously</span>
                  <span className="block text-[11px] text-slate-500">
                    Your name & student number will be protected
                  </span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                className="w-5 h-5 text-[#500b11] rounded border-slate-300 focus:ring-[#500b11] cursor-pointer"
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading || !message.trim()}
              className="w-full py-3 px-4 rounded-xl font-bold text-xs uppercase tracking-wider text-white bg-[#500b11] hover:bg-[#680f17] transition-all flex items-center justify-center gap-2 shadow-md disabled:opacity-50"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-amber-300" />
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 text-amber-300" />
                  <span>Submit {type === 'SUGGESTION' ? 'Suggestion' : 'Complaint'}</span>
                </>
              )}
            </button>
          </form>

          {/* Past Submissions for this event */}
          <div className="pt-4 border-t border-[#e8dbc5]">
            <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700 mb-3 flex items-center justify-between">
              <span>My Past Submissions for this Event</span>
              {fetchingHistory && <RefreshCw className="w-3.5 h-3.5 animate-spin text-slate-400" />}
            </h4>

            {history.length === 0 ? (
              <p className="text-xs text-slate-400 italic">You haven't submitted any feedback for this event yet.</p>
            ) : (
              <div className="space-y-2.5">
                {history.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 bg-white border border-[#e8dbc5] rounded-xl space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                            item.type === 'SUGGESTION'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {item.type}
                        </span>
                        {item.isAnonymous && (
                          <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-semibold">
                            Anonymous
                          </span>
                        )}
                        {item.rating && (
                          <span className="text-[10px] text-amber-600 font-bold flex items-center gap-0.5">
                            ★ {item.rating}/5
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          item.status === 'RESOLVED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : item.status === 'REVIEWED'
                            ? 'bg-sky-100 text-sky-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>

                    {item.subject && (
                      <p className="font-bold text-xs text-slate-900">{item.subject}</p>
                    )}
                    <p className="text-xs text-slate-600 leading-relaxed">{item.message}</p>

                    {item.adminNote && (
                      <div className="mt-2 p-2 rounded-lg bg-amber-50/70 border border-amber-200/60 text-[11px] text-slate-700">
                        <span className="font-bold text-[#500b11] block mb-0.5">Officer Response:</span>
                        {item.adminNote}
                      </div>
                    )}

                    <span className="block text-[10px] text-slate-400">
                      Submitted on {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
