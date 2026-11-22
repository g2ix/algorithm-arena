import { handle } from '@/lib/auth';
import { currentUser, isStaff } from '@/lib/access';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handle(async () => ({ admin: isStaff(await currentUser()) }));
}
