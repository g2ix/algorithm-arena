import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

const ADMIN_COOKIE = 'arena_admin';
const MEMBER_COOKIE = 'arena_member';
const USER_COOKIE = 'arena_user';
const OAUTH_COOKIE = 'arena_oauth';
const ADMIN_DAYS = 7;
const USER_DAYS = 30;

function secret(): string {
  const s = process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD;
  if (!s) throw new Error('Set SESSION_SECRET and ADMIN_PASSWORD in your environment variables.');
  return s;
}

function sign(value: string) {
  return createHmac('sha256', secret()).update(value).digest('base64url');
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function passwordMatches(input: string): boolean {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) return false;
  return safeEqual(sign(input), sign(pw));
}

export async function setAdminCookie() {
  const exp = Date.now() + ADMIN_DAYS * 86400_000;
  const value = `${exp}.${sign(String(exp))}`;
  (await cookies()).set(ADMIN_COOKIE, value, cookieOpts(ADMIN_DAYS * 86400));
}

export async function clearAdminCookie() {
  (await cookies()).delete(ADMIN_COOKIE);
}

/** Signed in with the old shared teacher password (kept as a backup while Google sign-in is new). */
export async function isPasswordAdmin(): Promise<boolean> {
  const v = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!v) return false;
  const [exp, sig] = v.split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  try {
    return safeEqual(sig, sign(exp));
  } catch {
    return false;
  }
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const cookieOpts = (maxAge: number) => ({
  httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production', path: '/', maxAge,
});

/** Remember the signed-in Google account (only its id; role and status are read fresh on every request). */
export async function setUserCookie(userId: string) {
  const exp = Date.now() + USER_DAYS * 86400_000;
  const body = `${userId}.${exp}`;
  (await cookies()).set(USER_COOKIE, `${body}.${sign(body)}`, cookieOpts(USER_DAYS * 86400));
}

export async function signedInUserId(): Promise<string | null> {
  const v = (await cookies()).get(USER_COOKIE)?.value;
  if (!v) return null;
  const [id, exp, sig] = v.split('.');
  if (!id || !exp || !sig || Number(exp) < Date.now()) return null;
  try {
    return safeEqual(sig, sign(`${id}.${exp}`)) ? id : null;
  } catch {
    return null;
  }
}

export async function signOut() {
  const c = await cookies();
  c.delete(USER_COOKIE);
  c.delete(ADMIN_COOKIE);
}

/** Short-lived state for one Google sign-in round trip (state, nonce, PKCE verifier, where to go after). */
export async function setOAuthCookie(data: { state: string; nonce: string; verifier: string; next: string }) {
  const body = Buffer.from(JSON.stringify({ ...data, exp: Date.now() + 10 * 60_000 })).toString('base64url');
  (await cookies()).set(OAUTH_COOKIE, `${body}.${sign(body)}`, cookieOpts(600));
}

export async function takeOAuthCookie(): Promise<{ state: string; nonce: string; verifier: string; next: string } | null> {
  const c = await cookies();
  const v = c.get(OAUTH_COOKIE)?.value;
  c.delete(OAUTH_COOKIE);
  if (!v) return null;
  const [body, sig] = v.split('.');
  try {
    if (!body || !sig || !safeEqual(sig, sign(body))) return null;
    const d = JSON.parse(Buffer.from(body, 'base64url').toString());
    return d.exp > Date.now() ? d : null;
  } catch {
    return null;
  }
}

export function randomToken(bytes = 32) {
  return randomBytes(bytes).toString('base64url');
}

export function newDeviceToken() {
  return randomBytes(24).toString('base64url');
}

export async function setMemberCookie(token: string) {
  (await cookies()).set(MEMBER_COOKIE, token, {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 30 * 86400,
  });
}

export async function memberToken(): Promise<string | null> {
  return (await cookies()).get(MEMBER_COOKIE)?.value ?? null;
}

export async function clearMemberCookie() {
  (await cookies()).delete(MEMBER_COOKIE);
}

/** Wrap a route handler body: turns thrown errors into JSON responses. */
export async function handle(fn: () => Promise<unknown>): Promise<Response> {
  try {
    const data = await fn();
    return Response.json(data ?? { ok: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
    console.error(e);
    const msg = e instanceof Error ? e.message : 'Something went wrong';
    return Response.json({ error: msg }, { status: 500 });
  }
}
