import { prisma } from './prisma';
import { DEFAULT_DEPARTMENTS } from './departments-constants';

export { DEFAULT_DEPARTMENTS };

const SETTING_KEY = 'DEPARTMENTS_LIST';

/**
 * Returns the configured list of departments/courses from SystemSetting,
 * falling back to DEFAULT_DEPARTMENTS if not yet customized.
 */
export async function getDepartmentsList(): Promise<string[]> {
  try {
    const setting = await prisma.systemSetting.findUnique({
      where: { key: SETTING_KEY },
    });
    if (!setting?.value) return DEFAULT_DEPARTMENTS;

    const parsed = JSON.parse(setting.value);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
    }
    return DEFAULT_DEPARTMENTS;
  } catch {
    return DEFAULT_DEPARTMENTS;
  }
}

export async function saveDepartmentsList(departments: string[]): Promise<string[]> {
  const cleaned = Array.from(
    new Set(departments.map((d) => d.trim()).filter(Boolean))
  );
  await prisma.systemSetting.upsert({
    where: { key: SETTING_KEY },
    update: { value: JSON.stringify(cleaned) },
    create: { key: SETTING_KEY, value: JSON.stringify(cleaned) },
  });
  return cleaned;
}
