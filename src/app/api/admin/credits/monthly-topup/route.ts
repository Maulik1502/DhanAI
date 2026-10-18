import { requireAdminPermission } from '@/lib/admin/permissions';
import { AdminModule, AdminAction } from '@prisma/client';
import { runBatchMonthlyTopUpAndAlerts } from '@/lib/credits/batch-worker';
import { db } from '@/lib/db';
import { ok, fail } from '@/lib/api/responses';

export async function GET() {
  const auth = await requireAdminPermission(AdminModule.CREDIT_SYSTEM, AdminAction.VIEW);
  if ('error' in auth) return auth.error;

  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [totalUsers, toppedUpThisMonth, usersWithCredits] = await Promise.all([
      db.user.count(),
      db.userCredit.count({
        where: {
          lastMonthlyTopUp: {
            gte: startOfMonth,
          },
        },
      }),
      db.userCredit.count(),
    ]);

    return ok({
      totalUsers,
      toppedUpThisMonth,
      pendingThisMonth: Math.max(0, totalUsers - toppedUpThisMonth),
      usersWithCredits,
      currentMonth: now.toLocaleString('default', { month: 'long', year: 'numeric' }),
    });
  } catch (error: any) {
    return fail(error.message || 'Failed to fetch top-up status', 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminPermission(AdminModule.CREDIT_SYSTEM, AdminAction.EDIT);
  if ('error' in auth) return auth.error;

  try {
    const body = await request.json().catch(() => ({}));
    const batchSize = Math.min(2000, Math.max(50, Number(body.batchSize) || 500));
    const dryRun = Boolean(body.dryRun);

    const result = await runBatchMonthlyTopUpAndAlerts({
      batchSize,
      dryRun,
    });

    return ok(result);
  } catch (error: any) {
    return fail(error.message || 'Failed to execute monthly top-up batch', 500);
  }
}
