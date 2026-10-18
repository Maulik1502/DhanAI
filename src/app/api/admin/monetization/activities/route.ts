import { requireAdminPermission } from '@/lib/admin/permissions';
import { AdminModule, AdminAction } from '@prisma/client';
import { db } from '@/lib/db';
import { ok, fail } from '@/lib/api/responses';

export async function GET(request: Request) {
  const auth = await requireAdminPermission(AdminModule.MONETIZATION, AdminAction.VIEW);
  if ('error' in auth) return auth.error;

  try {
    const url = new URL(request.url);
    const moduleKey = url.searchParams.get('moduleKey') || undefined;
    const search = url.searchParams.get('search')?.trim() || '';
    const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
    const pageSize = Math.min(100, Math.max(10, Number(url.searchParams.get('pageSize')) || 25));

    const where: any = {};
    if (moduleKey && moduleKey !== 'ALL') {
      where.moduleKey = moduleKey;
    }
    if (search) {
      where.OR = [
        { userEmail: { contains: search, mode: 'insensitive' } },
        { userName: { contains: search, mode: 'insensitive' } },
        { productName: { contains: search, mode: 'insensitive' } },
        { partnerName: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [activities, total, moduleCounts] = await Promise.all([
      db.monetizationActivityLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      db.monetizationActivityLog.count({ where }),
      db.monetizationActivityLog.groupBy({
        by: ['moduleKey'],
        _count: { _all: true },
      }),
    ]);

    const moduleStats = moduleCounts.reduce((acc, curr) => {
      acc[curr.moduleKey] = curr._count._all;
      return acc;
    }, {} as Record<string, number>);

    return ok({
      activities,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
      moduleStats,
    });
  } catch (error: any) {
    console.error('[AdminMonetizationActivitiesRoute] Error:', error);
    return fail(error.message || 'Failed to fetch monetization activities', 500);
  }
}
