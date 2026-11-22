import { handle } from '@/lib/auth';
import { listUsers, requireAdminUser } from '@/lib/access';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handle(async () => { await requireAdminUser(); return listUsers(); });
}
