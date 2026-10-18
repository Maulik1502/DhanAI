import { requireAdminPermission } from '@/lib/admin/permissions';
import { AdminModule, AdminAction } from '@prisma/client';
import { getAllPlanConfigs } from '@/lib/credits/config';
import { ok, fail } from '@/lib/api/responses';

export async function GET() {
  const auth = await requireAdminPermission(AdminModule.CREDIT_SYSTEM, AdminAction.VIEW);
  if ('error' in auth) return auth.error;

  try {
    const configs = await getAllPlanConfigs();
    return ok(configs);
  } catch (error: any) {
    return fail(error.message || 'Failed to fetch credit configs', 500);
  }
}
