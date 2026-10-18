import { requireAdminPermission } from '@/lib/admin/permissions';
import { AdminModule, AdminAction } from '@prisma/client';
import { getAllUseCases } from '@/lib/credits/config';
import { ok, fail } from '@/lib/api/responses';

export async function GET() {
  const auth = await requireAdminPermission(AdminModule.CREDIT_SYSTEM, AdminAction.VIEW);
  if ('error' in auth) return auth.error;

  try {
    const list = await getAllUseCases();
    return ok(list);
  } catch (error: any) {
    return fail(error.message || 'Failed to fetch AI use case costs', 500);
  }
}
