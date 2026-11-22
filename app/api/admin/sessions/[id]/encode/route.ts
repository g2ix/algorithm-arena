import { handle } from '@/lib/auth';
import { staffForGame } from '@/lib/access';
import * as game from '@/lib/game';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Ctx) {
  return handle(async () => {
    await staffForGame((await params).id);
    const body = await req.json().catch(() => ({}));
    await game.encode((await params).id, { itemId: body.itemId, teamId: body.teamId, tag: body.tag, on: !!body.on });
  });
}
