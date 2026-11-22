import { HttpError, handle, setUserCookie } from '@/lib/auth';
import { upsertGoogleUser } from '@/lib/access';
import { devLoginAllowed } from '@/lib/google';

export const dynamic = 'force-dynamic';

/**
 * LOCAL TESTING ONLY: sign in as any email without Google.
 * Works only in `next dev` with DEV_LOGIN=1, and only from localhost. Never active on Vercel.
 */
export async function POST(req: Request) {
  return handle(async () => {
    const host = new URL(req.url).hostname;
    if (!devLoginAllowed() || !['localhost', '127.0.0.1'].includes(host)) throw new HttpError(404, 'Not found.');
    const body = await req.json().catch(() => ({}));
    const email = String(body.email ?? '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+$/.test(email)) throw new HttpError(400, 'Email required.');
    const u = await upsertGoogleUser({ sub: `dev:${email}`, email, name: body.name || email.split('@')[0] });
    await setUserCookie(u.id);
    return { ok: true, role: u.role, status: u.status };
  });
}
