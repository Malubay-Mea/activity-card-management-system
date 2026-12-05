import crypto from 'crypto';
import { prisma } from './prisma';

export const DEFAULT_OFFICER_PASSCODE = process.env.OFFICER_PASSCODE || 'ADMIN2026';

/**
 * Encodes a user session payload into a URL-safe Base64 token for cookies (RFC 6265 compliant).
 */
export function encodeSession(payload: { userId: string; role: string }): string {
  return Buffer.from(JSON.stringify(payload)).toString('base64url');
}

/**
 * Decodes a URL-safe Base64 session token from cookies.
 */
export function decodeSession(token: string): { userId: string; role: string } | null {
  try {
    const raw = Buffer.from(token, 'base64url').toString('utf-8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Retrieves the current dynamic Council Authorization Passcode from the database.
 */
export async function getOfficerPasscode(): Promise<string> {
  try {
    const setting = await prisma.systemSetting.findUnique({
      where: { key: 'OFFICER_REGISTRATION_PASSCODE' },
    });
    return setting?.value || DEFAULT_OFFICER_PASSCODE;
  } catch (err) {
    return DEFAULT_OFFICER_PASSCODE;
  }
}

/**
 * Updates the Council Authorization Passcode in the database.
 */
export async function setOfficerPasscode(newPasscode: string): Promise<string> {
  const updated = await prisma.systemSetting.upsert({
    where: { key: 'OFFICER_REGISTRATION_PASSCODE' },
    update: { value: newPasscode },
    create: {
      key: 'OFFICER_REGISTRATION_PASSCODE',
      value: newPasscode,
    },
  });
  return updated.value;
}

/**
 * Hashes a password using PBKDF2 with a random salt.
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
  return `${salt}:${hash}`;
}

/**
 * Verifies a password against a stored salt:hash string.
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash) return false;
  if (!storedHash.includes(':')) {
    // If not formatted with salt:hash, compare directly (legacy/plaintext accounts)
    return password === storedHash;
  }
  const [salt, originalHash] = storedHash.split(':');
  const hashToTest = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
  return hashToTest === originalHash;
}

/**
 * Generates a clean, unique QR token for students.
 */
export function generateStudentQRToken(studentNumber: string): string {
  const cleanId = studentNumber.replace(/[^a-zA-Z0-9]/g, '');
  const randomSuffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ACT-STU-${cleanId}-${randomSuffix}`;
}

/**
 * Generates a unique QR token for an event (students scan this to attend).
 */
export function generateEventQRToken(title: string): string {
  const clean = title.replace(/[^a-zA-Z0-9]/g, '').substring(0, 10).toUpperCase();
  const random = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `ACT-EVT-${clean}-${random}`;
}
