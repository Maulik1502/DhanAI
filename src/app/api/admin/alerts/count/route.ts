import { db } from '@/lib/db';
import { ok, fail } from '@/lib/api/responses';
import { verifyAdminAuth } from '@/lib/admin/mfa';

export async function GET() {
  const adminAuth = await verifyAdminAuth();
  if ('error' in adminAuth) return adminAuth.error;

  try {
    // Count security events from the last 24 hours (or rate limit / failure / security events)
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const [securityCount, failureCount] = await Promise.all([
      db.auditLog.count({
        where: {
          action: { startsWith: 'ADMIN_' },
          createdAt: { gte: since },
        },
      }).catch(() => 0),
      db.auditLog.count({
        where: {
          action: { contains: 'FAILED' },
          createdAt: { gte: since },
        },
      }).catch(() => 0),
    ]);

    const count = securityCount || failureCount || 0;

    return ok({ count, unread: count });
  } catch (error: any) {
    return ok({ count: 0, unread: 0 });
  }
}
