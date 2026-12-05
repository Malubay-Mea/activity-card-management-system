import { Printer, ChevronDown, ChevronUp } from 'lucide-react';
import { ClearanceSheet, EventPresenceItem } from './types';
import { PrintableClearanceSheet } from './PrintableClearanceSheet';

interface StudentClearanceSectionProps {
  doneEvents: EventPresenceItem[];
  clearanceSheet: ClearanceSheet;
  isOpen: boolean;
  onToggle: () => void;
  onRefresh?: () => void;
  refreshing?: boolean;
}

export function StudentClearanceSection({
  doneEvents,
  clearanceSheet,
  isOpen,
  onToggle,
  onRefresh,
  refreshing = false,
}: StudentClearanceSectionProps) {
  const attendedCount = doneEvents.filter((e) => e.isPresent).length;

  return (
    <div className="space-y-4">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between px-6 py-4 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white rounded-2xl shadow-md shadow-indigo-200 transition-all"
      >
        <div className="flex items-center gap-3">
          <Printer className="w-5 h-5" />
          <div className="text-left">
            <span className="font-bold text-sm block">Print Activity Card</span>
            <span className="text-xs text-indigo-200">
              {doneEvents.length} event(s) — {attendedCount} attended
            </span>
          </div>
        </div>
        {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
      </button>

      {isOpen && clearanceSheet && (
        <PrintableClearanceSheet
          sheet={clearanceSheet}
          onRefresh={onRefresh}
          refreshing={refreshing}
        />
      )}
    </div>
  );
}
