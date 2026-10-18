import { requireAdminPermission } from '@/lib/admin/permissions';
import { AdminModule, AdminAction } from '@prisma/client';
import { db } from '@/lib/db';

export async function GET(request: Request) {
  const auth = await requireAdminPermission(AdminModule.MONETIZATION, AdminAction.VIEW);
  if ('error' in auth) return auth.error;

  try {
    const url = new URL(request.url);
    const moduleKey = url.searchParams.get('moduleKey') || undefined;

    const where: any = {};
    if (moduleKey && moduleKey !== 'ALL') {
      where.moduleKey = moduleKey;
    }

    const activities = await db.monetizationActivityLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 10000, // Export up to 10k latest rows
    });

    const headers = [
      'Timestamp (UTC)',
      'Lead ID',
      'User Name',
      'User Email',
      'Module Key',
      'Partner Name',
      'Product Name',
      'Estimated Payout',
      'Target URL',
      'User Financial Context',
      'IP Address',
    ];

    const escapeCsv = (val: any) => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = activities.map((item) => [
      item.createdAt.toISOString(),
      item.id,
      item.userName || 'Anonymous',
      item.userEmail || 'N/A',
      item.moduleKey,
      item.partnerName,
      item.productName,
      item.estimatedPayout || 'N/A',
      item.targetUrl,
      item.userFinancialContext || '{}',
      item.ipAddress || 'N/A',
    ]);

    const csvContent = [headers.join(','), ...rows.map((row) => row.map(escapeCsv).join(','))].join('\r\n');

    const filename = `dhanai-leads-reconciliation-${new Date().toISOString().slice(0, 10)}.csv`;

    return new Response(csvContent, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (error: any) {
    console.error('[AdminMonetizationExportRoute] Error:', error);
    return new Response('Failed to generate CSV export: ' + error.message, { status: 500 });
  }
}
