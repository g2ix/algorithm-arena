// Who a Google account becomes on first sign-in. Pure functions, so they are easy to test.

export type Role = 'admin' | 'faculty' | 'student';
export type UserStatus = 'active' | 'pending' | 'disabled';

export const SCHOOL_DOMAIN = 'usc.edu.ph';
const DEFAULT_ADMINS = ['gran.sabandal@usc.edu.ph'];

/** Admin emails: ADMIN_EMAILS (comma separated) if set, else the built-in owner. */
export function adminEmails(env: string | undefined = process.env.ADMIN_EMAILS): string[] {
  const list = (env ?? '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
  return list.length ? list : DEFAULT_ADMINS;
}

/**
 * The role an email gets automatically, or null when you must approve it:
 * - an admin email: admin
 * - name@usc.edu.ph (has letters): faculty
 * - 14400055@usc.edu.ph (digits only): student
 * - any other domain: null (waits for approval)
 */
export function autoRole(email: string, admins: string[] = adminEmails()): Role | null {
  const e = email.trim().toLowerCase();
  if (admins.includes(e)) return 'admin';
  const at = e.lastIndexOf('@');
  if (at < 1) return null;
  const local = e.slice(0, at);
  const domain = e.slice(at + 1);
  if (domain !== SCHOOL_DOMAIN) return null;
  if (/^\d+$/.test(local)) return 'student';
  if (/[a-z]/.test(local)) return 'faculty';
  return null;
}

/** Only same-site paths, so the sign-in redirect can't be used to send people elsewhere. */
export function safeNext(next: string | null | undefined, fallback = '/admin'): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\') || /[\r\n]/.test(next)) return fallback;
  return next;
}

export interface IdClaims {
  iss?: string; aud?: string | string[]; exp?: number; nonce?: string;
  sub?: string; email?: string; email_verified?: boolean | string; name?: string; given_name?: string; picture?: string;
}

/** Checks on the ID token Google returned from its token endpoint (fetched directly over HTTPS). */
export function checkClaims(c: IdClaims, clientId: string, nonce: string, nowSec = Math.floor(Date.now() / 1000)): string | null {
  if (c.iss !== 'https://accounts.google.com' && c.iss !== 'accounts.google.com') return 'wrong issuer';
  const aud = Array.isArray(c.aud) ? c.aud : [c.aud];
  if (!aud.includes(clientId)) return 'wrong audience';
  if (!c.exp || c.exp < nowSec - 60) return 'expired';
  if (!c.nonce || c.nonce !== nonce) return 'nonce mismatch';
  if (!c.sub || !c.email) return 'no email';
  if (c.email_verified !== true && c.email_verified !== 'true') return 'email not verified';
  return null;
}
