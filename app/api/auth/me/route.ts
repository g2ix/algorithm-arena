import { handle, signOut } from '@/lib/auth';
import { currentUser, isStaff, pendingCount } from '@/lib/access';
import { devLoginAllowed, googleConfigured } from '@/lib/google';

export const dynamic = 'force-dynamic';

/** Who is signed in (for the teacher area and for official games). */
export async function GET() {
  return handle(async () => {
    const u = await currentUser();
    return {
      user: u && { name: u.name, email: u.email, picture: u.picture, role: u.role, status: u.status, password: u.id === null },
      staff: isStaff(u),
      pending: u?.role === 'admin' && u.status === 'active' ? await pendingCount() : 0,
      google: googleConfigured(),
      password: !!process.env.ADMIN_PASSWORD,
      dev: devLoginAllowed(),
    };
  });
}

export async function DELETE() {
  return handle(async () => { await signOut(); return { ok: true }; });
}
