import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyAdminAuth } from '@/lib/admin/mfa';

export async function GET(req: NextRequest) {
  const adminAuth = await verifyAdminAuth();
  if ('error' in adminAuth) return adminAuth.error;

  const { searchParams } = new URL(req.url);
  const filter = (searchParams.get('filter') || 'ALL').trim();
  const query = (searchParams.get('q') || '').trim();

  const whereClause: any = {};
  if (filter === 'ADMIN') {
    whereClause.action = { startsWith: 'ADMIN_' };
  } else if (filter === 'AUTH') {
    whereClause.action = { contains: 'LOGIN' };
  } else if (filter === 'ACCESS') {
    whereClause.action = { contains: 'ACCESS' };
  } else if (filter === 'MUTATION') {
    whereClause.OR = [
      { action: { startsWith: 'CREATE_' } },
      { action: { startsWith: 'UPDATE_' } },
      { action: { startsWith: 'DELETE_' } },
    ];
  }

  if (query) {
    const searchConditions = [
      { action: { contains: query, mode: 'insensitive' } },
      { entity: { contains: query, mode: 'insensitive' } },
      { userId: { contains: query, mode: 'insensitive' } },
      { ipAddress: { contains: query, mode: 'insensitive' } },
    ];
    if (whereClause.OR) {
      whereClause.AND = [{ OR: whereClause.OR }, { OR: searchConditions }];
      delete whereClause.OR;
    } else {
      whereClause.OR = searchConditions;
    }
  }

  try {
    const logs = await db.auditLog.findMany({
      where: whereClause,
      take: 1000,
      orderBy: { createdAt: 'desc' },
    });

    const escapeCsv = (str: string | null | undefined) => {
      if (!str) return '""';
      const clean = str.replace(/"/g, '""');
      return `"${clean}"`;
    };

    const headers = ['ID', 'Timestamp', 'Action', 'Entity', 'Entity ID', 'User ID', 'IP Address', 'Metadata'];
    const rows = logs.map((log) => [
      escapeCsv(log.id),
      escapeCsv(new Date(log.createdAt).toISOString()),
      escapeCsv(log.action),
      escapeCsv(log.entity),
      escapeCsv(log.entityId),
      escapeCsv(log.userId),
      escapeCsv(log.ipAddress),
      escapeCsv(log.metadata),
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="dhanai-audit-logs-${timestamp}.csv"`,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: 'Failed to export audit logs.' }, { status: 500 });
  }
}
