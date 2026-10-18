import { requireAdminPermission } from '@/lib/admin/permissions';
import { AdminModule, AdminAction } from '@prisma/client';
import { db } from '@/lib/db';
import { ok, fail } from '@/lib/api/responses';

export async function DELETE(
  request: Request,
  props: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminPermission(AdminModule.CREDIT_SYSTEM, AdminAction.DELETE);
  if ('error' in auth) return auth.error;

  const { id } = await props.params;

  try {
    const grant = await db.creditBonusGrant.findUnique({ where: { id } });
    if (!grant) return fail('Grant not found', 404);

    await db.creditBonusGrant.delete({ where: { id } });
    return ok({ message: 'Grant record removed from history' });
  } catch (error: any) {
    return fail(error.message || 'Failed to delete grant record', 500);
  }
}
