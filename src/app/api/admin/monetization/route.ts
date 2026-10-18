import { requireAdminPermission } from '@/lib/admin/permissions';
import { AdminModule, AdminAction } from '@prisma/client';
import { getAllMonetizationConfigs, getPlatformUserCount } from '@/lib/monetization/config';
import { ok, fail } from '@/lib/api/responses';

export async function GET() {
  const auth = await requireAdminPermission(AdminModule.MONETIZATION, AdminAction.VIEW);
  if ('error' in auth) return auth.error;

  try {
    const [configs, totalUsers] = await Promise.all([
      getAllMonetizationConfigs(),
      getPlatformUserCount(),
    ]);

    return ok({
      configs,
      totalUsers,
    });
  } catch (error: any) {
    console.error('[AdminMonetizationRoute] Error:', error);
    return fail(error.message || 'Failed to fetch monetization configurations', 500);
  }
}
