import { HttpError, setUserCookie, takeOAuthCookie } from '@/lib/auth';
import { upsertGoogleUser } from '@/lib/access';
import { exchangeCode, withError, redirectTo } from '@/lib/google';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const saved = await takeOAuthCookie();
  const next = saved?.next ?? '/admin';
  const back = (msg: string) => redirectTo(new URL(withError(next, msg), req.url));
  if (url.searchParams.get('error')) return back('Sign-in was cancelled.');
  const code = url.searchParams.get('code');
  if (!saved || !code || url.searchParams.get('state') !== saved.state) return back('Sign-in expired. Please try again.');
  try {
    const c = await exchangeCode(req, code, saved.verifier, saved.nonce);
    const u = await upsertGoogleUser({ sub: c.sub!, email: c.email!, name: c.name, picture: c.picture });
    await setUserCookie(u.id);
    return redirectTo(new URL(next, req.url));
  } catch (e) {
    if (!(e instanceof HttpError)) console.error(e);
    return back(e instanceof HttpError ? e.message : 'Sign-in failed. Please try again.');
  }
}
