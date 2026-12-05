import { CheckCircle2, RefreshCw, Search, MapPin, Calendar, Clock, XCircle, QrCode, MessageSquare } from 'lucide-react';
import { EventPresenceItem } from './types';

interface StudentAttendanceListProps {
  eventsList: EventPresenceItem[];
  filteredEvents: EventPresenceItem[];
  presenceFilter: 'ALL' | 'PRESENT' | 'PENDING';
  searchQuery: string;
  refreshing: boolean;
  onRefresh: () => void;
  onFilterChange: (filter: 'ALL' | 'PRESENT' | 'PENDING') => void;
  onSearchChange: (query: string) => void;
  onOpenScanner: () => void;
  onLeaveFeedback?: (event: EventPresenceItem) => void;
}

export function StudentAttendanceList({
  eventsList,
  filteredEvents,
  presenceFilter,
  searchQuery,
  refreshing,
  onRefresh,
  onFilterChange,
  onSearchChange,
  onOpenScanner,
  onLeaveFeedback,
}: StudentAttendanceListProps) {
  const presentCount = eventsList.filter((e) => e.isPresent).length;
  const pendingCount = eventsList.filter((e) => !e.isPresent).length;

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-4 sm:p-8 space-y-5 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200 mb-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Live Presence Verification
          </div>
          <h2 className="text-xl font-black text-slate-900">My Attendance Record</h2>
          <p className="text-xs text-slate-500">Your time-in and time-out are shown for each event you attended.</p>
        </div>
        <button
          onClick={onRefresh}
          disabled={refreshing}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-all disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-indigo-600' : ''}`} />
          <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
        </button>
      </div>

      {/* Filter Pills & Search */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="grid grid-cols-3 md:flex items-center gap-1 p-1 bg-slate-100 rounded-xl text-[11px] sm:text-xs font-semibold">
          <button
            onClick={() => onFilterChange('ALL')}
            className={`px-2 sm:px-3 py-1.5 rounded-lg transition-all text-center ${
              presenceFilter === 'ALL' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
            }`}
          >
            All ({eventsList.length})
          </button>
          <button
            onClick={() => onFilterChange('PRESENT')}
            className={`px-2 sm:px-3 py-1.5 rounded-lg transition-all text-center ${
              presenceFilter === 'PRESENT' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-500'
            }`}
          >
            Present ({presentCount})
          </button>
          <button
            onClick={() => onFilterChange('PENDING')}
            className={`px-2 sm:px-3 py-1.5 rounded-lg transition-all text-center ${
              presenceFilter === 'PENDING' ? 'bg-amber-500 text-white shadow-sm' : 'text-slate-500'
            }`}
          >
            Absent ({pendingCount})
          </button>
        </div>
        <div className="relative flex-1 w-full md:max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search event title or venue..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-9 pr-3 py-2 sm:py-1.5 text-sm sm:text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Events List */}
      <div className="space-y-3">
        {filteredEvents.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-400">
            No events found matching your filter.
          </div>
        ) : (
          filteredEvents.map((ev) => (
            <div
              key={ev.id}
              className={`p-4 rounded-2xl border transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${
                ev.isPresent ? 'bg-emerald-50/40 border-emerald-200' : 'bg-slate-50/70 border-slate-200'
              }`}
            >
              <div className="space-y-1 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold text-sm text-slate-900">{ev.title}</h3>
                  {ev.isMandatory ? (
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-rose-100 text-rose-700 px-2 py-0.5 rounded">
                      Mandatory
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-slate-200 text-slate-600 px-2 py-0.5 rounded">
                      Optional
                    </span>
                  )}
                  {ev.isDone && (
                    <span className="text-[10px] font-bold uppercase bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded">
                      DONE
                    </span>
                  )}
                  {ev.sessionMode === 'MORNING' && (
                    <span className="text-[10px] font-bold uppercase bg-amber-100 text-amber-800 px-2 py-0.5 rounded">
                      ☀️ Morning Only
                    </span>
                  )}
                  {ev.sessionMode === 'AFTERNOON' && (
                    <span className="text-[10px] font-bold uppercase bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded">
                      🌤️ Afternoon Only
                    </span>
                  )}
                  {ev.sessionMode === 'BOTH' && (
                    <span className="text-[10px] font-bold uppercase bg-sky-100 text-sky-800 px-2 py-0.5 rounded">
                      ☀️🌤️ Morning &amp; Afternoon (Both)
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {ev.venue}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    {new Date(ev.eventDate).toLocaleDateString()}
                  </span>
                </div>
                {/* Time-In / Time-Out record (Morning & Afternoon) */}
                {ev.isPresent && (
                  <div className="flex flex-wrap items-center gap-2 text-xs mt-2">
                    {ev.timeIn && (
                      <span className="inline-flex items-center gap-1 text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md font-semibold">
                        <Clock className="w-3 h-3 text-emerald-600" />
                        AM In:{' '}
                        {new Date(ev.timeIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    )}
                    {ev.timeOut && (
                      <span className="inline-flex items-center gap-1 text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md font-semibold">
                        <Clock className="w-3 h-3 text-amber-600" />
                        AM Out:{' '}
                        {new Date(ev.timeOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    )}
                    {ev.afternoonTimeIn && (
                      <span className="inline-flex items-center gap-1 text-indigo-800 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-md font-semibold">
                        <Clock className="w-3 h-3 text-indigo-600" />
                        PM In:{' '}
                        {new Date(ev.afternoonTimeIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    )}
                    {ev.afternoonTimeOut && (
                      <span className="inline-flex items-center gap-1 text-purple-800 bg-purple-50 border border-purple-200 px-2 py-0.5 rounded-md font-semibold">
                        <Clock className="w-3 h-3 text-purple-600" />
                        PM Out:{' '}
                        {new Date(ev.afternoonTimeOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    )}
                    {ev.verifiedBy && <span className="text-slate-400 text-[11px] ml-1">({ev.verifiedBy})</span>}
                  </div>
                )}
              </div>

              {/* Status Indicator & Feedback Action */}
              <div className="self-stretch md:self-auto flex flex-row flex-wrap md:flex-col items-center md:items-end justify-between md:justify-center gap-2 pt-2.5 md:pt-0 border-t md:border-t-0 border-slate-200 w-full md:w-auto">
                {ev.isPresent ? (
                  <div className="text-right space-y-1">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      MARKED PRESENT
                    </span>
                    {!ev.isDone && ev.scanWindowStatus !== 'CLOSED' && ev.scanWindowStatus !== 'NOT_OPEN' && (
                      <button
                        onClick={onOpenScanner}
                        className="text-[10px] text-indigo-600 font-bold hover:underline flex items-center gap-1 ml-auto"
                      >
                        <QrCode className="w-3 h-3" />
                        <span>
                          {ev.scanWindowStatus === 'TIMEIN_OPEN'
                            ? 'Scan Morning Time-In'
                            : ev.scanWindowStatus === 'TIMEOUT_OPEN'
                            ? 'Scan Morning Time-Out'
                            : ev.scanWindowStatus === 'PM_TIMEIN_OPEN'
                            ? 'Scan Afternoon Time-In'
                            : 'Scan Afternoon Time-Out'}
                        </span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="text-right space-y-1">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                      <XCircle className="w-4 h-4 text-amber-600" />
                      NOT CHECKED IN
                    </span>
                    {!ev.isDone && ev.scanWindowStatus !== 'CLOSED' && ev.scanWindowStatus !== 'NOT_OPEN' && (
                      <button
                        onClick={onOpenScanner}
                        className="text-[10px] text-indigo-600 font-bold hover:underline flex items-center gap-1 ml-auto"
                      >
                        <QrCode className="w-3 h-3" />
                        <span>
                          {ev.scanWindowStatus === 'TIMEIN_OPEN'
                            ? 'Scan Morning Time-In'
                            : ev.scanWindowStatus === 'TIMEOUT_OPEN'
                            ? 'Scan Morning Time-Out'
                            : ev.scanWindowStatus === 'PM_TIMEIN_OPEN'
                            ? 'Scan Afternoon Time-In'
                            : 'Scan Afternoon Time-Out'}
                        </span>
                      </button>
                    )}
                  </div>
                )}

                {/* Suggestion & Complaint Button */}
                {onLeaveFeedback && (
                  <button
                    onClick={() => onLeaveFeedback(ev)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold bg-white border border-[#e8dbc5] text-[#500b11] hover:bg-amber-50 hover:border-amber-300 transition-all shadow-sm"
                    title="Leave a suggestion or complaint for this activity"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-amber-600" />
                    <span>Feedback / Report</span>
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
