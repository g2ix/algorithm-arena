'use client';

import Link from 'next/link';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from '@/lib/client';
import { Badge, Button, Card, ErrorNote, Input, Logo, Spinner } from './ui';

export type Me = {
  user: { name: string; email: string; picture: string | null; role: 'admin' | 'faculty' | 'student' | null; status: 'active' | 'pending' | 'disabled'; password: boolean } | null;
  staff: boolean;
  pending: number;
  google: boolean;
  password: boolean;
  dev: boolean;
};

const MeContext = createContext<Me | null>(null);
/** The signed-in teacher, inside AdminShell. */
export const useMe = () => useContext(MeContext);

export async function loadMe() {
  return api<Me>('/api/auth/me');
}

/** Read and clear ?signin_error=… left by the Google sign-in redirect. */
export function useSigninError() {
  const [msg, setMsg] = useState('');
  useEffect(() => {
    const u = new URL(location.href);
    const e = u.searchParams.get('signin_error');
    if (!e) return;
    setMsg(e);
    u.searchParams.delete('signin_error');
    history.replaceState(null, '', u.pathname + u.search + u.hash);
  }, []);
  return msg;
}

export const googleHref = (next: string) => `/api/auth/google?next=${encodeURIComponent(next)}`;

export function GoogleButton({ next, label = 'Sign in with Google' }: { next: string; label?: string }) {
  return (
    <a href={googleHref(next)} className="flex items-center justify-center gap-3 rounded-xl bg-white px-4 py-3 font-semibold text-slate-800 shadow hover:bg-slate-100">
      <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
        <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
        <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
        <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
      </svg>
      {label}
    </a>
  );
}

/** Local testing only (next dev with DEV_LOGIN=1): sign in as any email without Google. */
export function DevLogin({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState('');
  const [err, setErr] = useState('');
  return (
    <form className="flex flex-col gap-2 rounded-xl border border-dashed border-amber-400/50 p-3" onSubmit={async (e) => {
      e.preventDefault(); setErr('');
      try { await api('/api/auth/dev', { json: { email } }); onDone(); } catch (e2) { setErr((e2 as Error).message); }
    }}>
      <span className="text-xs font-semibold text-amber-300">Local test sign-in (only on this computer)</span>
      <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="any email" className="py-1.5 text-sm" />
      <ErrorNote>{err}</ErrorNote>
      <Button size="sm" variant="outline" type="submit" disabled={!email.includes('@')}>Test sign-in</Button>
    </form>
  );
}

export async function signOutAll() {
  await api('/api/auth/me', { method: 'DELETE' }).catch(() => {});
}

export function AdminShell({ children, wide }: { children: ReactNode; wide?: boolean }) {
  const [me, setMe] = useState<Me | null>(null);
  const [err, setErr] = useState('');
  const signinError = useSigninError();
  const reload = () => loadMe().then(setMe).catch((e) => setErr((e as Error).message));
  useEffect(() => { void reload(); }, []);

  if (!me) {
    return <div className="grid min-h-dvh place-items-center">{err ? <ErrorNote>{err}</ErrorNote> : <Spinner />}</div>;
  }
  if (!me.staff) return <SignIn me={me} reload={reload} error={signinError} />;

  const u = me.user!;
  return (
    <MeContext.Provider value={me}>
      <div className="min-h-dvh">
        <header className="border-b border-line bg-ink/80 backdrop-blur">
          <div className={`mx-auto flex flex-wrap items-center justify-between gap-3 px-5 py-3 ${wide ? 'max-w-[1500px]' : 'max-w-6xl'}`}>
            <div className="flex flex-wrap items-center gap-6">
              <Logo small />
              <nav className="flex gap-4 text-sm text-muted">
                <Link href="/admin" className="hover:text-white">Classes &amp; games</Link>
                <Link href="/admin/items" className="hover:text-white">Question bank</Link>
                {u.role === 'admin' && (
                  <Link href="/admin/users" className="flex items-center gap-1.5 hover:text-white">
                    Accounts {me.pending > 0 && <Badge color="#fbbf24">{me.pending} waiting</Badge>}
                  </Link>
                )}
              </nav>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <span className="text-right leading-tight">
                <span className="block font-semibold">{u.name}</span>
                <span className="block text-xs text-muted">{u.password ? 'shared teacher password' : u.email} · {u.role}</span>
              </span>
              <button className="text-muted hover:text-white" onClick={async () => { await signOutAll(); await reload(); }}>Sign out</button>
            </div>
          </div>
        </header>
        <main className={`mx-auto px-5 py-6 ${wide ? 'max-w-[1500px]' : 'max-w-6xl'}`}>{children}</main>
      </div>
    </MeContext.Provider>
  );
}

function SignIn({ me, reload, error }: { me: Me; reload: () => void; error: string }) {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const next = typeof location === 'undefined' ? '/admin' : location.pathname;
  const u = me.user;

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-5 px-5">
      <Logo />
      <Card className="pop flex flex-col gap-4">
        {u ? (
          <>
            <h1 className="text-xl font-bold">
              {u.status === 'pending' ? 'Waiting for approval' : u.status === 'disabled' ? 'Account switched off' : 'Teacher area'}
            </h1>
            <p className="text-sm text-muted">
              Signed in as <b className="text-white">{u.email}</b>.{' '}
              {u.status === 'pending' && 'The admin has been asked to approve your account. Check back after they do.'}
              {u.status === 'disabled' && 'Ask the admin to switch it back on.'}
              {u.status === 'active' && u.role === 'student' && 'Student accounts join games with a code and can’t open the teacher area.'}
            </p>
            {u.status === 'pending' && <Button variant="outline" onClick={reload}>Check again</Button>}
            <Button variant="ghost" onClick={async () => { await signOutAll(); reload(); }}>Sign out</Button>
            {me.google && <GoogleButton next={next} label="Use a different Google account" />}
          </>
        ) : (
          <>
            <h1 className="text-xl font-bold">Teacher sign-in</h1>
            <p className="text-sm text-muted">Faculty with a usc.edu.ph account get in right away. Other accounts wait for the admin&apos;s approval.</p>
            {me.google ? <GoogleButton next={next} /> : <p className="rounded-lg bg-white/5 p-3 text-sm text-muted">Google sign-in isn&apos;t set up on this server yet.</p>}
          </>
        )}
        <ErrorNote>{error}</ErrorNote>
        {me.dev && <DevLogin onDone={reload} />}
        {me.password && !u && (
          showPw ? (
            <form className="flex flex-col gap-2 border-t border-line pt-4" onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true); setErr('');
              try { await api('/api/admin/login', { json: { password: pw } }); reload(); } catch (e2) { setErr((e2 as Error).message); }
              setBusy(false);
            }}>
              <Input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Teacher password" autoFocus />
              <ErrorNote>{err}</ErrorNote>
              <Button type="submit" variant="outline" disabled={busy || !pw}>{busy ? <Spinner /> : 'Log in with password'}</Button>
            </form>
          ) : (
            <button className="text-xs text-muted hover:text-white" onClick={() => setShowPw(true)}>Use the shared teacher password instead</button>
          )
        )}
      </Card>
    </main>
  );
}
