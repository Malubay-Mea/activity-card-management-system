export const DEFAULT_DEPARTMENTS: string[] = [
  'Bachelor of Arts in Science (BAS)',
  'Bachelor of Elementary Education (BEED)',
  'Bachelor of Science in Business Administration (BSBA)',
  'Bachelor of Science in Community Development (BSCD)',
  'Bachelor of Science in Criminology',
  'Bachelor of Secondary Education (BSED)',
  'Bachelor of Science in Hospitality Management (BSHM)',
  'Bachelor of Science in Information Technology (BSIT)',
  'Bachelor of Science in Midwifery',
];

const DEFAULT_PROGRAM_CODES: Record<string, string> = {
  'Bachelor of Arts in Science (BAS)': 'BAS',
  'Bachelor of Elementary Education (BEED)': 'BEED',
  'Bachelor of Science in Business Administration (BSBA)': 'BSBA',
  'Bachelor of Science in Community Development (BSCD)': 'BSCD',
  'Bachelor of Science in Criminology': 'BSCRIM',
  'Bachelor of Secondary Education (BSED)': 'BSED',
  'Bachelor of Science in Hospitality Management (BSHM)': 'BSHM',
  'Bachelor of Science in Information Technology (BSIT)': 'BSIT',
  'Bachelor of Science in Midwifery': 'BSM',
};

function normalizeDeptName(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/^bs\s+/i, 'bachelor of science in ')
    .replace(/^ba\s+/i, 'bachelor of arts in ')
    .replace(/^ab\s+/i, 'bachelor of arts in ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Resolves any department/course variant (e.g. "BSIT", "BS Information Technology",
 * or "Bachelor of Science in Information Technology (BSIT)") to its canonical program code
 * when it matches one of TCC's standard programs.
 */
export function resolveCanonicalProgramCode(course: string): string | null {
  const trimmed = course.trim();
  if (!trimmed) return null;

  const normalizedInput = normalizeDeptName(trimmed);
  const parenMatch = trimmed.match(/\(([^)]+)\)/);
  const inputCode = parenMatch ? parenMatch[1].trim().toLowerCase() : trimmed.toLowerCase();

  for (const dept of DEFAULT_DEPARTMENTS) {
    const deptNorm = normalizeDeptName(dept);
    const deptCode = (DEFAULT_PROGRAM_CODES[dept] || '').toLowerCase();

    if (
      dept.toLowerCase() === trimmed.toLowerCase() ||
      deptNorm === normalizedInput ||
      (deptCode && (deptCode === inputCode || deptCode === trimmed.toLowerCase()))
    ) {
      return deptCode || null;
    }
  }

  return parenMatch ? parenMatch[1].trim().toLowerCase() : null;
}

/**
 * Returns equivalent department/course strings so legacy short names
 * (e.g. "BS Information Technology") match canonical program names
 * (e.g. "Bachelor of Science in Information Technology (BSIT)").
 */
export function getDepartmentMatchCandidates(course: string): string[] {
  const trimmed = course.trim();
  if (!trimmed) return [];

  const candidates = new Set<string>([trimmed]);
  const normalizedInput = normalizeDeptName(trimmed);
  const parenMatch = trimmed.match(/\(([^)]+)\)/);
  const inputCode = parenMatch ? parenMatch[1].trim().toLowerCase() : trimmed.toLowerCase();

  if (normalizedInput) {
    candidates.add(trimmed.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim());
  }

  for (const dept of DEFAULT_DEPARTMENTS) {
    const deptNorm = normalizeDeptName(dept);
    const deptParen = dept.match(/\(([^)]+)\)/);
    const deptCode = (deptParen ? deptParen[1].trim() : DEFAULT_PROGRAM_CODES[dept] || '').toLowerCase();

    if (
      dept.toLowerCase() === trimmed.toLowerCase() ||
      deptNorm === normalizedInput ||
      (deptCode && (deptCode === inputCode || deptCode === trimmed.toLowerCase()))
    ) {
      candidates.add(dept);
      const withoutParen = dept.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
      candidates.add(withoutParen);
      if (deptParen) candidates.add(deptParen[1].trim());
      if (DEFAULT_PROGRAM_CODES[dept]) candidates.add(DEFAULT_PROGRAM_CODES[dept]);
      if (withoutParen.toLowerCase().startsWith('bachelor of science in ')) {
        candidates.add(`BS ${withoutParen.slice('bachelor of science in '.length)}`);
      }
      if (withoutParen.toLowerCase().startsWith('bachelor of arts in ')) {
        candidates.add(`BA ${withoutParen.slice('bachelor of arts in '.length)}`);
      }
    }
  }

  return Array.from(candidates).filter(Boolean);
}
