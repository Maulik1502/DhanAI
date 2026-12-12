import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdminPermission, AdminModule, AdminAction } from '@/lib/admin/permissions';
import { ok, fail } from '@/lib/api/responses';

export async function GET(request: Request) {
  const perm = await requireAdminPermission(AdminModule.SYSTEM_ALERTS, AdminAction.VIEW);
  if ('error' in perm) return perm.error;

  const { searchParams } = new URL(request.url);
  const severity = searchParams.get('severity');
  const includeDismissed = searchParams.get('includeDismissed') === 'true';

  try {
    const where: any = {};
    if (!includeDismissed) {
      where.isDismissed = false;
    }
    if (severity && severity !== 'ALL') {
      where.severity = severity;
    }

    const alerts = await db.adminAlert.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    const counts = {
      critical: await db.adminAlert.count({ where: { isDismissed: false, severity: 'CRITICAL' } }),
      warning: await db.adminAlert.count({ where: { isDismissed: false, severity: 'WARNING' } }),
      info: await db.adminAlert.count({ where: { isDismissed: false, severity: 'INFO' } }),
      totalActive: await db.adminAlert.count({ where: { isDismissed: false } }),
    };

    return ok({ alerts, counts });
  } catch (err: any) {
    return fail(err.message || 'Failed to fetch admin alerts', 500);
  }
}

export async function PATCH(request: Request) {
  const perm = await requireAdminPermission(AdminModule.SYSTEM_ALERTS, AdminAction.EDIT);
  if ('error' in perm) return perm.error;

  try {
    const body = await request.json();
    const { action, alertId } = body;

    if (action === 'DISMISS') {
      if (!alertId) return fail('Alert ID is required', 400);
      const updated = await db.adminAlert.update({
        where: { id: alertId },
        data: { isDismissed: true },
      });
      return ok({ alert: updated });
    }

    if (action === 'MARK_READ') {
      if (!alertId) return fail('Alert ID is required', 400);
      const updated = await db.adminAlert.update({
        where: { id: alertId },
        data: { isRead: true },
      });
      return ok({ alert: updated });
    }

    if (action === 'MARK_ALL_READ') {
      await db.adminAlert.updateMany({
        where: { isDismissed: false },
        data: { isRead: true },
      });
      return ok({ success: true });
    }

    if (action === 'DISMISS_ALL') {
      await db.adminAlert.updateMany({
        where: { isDismissed: false },
        data: { isDismissed: true },
      });
      return ok({ success: true });
    }

    return fail('Invalid action', 400);
  } catch (err: any) {
    return fail(err.message || 'Failed to update alert', 500);
  }
}
