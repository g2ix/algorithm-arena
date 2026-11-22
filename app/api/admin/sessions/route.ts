import { handle } from '@/lib/auth';
import { requireClass, requireStaff } from '@/lib/access';
import * as game from '@/lib/game';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  return handle(async () => {
    const u = await requireStaff();
    const classId = new URL(req.url).searchParams.get('classId') || undefined;
    return game.listSessions(u, classId);
  });
}

export async function POST(req: Request) {
  return handle(async () => {
    const u = await requireStaff();
    const body = await req.json().catch(() => ({}));
    await requireClass(u, body.classId);
    return game.createSession(body);
  });
}
