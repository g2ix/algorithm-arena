import { handle } from '@/lib/auth';
import { requireStaff } from '@/lib/access';
import * as game from '@/lib/game';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handle(async () => { return game.listClasses(await requireStaff()); });
}

export async function POST(req: Request) {
  return handle(async () => {
    const u = await requireStaff();
    const body = await req.json().catch(() => ({}));
    return game.createClass(body.name, body.schoolYear, u.id);
  });
}
