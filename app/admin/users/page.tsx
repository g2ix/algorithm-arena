'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/client';
import { AdminShell, useMe } from '@/components/AdminShell';
import { Badge, Button, Card, Empty, ErrorNote, Spinner } from '@/components/ui';

type Role = 'admin' | 'faculty' | 'student';
type User = {
  id: string; email: string; name: string | null; picture: string | null; role: Role | null;
  status: 'active' | 'pending' | 'disabled'; created_at: string; last_login_at: string | null; classes: number;
};

const ROLE_COLOR: Record<Role, string> = { admin: '#a78bfa', faculty: '#22d3ee', student: '#4ade80' };

export default function UsersPage() {
  return (
    <AdminShell>
      <Accounts />
    </AdminShell>
  );
}

function Accounts() {
  const me = useMe();
  const [users, setUsers] = useState<User[] | null>(null);
  const [err, setErr] = useState('');
  const [filter, setFilter] = useState<'all' | Role>('all');
  const load = useCallback(() => api<User[]>('/api/admin/users').then(setUsers).catch((e) => setErr((e as Error).message)), []);
  useEffect(() => { void load(); }, [load]);

  async function set(u: User, patch: { role?: Role | null; status?: User['status'] }) {
    setErr('');
    try { await api(`/api/admin/users/${u.id}`, { method: 'PATCH', json: patch }); await load(); } catch (e) { setErr((e as Error).message); }
  }

  if (me?.user?.role !== 'admin') return <ErrorNote>Only the admin can manage accounts.</ErrorNote>;
  if (!users) return <div className="grid place-items-center py-20">{err ? <ErrorNote>{err}</ErrorNote> : <Spinner />}</div>;
  const pending = users.filter((u) => u.status === 'pending');
  const rest = users.filter((u) => u.status !== 'pending' && (filter === 'all' || u.role === filter));

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-3xl font-black">Accounts</h1>
        <p className="text-muted">
          usc.edu.ph accounts are set up automatically: names (like juan.delacruz@) become <b>faculty</b>, numbers (like 14400055@) become <b>students</b>.
          Everyone else waits here for you.
        </p>
      </div>
      <ErrorNote>{err}</ErrorNote>

      <Card className={pending.length ? 'glow' : ''}>
        <h2 className="mb-3 text-lg font-bold">Waiting for approval {pending.length > 0 && <Badge color="#fbbf24">{pending.length}</Badge>}</h2>
        {pending.length === 0 ? <p className="text-sm text-muted">No one is waiting.</p> : (
          <ul className="flex flex-col divide-y divide-line">
            {pending.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <Who u={u} />
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => set(u, { role: 'faculty', status: 'active' })}>Approve as faculty</Button>
                  <Button size="sm" variant="outline" onClick={() => set(u, { role: 'student', status: 'active' })}>Approve as student</Button>
                  <Button size="sm" variant="ghost" onClick={() => confirm(`Deny ${u.email}? They stay blocked until you switch them on.`) && set(u, { status: 'disabled' })}>Deny</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Everyone</h2>
          <div className="flex gap-1 text-sm">
            {(['all', 'faculty', 'student', 'admin'] as const).map((f) => (
              <button key={f} onClick={() => setFilter(f)} className={`rounded-lg px-3 py-1 ${filter === f ? 'bg-brand/20 text-white' : 'text-muted hover:text-white'}`}>
                {f === 'all' ? 'All' : f[0].toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
        </div>
        {rest.length === 0 ? <Empty>No accounts here yet.</Empty> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted">
                <tr><th className="py-1">Account</th><th>Role</th><th>Classes</th><th>Last sign-in</th><th className="text-right">On / off</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rest.map((u) => {
                  const self = u.email === me.user?.email;
                  return (
                    <tr key={u.id} className={u.status === 'disabled' ? 'opacity-50' : ''}>
                      <td className="py-2"><Who u={u} /></td>
                      <td>
                        {self || u.role === 'admin' ? <Badge color={ROLE_COLOR.admin}>admin</Badge> : (
                          <select value={u.role ?? ''} onChange={(e) => set(u, { role: e.target.value as Role })}
                            className="rounded-lg border border-line bg-ink px-2 py-1 text-xs">
                            {!u.role && <option value="">pick…</option>}
                            <option value="faculty">faculty</option>
                            <option value="student">student</option>
                            <option value="admin">admin</option>
                          </select>
                        )}
                      </td>
                      <td>{u.classes || '–'}</td>
                      <td className="text-muted">{u.last_login_at ? new Date(u.last_login_at).toLocaleString() : '–'}</td>
                      <td className="text-right">
                        {self ? <span className="text-xs text-muted">you</span> : u.status === 'active' ? (
                          <Button size="sm" variant="ghost" onClick={() => confirm(`Switch off ${u.email}? They can't sign in to the teacher area or join official games until you switch them back on.`) && set(u, { status: 'disabled' })}>Switch off</Button>
                        ) : (
                          <Button size="sm" variant="outline" disabled={!u.role} onClick={() => set(u, { status: 'active' })}>Switch on</Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

function Who({ u }: { u: User }) {
  return (
    <div className="flex items-center gap-3">
      {u.picture
        ? <img src={u.picture} alt="" referrerPolicy="no-referrer" className="h-8 w-8 rounded-full" />
        : <div className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-xs">{(u.name ?? u.email)[0].toUpperCase()}</div>}
      <div className="leading-tight">
        <div className="font-semibold">{u.name ?? u.email}</div>
        <div className="text-xs text-muted">{u.email} · since {new Date(u.created_at).toLocaleDateString()}</div>
      </div>
    </div>
  );
}
