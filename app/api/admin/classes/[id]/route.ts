import { handle } from '@/lib/auth';
import { requireClass, requireStaff } from '@/lib/access';
import * as game from '@/lib/game';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  return handle(async () => {
    const { id } = await params;
    await requireClass(await requireStaff(), id);
    const body = await req.json().catch(() => ({}));
    await game.renameClass(id, body.name);
  });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  return handle(async () => { const { id } = await params; await requireClass(await requireStaff(), id); await game.deleteClass(id); });
}
