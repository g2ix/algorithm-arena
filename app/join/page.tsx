'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { api } from '@/lib/client';
import { Button, Card, Dot, ErrorNote, Input, Logo, Spinner } from '@/components/ui';
import { DevLogin, GoogleButton, loadMe, signOutAll, useSigninError, type Me } from '@/components/AdminShell';

type Lobby = {
  session: { code: string; title: string; className: string; teamMode: 'teacher' | 'student'; maxTeamSize: number; status: string; signin: boolean };
  teams: { id: string; name: string; color: string; n: number }[];
};

function JoinInner() {
  const params = useSearchParams();
  const router = useRouter();
  const [code, setCode] = useState((params.get('code') ?? '').toUpperCase());
  const [lobby, setLobby] = useState<Lobby | null>(null);
  const [name, setName] = useState('');
  const [teamId, setTeamId] = useState<string | null>(null);
  const [newTeam, setNewTeam] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [me, setMe] = useState<Me | null>(null);
  const signinError = useSigninError();
  const official = !!lobby?.session.signin;
  const reloadMe = () => loadMe().then(setMe).catch(() => setMe(null));
  useEffect(() => { if (official) void reloadMe(); }, [official]); // eslint-disable-line react-hooks/exhaustive-deps
  const player = me?.user;
  const canPlay = !!player && !player.password && player.status === 'active' && (player.role === 'student' || player.role === 'admin');

  async function load(c: string) {
    setErr('');
    setBusy(true);
    try {
      setLobby(await api<Lobby>(`/api/lobby/${encodeURIComponent(c)}`));
    } catch (e) {
      setErr((e as Error).message);
      setLobby(null);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (code.length >= 4) void load(code);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!lobby) return;
    const t = setInterval(() => api<Lobby>(`/api/lobby/${lobby.session.code}`).then(setLobby).catch(() => {}), 4000);
    return () => clearInterval(t);
  }, [lobby?.session.code]); // eslint-disable-line react-hooks/exhaustive-deps

  async function join() {
    setErr('');
    setBusy(true);
    try {
      await api('/api/join', { json: { code: lobby!.session.code, name: official ? undefined : name, teamId: teamId ?? undefined, newTeam: teamId ? undefined : newTeam } });
      router.push('/play');
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-5 px-5 py-6">
      <Logo small />
      {!lobby ? (
        <Card className="pop">
          <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); void load(code); }}>
            <h1 className="text-2xl font-bold">Enter the game code</h1>
            <Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="ARENA7" autoFocus
              className="text-center font-mono text-3xl tracking-[.3em]" maxLength={8} />
            <ErrorNote>{err}</ErrorNote>
            <Button type="submit" size="lg" disabled={busy || code.length < 4}>{busy ? <Spinner /> : 'Next'}</Button>
          </form>
        </Card>
      ) : (
        <Card className="pop flex flex-col gap-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">{lobby.session.className}</p>
            <h1 className="text-2xl font-bold">{lobby.session.title}</h1>
            <p className="font-mono text-sm text-brand-2">Code {lobby.session.code}</p>
          </div>

          {official ? (
            <OfficialSignIn me={me} canPlay={canPlay} code={lobby.session.code} reload={reloadMe} error={signinError} />
          ) : (
            <div className="flex flex-col gap-2">
              <label className="text-sm font-semibold text-muted">Your first name</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Juan" maxLength={24} autoFocus />
            </div>
          )}

          {(!official || canPlay) && (<>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-semibold text-muted">Your team</label>
            {lobby.teams.length === 0 && lobby.session.teamMode === 'teacher' && (
              <p className="text-sm text-muted">No teams yet. Wait for your teacher to add them; this list refreshes by itself.</p>
            )}
            <div className="grid grid-cols-1 gap-2">
              {lobby.teams.map((t) => {
                const full = t.n >= lobby.session.maxTeamSize;
                return (
                  <button key={t.id} disabled={full} onClick={() => setTeamId(t.id)}
                    className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left transition ${teamId === t.id ? 'border-brand bg-brand/15' : 'border-line bg-ink/40 hover:border-brand/60'} disabled:opacity-40`}>
                    <span className="flex items-center gap-3 font-semibold"><Dot color={t.color} /> {t.name}</span>
                    <span className="text-xs text-muted">{t.n}/{lobby.session.maxTeamSize}{full ? ' · full' : ''}</span>
                  </button>
                );
              })}
            </div>
            {lobby.session.teamMode === 'student' && (
              <div className="mt-1 flex flex-col gap-2">
                <p className="text-xs text-muted">{lobby.teams.length ? 'Or start a new team:' : 'Start a new team:'}</p>
                <Input value={newTeam} onChange={(e) => { setNewTeam(e.target.value); setTeamId(null); }} placeholder="New team name" maxLength={24} />
              </div>
            )}
          </div>

          <ErrorNote>{err}</ErrorNote>
          <Button size="lg" onClick={join} disabled={busy || (!official && !name.trim()) || (!teamId && !newTeam.trim())}>
            {busy ? <Spinner /> : 'Join team'}
          </Button>
          {official && <p className="text-center text-xs text-muted">Already joined on another phone? Pick any team: you go back to your own team on this phone.</p>}
          </>)}
          <button className="text-sm text-muted hover:text-white" onClick={() => { setLobby(null); setErr(''); }}>Use a different code</button>
        </Card>
      )}
    </main>
  );
}

/** Official games: who is playing, or a sign-in button. */
function OfficialSignIn({ me, canPlay, code, reload, error }: { me: Me | null; canPlay: boolean; code: string; reload: () => void; error: string }) {
  if (!me) return <div className="grid place-items-center py-4"><Spinner /></div>;
  const u = me.user;
  const next = `/join?code=${encodeURIComponent(code)}`;
  const out = async () => { await signOutAll(); reload(); };
  if (canPlay && u) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl border border-brand/40 bg-brand/10 px-4 py-3">
        <div className="leading-tight">
          <div className="text-xs text-muted">Playing as</div>
          <div className="font-semibold">{u.name}</div>
          <div className="text-xs text-muted">{u.email}</div>
        </div>
        <button className="text-xs text-muted hover:text-white" onClick={out}>Not you?</button>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-violet-400/40 bg-violet-500/10 p-4">
      <p className="font-semibold">🔒 Official game</p>
      {!u || u.password ? (
        <p className="text-sm text-muted">Sign in with your school Google account (e.g. 14400055@usc.edu.ph) to join.</p>
      ) : (
        <p className="text-sm text-muted">
          Signed in as <b className="text-white">{u.email}</b>.{' '}
          {u.status === 'pending' ? 'Your account is waiting for approval by the admin.'
            : u.status === 'disabled' ? 'Your account is switched off. Ask your teacher.'
            : u.role === 'faculty' ? 'Teacher accounts can’t join as players. Use a student account.'
            : 'This account can’t join yet.'}
        </p>
      )}
      <ErrorNote>{error}</ErrorNote>
      {me.google ? <GoogleButton next={next} label={u && !u.password ? 'Use a different Google account' : 'Sign in with Google'} />
        : <p className="text-sm text-muted">Google sign-in isn&apos;t set up on this server yet. Ask your teacher.</p>}
      {u && !u.password && u.status === 'pending' && <Button variant="outline" onClick={reload}>Check again</Button>}
      {me.dev && <DevLogin onDone={reload} />}
    </div>
  );
}

export default function JoinPage() {
  return (
    <Suspense fallback={null}>
      <JoinInner />
    </Suspense>
  );
}
