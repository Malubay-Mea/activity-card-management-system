import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getDepartmentMatchCandidates } from '@/lib/departments-constants';

export async function GET() {
  try {
    const mandatoryEvents = await prisma.event.findMany({
      where: { isMandatory: true, deletedAt: null },
      select: { id: true, department: true },
    });

    const dbPrograms = await prisma.program.findMany({
      orderBy: { code: 'asc' },
    });

    const students = await prisma.studentProfile.findMany({
      include: {
        user: true,
        attendances: {
          include: {
            event: true,
          },
        },
      },
      orderBy: [{ course: 'asc' }, { yearLevel: 'asc' }, { section: 'asc' }, { studentNumber: 'asc' }],
    });

    // Build hierarchical structure: Program -> Year Level -> Section
    const programMap: Record<
      string,
      {
        programName: string;
        totalStudents: number;
        clearedCount: number;
        years: Record<
          number,
          {
            yearLevel: number;
            totalStudents: number;
            sections: Record<
              string,
              {
                section: string;
                students: any[];
              }
            >;
          }
        >;
      }
    > = {};

    // Pre-populate with all programs registered in system (keyed by full name to match student.course)
    const aliasToCanonicalMap: Record<string, string> = {};
    dbPrograms.forEach((dp) => {
      aliasToCanonicalMap[dp.code.toUpperCase()] = dp.name;
      aliasToCanonicalMap[dp.name.toUpperCase()] = dp.name;
      for (const candidate of getDepartmentMatchCandidates(dp.name)) {
        aliasToCanonicalMap[candidate.toUpperCase()] = dp.name;
      }
      programMap[dp.name] = {
        programName: dp.name,
        totalStudents: 0,
        clearedCount: 0,
        years: {},
      };
    });

    const allStudentsList = students.map((s) => {
      const deptCandidates = new Set(getDepartmentMatchCandidates(s.course));
      const applicableMandatory = mandatoryEvents.filter(
        (ev) => !ev.department || deptCandidates.has(ev.department)
      );
      const validAttendances = s.attendances.filter(
        (att) =>
          att.event &&
          att.event.deletedAt === null &&
          (!att.event.department || deptCandidates.has(att.event.department))
      );
      const attendedEventIds = new Set(validAttendances.map((a) => a.eventId));
      const mandatoryAttended = applicableMandatory.filter((ev) => attendedEventIds.has(ev.id)).length;
      const missedMandatory = applicableMandatory.filter((ev) => !attendedEventIds.has(ev.id));
      const isCleared = mandatoryAttended >= applicableMandatory.length;

      const studentData = {
        id: s.id,
        userId: s.userId,
        studentNumber: s.studentNumber,
        fullName: s.user.name,
        email: s.user.email,
        course: s.course,
        yearLevel: s.yearLevel,
        section: s.section,
        qrToken: s.qrToken,
        stats: {
          totalEventsAttended: validAttendances.length,
          mandatoryAttended,
          totalMandatory: applicableMandatory.length,
          missedCount: missedMandatory.length,
          isCleared,
        },
        attendances: validAttendances.map((att) => ({
          id: att.id,
          eventTitle: att.event.title,
          venue: att.event.venue,
          isMandatory: att.event.isMandatory,
          checkedInAt: att.checkedInAt.toISOString(),
        })),
      };

      // Populate hierarchy
      const rawCourse = (s.course || 'Unassigned Program').trim();
      const matchedAlias =
        aliasToCanonicalMap[rawCourse.toUpperCase()] ||
        getDepartmentMatchCandidates(rawCourse)
          .map((c) => aliasToCanonicalMap[c.toUpperCase()])
          .find(Boolean);
      const prog = matchedAlias || rawCourse;
      if (!programMap[prog]) {
        programMap[prog] = {
          programName: prog,
          totalStudents: 0,
          clearedCount: 0,
          years: {},
        };
      }
      programMap[prog].totalStudents += 1;
      if (isCleared) programMap[prog].clearedCount += 1;

      const yr = s.yearLevel || 1;
      if (!programMap[prog].years[yr]) {
        programMap[prog].years[yr] = {
          yearLevel: yr,
          totalStudents: 0,
          sections: {},
        };
      }
      programMap[prog].years[yr].totalStudents += 1;

      const sec = s.section || 'A';
      if (!programMap[prog].years[yr].sections[sec]) {
        programMap[prog].years[yr].sections[sec] = {
          section: sec,
          students: [],
        };
      }
      programMap[prog].years[yr].sections[sec].students.push(studentData);

      return studentData;
    });

    const programs = Object.values(programMap).map((p) => ({
      name: p.programName,
      totalStudents: p.totalStudents,
      clearedCount: p.clearedCount,
      complianceRate: p.totalStudents > 0 ? Math.round((p.clearedCount / p.totalStudents) * 100) : 0,
      years: Object.values(p.years).map((y) => ({
        yearLevel: y.yearLevel,
        totalStudents: y.totalStudents,
        sections: Object.values(y.sections).map((s) => ({
          section: s.section,
          studentCount: s.students.length,
          students: s.students,
        })),
      })),
    }));

    return NextResponse.json({
      totalStudents: students.length,
      programs,
      allStudents: allStudentsList,
    });
  } catch (error) {
    console.error('Fetch hierarchy error:', error);
    return NextResponse.json({ error: 'Server error loading student hierarchy' }, { status: 500 });
  }
}
