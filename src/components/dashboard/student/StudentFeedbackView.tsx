'use client';

import { useState, useEffect } from 'react';
import { MessageSquare, Lightbulb, AlertTriangle, Star, CheckCircle2, RefreshCw, Send } from 'lucide-react';

interface FeedbackItem {
  id: string;
  eventId: string;
  type: 'SUGGESTION' | 'COMPLAINT';
  subject: string | null;
  message: string;
  rating: number | null;
  isAnonymous: boolean;
  status: 'PENDING' | 'REVIEWED' | 'RESOLVED';
  adminNote: string | null;
  createdAt: string;
}

interface StudentFeedbackViewProps {
  events: Array<{ id: string; title: string; venue: string }>;
  onOpenFeedbackModal: (event: any) => void;
}

export function StudentFeedbackView({ events }: StudentFeedbackViewProps) {
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Comment / Suggestion / Report form state
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [type, setType] = useState<'SUGGESTION' | 'COMPLAINT'>('SUGGESTION');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitNotice, setSubmitNotice] = useState<{ text: string; ok: boolean } | null>(null);

  useEffect(() => {
    if (events.length > 0 && !selectedEventId) {
      setSelectedEventId(events[0].id);
    }
  }, [events, selectedEventId]);

  const fetchAllStudentFeedbacks = async () => {
    setLoading(true);
    try {
      // Gather feedbacks across student events
      const feedbackPromises = events.map((ev) =>
        fetch(`/api/events/${ev.id}/feedback`)
          .then((r) => (r.ok ? r.json() : { feedbacks: [] }))
          .then((data) =>
            (data.feedbacks || []).map((fb: any) => ({
              ...fb,
              eventTitle: ev.title,
              eventVenue: ev.venue,
            }))
          )
          .catch(() => [])
      );

      const results = await Promise.all(feedbackPromises);
      const flattened = results.flat().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setFeedbacks(flattened);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (events.length > 0) {
      fetchAllStudentFeedbacks();
    } else {
      setLoading(false);
    }
  }, [events]);

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEventId) {
      setSubmitNotice({ text: 'Please select an event first.', ok: false });
      return;
    }
    if (!message.trim()) {
      setSubmitNotice({ text: 'Please enter your recommendation or report.', ok: false });
      return;
    }

    setSubmitting(true);
    setSubmitNotice(null);
    try {
      const res = await fetch(`/api/events/${selectedEventId}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          subject: subject.trim() || null,
          message: message.trim(),
          rating,
          isAnonymous,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setSubject('');
        setMessage('');
        setRating(5);
        setIsAnonymous(false);
        setSubmitNotice({ text: data.message || 'Submitted successfully!', ok: true });
        await fetchAllStudentFeedbacks();
      } else {
        setSubmitNotice({ text: data.error || 'Failed to submit.', ok: false });
      }
    } catch {
      setSubmitNotice({ text: 'Network error. Please try again.', ok: false });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#faf6ed] rounded-3xl border border-[#e8dbc5] p-6 sm:p-8 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#ebdcc8]">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 text-[#500b11] text-xs font-bold border border-amber-300/40 mb-1">
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Student Voice Desk</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900">
            My Suggestions & Complaints
          </h2>
          <p className="text-xs text-slate-600">
            Share recommendations, comments, or reports for campus activities and track responses.
          </p>
        </div>

        <button
          onClick={fetchAllStudentFeedbacks}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-[#ebdcc8] text-xs font-bold text-slate-700 hover:bg-slate-50 transition-all self-start sm:self-auto disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#500b11]' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Submit Comment / Recommendation / Report Form */}
      <form
        onSubmit={handleSubmitComment}
        className="bg-white rounded-2xl border border-[#ebdcc8] p-5 space-y-4 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-black text-slate-900">Write a Comment, Recommendation, or Report</h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setType('SUGGESTION')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                type === 'SUGGESTION'
                  ? 'bg-amber-100 text-amber-900 border-amber-300'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Recommendation / Suggestion</span>
            </button>
            <button
              type="button"
              onClick={() => setType('COMPLAINT')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                type === 'COMPLAINT'
                  ? 'bg-rose-100 text-rose-900 border-rose-300'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Report / Complaint</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Event / Activity</label>
            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              disabled={events.length === 0}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#500b11]"
            >
              {events.length === 0 ? (
                <option value="">No events available</option>
              ) : (
                events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title} ({ev.venue})
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Subject / Topic (optional)</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g., Sound system, Water station, Schedule..."
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#500b11]"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-600 mb-1">Your Comment / Message *</label>
          <textarea
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={
              type === 'SUGGESTION'
                ? 'Write your recommendation or suggestion to improve campus activities...'
                : 'Describe your report or concern so officers can review and resolve it...'
            }
            className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#500b11]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-1">
              <span className="text-[11px] font-bold text-slate-600 mr-1">Rating:</span>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="p-0.5 text-amber-500 hover:scale-110 transition-transform"
                  title={`${star} star(s)`}
                >
                  <Star className={`w-4 h-4 ${star <= rating ? 'fill-amber-400 text-amber-500' : 'text-slate-300'}`} />
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                className="rounded border-slate-300 text-[#500b11] focus:ring-[#500b11]"
              />
              <span>Submit anonymously</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting || events.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#500b11] hover:bg-[#680f17] text-white text-xs font-bold shadow-sm disabled:opacity-50 transition-all"
          >
            <Send className="w-3.5 h-3.5 text-amber-300" />
            <span>{submitting ? 'Submitting...' : type === 'SUGGESTION' ? 'Submit Suggestion' : 'Submit Report'}</span>
          </button>
        </div>

        {submitNotice && (
          <div
            className={`p-3 rounded-xl text-xs font-semibold ${
              submitNotice.ok
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-rose-50 text-rose-800 border border-rose-200'
            }`}
          >
            {submitNotice.text}
          </div>
        )}
      </form>

      {loading ? (
        <div className="flex items-center justify-center p-12">
          <RefreshCw className="w-8 h-8 animate-spin text-[#500b11]" />
        </div>
      ) : feedbacks.length === 0 ? (
        <div className="p-12 text-center text-slate-500 space-y-3">
          <MessageSquare className="w-12 h-12 text-slate-300 mx-auto stroke-1" />
          <h3 className="font-bold text-base text-slate-800">No Submissions Yet</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            You haven't submitted any suggestions or complaints yet. You can submit feedback on any event in the <strong>"My Attendance Logs"</strong> section.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {feedbacks.map((item: any) => (
            <div
              key={item.id}
              className={`p-5 rounded-2xl border bg-white shadow-xs space-y-3 ${
                item.type === 'COMPLAINT' ? 'border-red-200' : 'border-[#ebdcc8]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-extrabold uppercase ${
                      item.type === 'SUGGESTION'
                        ? 'bg-amber-100 text-amber-900 border border-amber-200'
                        : 'bg-rose-100 text-rose-900 border border-rose-200'
                    }`}
                  >
                    {item.type === 'SUGGESTION' ? (
                      <Lightbulb className="w-3.5 h-3.5 text-amber-700" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-700" />
                    )}
                    <span>{item.type}</span>
                  </span>

                  <span className="text-xs font-bold text-slate-700 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                    {item.eventTitle || 'Campus Activity'}
                  </span>

                  {item.rating && (
                    <span className="text-xs text-amber-600 font-bold flex items-center gap-0.5">
                      ★ {item.rating}/5
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`text-[11px] font-black uppercase px-2.5 py-0.5 rounded-full ${
                      item.status === 'RESOLVED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : item.status === 'REVIEWED'
                        ? 'bg-sky-100 text-sky-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {item.status}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {new Date(item.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {item.subject && (
                <h4 className="font-bold text-sm text-slate-900">{item.subject}</h4>
              )}
              <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line bg-slate-50/60 p-3.5 rounded-xl border border-slate-100">
                {item.message}
              </p>

              {item.adminNote && (
                <div className="p-3.5 rounded-xl bg-amber-50/90 border border-amber-200 text-xs space-y-1">
                  <span className="font-black text-[#500b11] uppercase tracking-wider text-[11px] flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Officer Response:</span>
                  </span>
                  <p className="text-slate-800">{item.adminNote}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
