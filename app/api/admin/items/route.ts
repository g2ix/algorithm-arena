import { handle } from '@/lib/auth';
import { requireStaff } from '@/lib/access';
import * as game from '@/lib/game';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handle(async () => { await requireStaff(); return game.listItems(); });
}
