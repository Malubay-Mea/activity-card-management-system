import { resolveCanonicalProgramCode } from './departments-constants';

/**
 * Push Notification Service using ntfy (ntfy.sh)
 * Supports Android (via Play Store app), iOS (via App Store app), and Web Browsers.
 */

export interface NtfyNotificationOptions {
  title: string;
  message: string;
  topic?: string;
  priority?: 'min' | 'low' | 'default' | 'high' | 'urgent';
  tags?: string[];
  clickUrl?: string;
}

export const DEFAULT_NTFY_TOPIC = process.env.NTFY_TOPIC || 'tcc-actipass-announcements';

/**
 * Simple deterministic 32-bit FNV-1a hash (browser + Node safe, no crypto import).
 */
function shortHash(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}

/**
 * Returns the ntfy topic for a specific department, or the global topic if none.
 * Enforces ntfy.sh's 64-character topic length limit to prevent 40401 errors.
 */
export function getDepartmentNtfyTopic(department?: string | null): string {
  if (!department || !department.trim()) {
    return DEFAULT_NTFY_TOPIC;
  }

  const canonicalCode = resolveCanonicalProgramCode(department);
  const rawBasis = canonicalCode || department;

  const slug = rawBasis
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  if (!slug) {
    return DEFAULT_NTFY_TOPIC;
  }

  const prefix = 'tcc-actipass-dept-';
  const maxSlugLength = 64 - prefix.length; // 46 chars max on ntfy.sh

  if (slug.length <= maxSlugLength) {
    return `${prefix}${slug}`;
  }

  const hash = shortHash(slug);
  const headMax = maxSlugLength - hash.length - 1;
  const head = slug.slice(0, headMax).replace(/-+$/g, '');
  return `${prefix}${head}-${hash}`;
}

/**
 * Send an instant push notification to all subscribed mobile devices (Android & iOS).
 * Uses JSON body to safely support full Unicode and emojis without ByteString header limits.
 */
export async function sendPushNotification({
  title,
  message,
  topic = DEFAULT_NTFY_TOPIC,
  priority = 'high',
  tags = ['school', 'bell'],
  clickUrl,
}: NtfyNotificationOptions): Promise<{ success: boolean; error?: string }> {
  try {
    const priorityMap: Record<string, number> = {
      min: 1,
      low: 2,
      default: 3,
      high: 4,
      urgent: 5,
    };

    const payload: Record<string, any> = {
      topic,
      title,
      message,
      priority: priorityMap[priority] || 4,
      tags,
    };

    if (clickUrl) {
      payload.click = clickUrl;
    }

    const response = await fetch(`https://ntfy.sh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      console.warn(`[ntfy] Notification failed (${response.status}): ${response.statusText}`);
      return { success: false, error: response.statusText };
    }

    return { success: true };
  } catch (error: any) {
    console.error('[ntfy] Error dispatching push notification:', error);
    return { success: false, error: error?.message || 'Network error' };
  }
}
