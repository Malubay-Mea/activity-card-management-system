import { StudentProfileData } from '@/components/StudentQRCard';

export interface AttendanceRecord {
  id: string;
  eventId: string;
  eventTitle: string;
  venue: string;
  isMandatory: boolean;
  sessionMode?: 'MORNING' | 'AFTERNOON' | 'BOTH';
  timeIn: string | null;
  timeOut: string | null;
  afternoonTimeIn: string | null;
  afternoonTimeOut: string | null;
  checkedInAt: string;
  remarks: string;
}

export interface EventPresenceItem {
  id: string;
  title: string;
  venue: string;
  department?: string | null;
  eventDate: string;
  startTime: string;
  endTime: string;
  academicTerm: string;
  isMandatory: boolean;
  status: string;
  sessionMode?: 'MORNING' | 'AFTERNOON' | 'BOTH';
  qrToken: string;
  scanOpenAt: string | null;
  scanCloseAt: string | null;
  timeOutOpenAt: string | null;
  timeOutCloseAt: string | null;
  afternoonInOpenAt: string | null;
  afternoonInCloseAt: string | null;
  afternoonOutOpenAt: string | null;
  afternoonOutCloseAt: string | null;
  scanWindowStatus: 'NOT_OPEN' | 'TIMEIN_OPEN' | 'TIMEOUT_OPEN' | 'PM_TIMEIN_OPEN' | 'PM_TIMEOUT_OPEN' | 'CLOSED';
  isPresent: boolean;
  timeIn: string | null;
  timeOut: string | null;
  afternoonTimeIn: string | null;
  afternoonTimeOut: string | null;
  checkedInAt: string | null;
  verifiedBy: string | null;
  remarks: string | null;
  isDone: boolean;
}

export interface ClearanceSheetEvent {
  id: string;
  title: string;
  venue: string;
  department?: string | null;
  eventDate: string;
  startTime: string;
  endTime: string;
  isMandatory: boolean;
  isPresent: boolean;
  sessionMode?: 'MORNING' | 'AFTERNOON' | 'BOTH';
  timeIn: string | null;
  timeOut: string | null;
  afternoonTimeIn: string | null;
  afternoonTimeOut: string | null;
}

export interface ClearanceSheet {
  studentName: string;
  studentNumber: string;
  course: string;
  yearLevel: number;
  section: string;
  isCleared: boolean;
  printedAt: string;
  doneEvents: ClearanceSheetEvent[];
}

export interface StudentData extends StudentProfileData {
  email: string;
  stats: StudentProfileData['stats'] & { missedCount: number };
  attendances: AttendanceRecord[];
  eventsPresenceList: EventPresenceItem[];
  clearanceSheet: ClearanceSheet;
}
