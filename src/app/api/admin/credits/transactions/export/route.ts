import { requireAdminPermission } from '@/lib/admin/permissions';
import { AdminModule, AdminAction } from '@prisma/client';
import { db } from '@/lib/db';
import { fail } from '@/lib/api/responses';

export async function GET() {
  const auth = await requireAdminPermission(AdminModule.CREDIT_SYSTEM, AdminAction.VIEW);
  if ('error' in auth) return auth.error;

  try {
    const transactions = await db.creditTransaction.findMany({
      include: {
        user: {
          select: { name: true, email: true, plan: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 2000,
    });

    const csvRows: string[] = [
      'Transaction ID,Timestamp,User Email,User Name,Plan,Type,Amount,Balance After,Use Case,Description,Granted By',
    ];

    for (const t of transactions) {
      const cleanDesc = (t.description || '').replace(/"/g, '""');
      const row = [
        t.id,
        new Date(t.createdAt).toISOString(),
        t.user.email,
        `"${(t.user.name || '').replace(/"/g, '""')}"`,
        t.user.plan,
        t.type,
        t.amount,
        t.balanceAfter,
        t.useCaseKey || '',
        `"${cleanDesc}"`,
        t.grantedBy || '',
      ].join(',');
      csvRows.push(row);
    }

    const csvContent = csvRows.join('\n');
    return new Response(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="dhanai-credits-ledger-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  } catch (error: any) {
    return fail(error.message || 'Failed to export transaction ledger', 500);
  }
}
