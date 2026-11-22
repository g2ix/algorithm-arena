// Who is signed in, and what they may touch. Every teacher route goes through here.
import { HttpError, isPasswordAdmin, signedInUserId } from './auth';
import { q } from './db';
import { autoRole, type Role, type UserStatus } from './roles';

export interface CurrentUser {
  id: string | null;            // null only for the old shared-password login
  email: string;
  name: string;
  picture: string | null;
  role: Role | null;
  status: UserStatus;
}

export interface UserRow {
  id: string; email: string; google_sub: string | null; name: string | null; picture: string | null;
  role: Role | null; status: UserStatus; created_at: Date; last_login_at: Date | null;
}

/** Ids come from URLs; anything that isn't a uuid simply matches nothing (instead of a database error). */
const uuidOrNull = (v: unknown) => (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v)) ? String(v) : null);

const PASSWORD_ADMIN: CurrentUser = { id: null, email: 'teacher password', name: 'Teacher (password)', picture: null, role: 'admin', status: 'active' };

/** The signed-in Google account (read fresh from the database), else the password login, else null. */
export async function currentUser(): Promise<CurrentUser | null> {
  const id = await signedInUserId();
  if (id) {
    const [u] = await q<UserRow>(`select * from users where id = $1`, [id]);
    if (u) return { id: u.id, email: u.email, name: u.name || u.email, picture: u.picture, role: u.role, status: u.status };
  }
  return (await isPasswordAdmin()) ? PASSWORD_ADMIN : null;
}

export const isStaff = (u: CurrentUser | null) => !!u && u.status === 'active' && (u.role === 'admin' || u.role === 'faculty');

/** A teacher (faculty or admin) with an active account. */
export async function requireStaff(): Promise<CurrentUser> {
  const u = await currentUser();
  if (!u) throw new HttpError(401, 'Please sign in as a teacher.');
  if (u.status === 'pending') throw new HttpError(403, 'Your account is waiting for approval by the admin.');
  if (u.status !== 'active') throw new HttpError(403, 'Your account is switched off. Ask the admin.');
  if (u.role === 'student') throw new HttpError(403, 'Student accounts can’t open the teacher area.');
  if (!isStaff(u)) throw new HttpError(403, 'Your account is waiting for approval by the admin.');
  return u;
}

export async function requireAdminUser(): Promise<CurrentUser> {
  const u = await requireStaff();
  if (u.role !== 'admin') throw new HttpError(403, 'Only the admin can do this.');
  return u;
}

/** Faculty may only touch their own classes. "Not found" rather than "forbidden", so other teachers' ids reveal nothing. */
export async function requireClass(u: CurrentUser, classId: string) {
  const [c] = await q<{ owner_id: string | null }>(`select owner_id from classes where id = $1`, [uuidOrNull(classId)]);
  if (!c || (u.role !== 'admin' && c.owner_id !== u.id)) throw new HttpError(404, 'Class not found.');
}

export async function requireGame(u: CurrentUser, sessionId: string) {
  const [s] = await q<{ owner_id: string | null }>(
    `select c.owner_id from sessions s join classes c on c.id = s.class_id where s.id = $1`, [uuidOrNull(sessionId)]);
  if (!s || (u.role !== 'admin' && s.owner_id !== u.id)) throw new HttpError(404, 'Game not found.');
}

/** Teacher check plus ownership of one game, for the game-control routes. */
export async function staffForGame(sessionId: string) {
  const u = await requireStaff();
  await requireGame(u, sessionId);
  return u;
}

// ---------------------------------------------------------------- accounts

/**
 * Record a Google sign-in. A new account gets its role from the email (see autoRole);
 * other domains wait as "pending". Later sign-ins keep whatever the admin set,
 * except that admin emails are always active admins (so the owner can't be locked out).
 */
export async function upsertGoogleUser(p: { sub: string; email: string; name?: string; picture?: string }): Promise<UserRow> {
  const email = p.email.trim().toLowerCase();
  const role = autoRole(email);
  const [u] = await q<UserRow>(
    `insert into users (email, google_sub, name, picture, role, status, last_login_at)
     values ($1, $2, $3, $4, $5, $6, now())
     on conflict (email) do update set
       google_sub = coalesce(users.google_sub, excluded.google_sub),
       name = coalesce(excluded.name, users.name),
       picture = coalesce(excluded.picture, users.picture),
       last_login_at = now(),
       role = case when $5 = 'admin' then 'admin' else users.role end,
       status = case when $5 = 'admin' then 'active' else users.status end
     returning *`,
    [email, p.sub, p.name?.slice(0, 80) || null, p.picture || null, role, role ? 'active' : 'pending'],
  );
  // Classes made before accounts existed (with the shared password) go to the admin who signs in first.
  if (u.role === 'admin' && u.status === 'active') await q(`update classes set owner_id = $1 where owner_id is null`, [u.id]);
  return u;
}

export async function listUsers() {
  return q<UserRow & { classes: number }>(
    `select u.*, (select count(*)::int from classes c where c.owner_id = u.id) as classes from users u
      order by (u.status = 'pending') desc, u.created_at desc`);
}

export async function pendingCount() {
  const [r] = await q<{ n: number }>(`select count(*)::int as n from users where status = 'pending'`);
  return r.n;
}

export async function updateUser(admin: CurrentUser, id: string, patch: { role?: unknown; status?: unknown }) {
  const [u] = await q<UserRow>(`select * from users where id = $1`, [uuidOrNull(id)]);
  if (!u) throw new HttpError(404, 'Account not found.');
  if (u.id === admin.id) throw new HttpError(400, 'You can’t change your own admin account.');
  if (autoRole(u.email) === 'admin') throw new HttpError(400, 'This is a built-in admin account.');
  const role = patch.role === undefined ? u.role : patch.role;
  const status = patch.status === undefined ? u.status : patch.status;
  if (role !== null && !['admin', 'faculty', 'student'].includes(String(role))) throw new HttpError(400, 'Unknown role.');
  if (!['active', 'pending', 'disabled'].includes(String(status))) throw new HttpError(400, 'Unknown status.');
  if (status === 'active' && !role) throw new HttpError(400, 'Pick a role before turning the account on.');
  await q(`update users set role = $1, status = $2 where id = $3`, [role, status, u.id]);
}
