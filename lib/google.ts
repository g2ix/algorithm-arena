// Google sign-in (OpenID Connect, authorization-code flow with PKCE). No extra library:
// the ID token comes straight from Google's token endpoint over HTTPS, so its claims are trusted
// after the checks in checkClaims (issuer, audience, expiry, nonce, verified email).
import { createHash } from 'node:crypto';
import { HttpError } from './auth';
import { checkClaims, type IdClaims } from './roles';

export const googleConfigured = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

export function appOrigin(req: Request) {
  return (process.env.APP_URL || new URL(req.url).origin).replace(/\/$/, '');
}

export const redirectUri = (req: Request) => `${appOrigin(req)}/api/auth/google/callback`;

export function authUrl(req: Request, p: { state: string; nonce: string; verifier: string }) {
  const u = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  u.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: redirectUri(req),
    response_type: 'code',
    scope: 'openid email profile',
    state: p.state,
    nonce: p.nonce,
    code_challenge: createHash('sha256').update(p.verifier).digest('base64url'),
    code_challenge_method: 'S256',
    prompt: 'select_account',
  }).toString();
  return u.toString();
}

export async function exchangeCode(req: Request, code: string, verifier: string, nonce: string): Promise<IdClaims> {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code, code_verifier: verifier, grant_type: 'authorization_code', redirect_uri: redirectUri(req),
      client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    signal: AbortSignal.timeout(10000),
  });
  const data = (await res.json().catch(() => ({}))) as { id_token?: string; error?: string };
  if (!res.ok || !data.id_token) {
    console.error('[auth] Google token exchange failed:', res.status, data.error);
    throw new HttpError(502, 'Google sign-in failed. Try again.');
  }
  const claims = JSON.parse(Buffer.from(data.id_token.split('.')[1] ?? '', 'base64url').toString()) as IdClaims;
  const why = checkClaims(claims, process.env.GOOGLE_CLIENT_ID!, nonce);
  if (why) {
    console.error('[auth] rejected Google ID token:', why);
    throw new HttpError(401, 'Google sign-in could not be verified. Try again.');
  }
  return claims;
}

export function withError(path: string, msg: string) {
  return `${path}${path.includes('?') ? '&' : '?'}signin_error=${encodeURIComponent(msg)}`;
}

/** The local-only test sign-in (see app/api/auth/dev). Never on in a production build. */
export const devLoginAllowed = () => process.env.NODE_ENV !== 'production' && process.env.DEV_LOGIN === '1';

/** A plain 302 with mutable headers, so the cookies set during this request are attached to it. */
export function redirectTo(url: string | URL) {
  return new Response(null, { status: 302, headers: { Location: String(url), 'Cache-Control': 'no-store' } });
}
