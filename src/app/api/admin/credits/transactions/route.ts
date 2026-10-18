import { requireAdminPermission } from '@/lib/admin/permissions';
import { AdminModule, AdminAction, CreditTxnType } from '@prisma/client';
import { db } from '@/lib/db';
import { ok, fail } from '@/lib/api/responses';

export async function GET(request: Request) {
  const auth = await requireAdminPermission(AdminModule.CREDIT_SYSTEM, AdminAction.VIEW);
  if ('error' in auth) return auth.error;

  const url = new URL(request.url);
  const page = Math.max(1, parseInt(url.searchParams.get('page') || '1'));
  const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get('limit') || '25')));
  const typeFilter = url.searchParams.get('type') as CreditTxnType | null;
  const search = url.searchParams.get('search')?.trim();

  const whereClause: any = {};

  if (typeFilter && Object.values(CreditTxnType).includes(typeFilter)) {
    whereClause.type = typeFilter;
  }

  if (search) {
    whereClause.OR = [
      { user: { email: { contains: search, mode: 'insensitive' } } },
      { user: { name: { contains: search, mode: 'insensitive' } } },
      { description: { contains: search, mode: 'insensitive' } },
      { useCaseKey: { contains: search, mode: 'insensitive' } },
    ];
  }

  try {
    const [total, transactions] = await Promise.all([
      db.creditTransaction.count({ where: whereClause }),
      db.creditTransaction.findMany({
        where: whereClause,
        include: {
          user: {
            select: { id: true, name: true, email: true, plan: true, avatar: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return ok({
      transactions,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    return fail(error.message || 'Failed to query credit transactions', 500);
  }
}
