import { randomToken, setOAuthCookie } from '@/lib/auth';
import { authUrl, googleConfigured, withError, redirectTo } from '@/lib/google';
import { safeNext } from '@/lib/roles';

export const dynamic = 'force-dynamic';

/** Start Google sign-in: /api/auth/google?next=/admin */
export async function GET(req: Request) {
  const next = safeNext(new URL(req.url).searchParams.get('next'));
  if (!googleConfigured()) {
    return redirectTo(new URL(withError(next, 'Google sign-in is not set up on the server yet.'), req.url));
  }
  const p = { state: randomToken(), nonce: randomToken(), verifier: randomToken(48) };
  await setOAuthCookie({ ...p, next });
  return redirectTo(authUrl(req, p));
}
