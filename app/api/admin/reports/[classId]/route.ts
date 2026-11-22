import { handle } from '@/lib/auth';
import { requireClass, requireStaff } from '@/lib/access';
import * as game from '@/lib/game';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ classId: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  return handle(async () => { const { classId } = await params; await requireClass(await requireStaff(), classId); return game.report(classId); });
}
