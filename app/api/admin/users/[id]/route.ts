import { handle } from '@/lib/auth';
import { requireAdminUser, updateUser } from '@/lib/access';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

/** Approve, change role, or switch an account on/off: { role?, status? } */
export async function PATCH(req: Request, { params }: Ctx) {
  return handle(async () => {
    const admin = await requireAdminUser();
    const body = await req.json().catch(() => ({}));
    await updateUser(admin, (await params).id, { role: body.role, status: body.status });
  });
}
