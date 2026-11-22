import { handle } from '@/lib/auth';
import { requireAdminUser } from '@/lib/access';
import * as game from '@/lib/game';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  return handle(async () => {
    await requireAdminUser();
    const body = await req.json().catch(() => ({}));
    await game.updateItem((await params).id, body);
  });
}
