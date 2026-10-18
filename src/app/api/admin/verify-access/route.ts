import { db } from '@/lib/db';
import { fail, ok, requireUserId } from '@/lib/api/responses';
import { isAdminEmail } from '@/lib/config/admin';
import { isMasterAdmin } from '@/lib/config/master-admin';
import { canAccessAdminPanel, getUserAdminPermissions } from '@/lib/admin/permissions';
import { isDemoUser } from '@/lib/demo-data';

export async function POST() {
  const auth = await requireUserId();
  if ('error' in auth) return auth.error;

  // 1. Block demo / preview accounts
  if (isDemoUser(auth.userId)) {
    return fail('Access Denied: Demo users cannot access the Admin Panel.', 403);
  }

  // 2. Fetch user from database to verify email & access
  const dbUser = await db.user.findUnique({
    where: { id: auth.userId },
    select: { id: true, email: true, name: true, isAdminPanelUser: true },
  }).catch(() => null);

  const emailToCheck = dbUser?.email || (auth.user as any)?.email;
  const isMaster = isMasterAdmin(emailToCheck);
  const hasAccess = isMaster || (await canAccessAdminPanel({
    id: auth.userId,
    email: emailToCheck,
    isAdminPanelUser: dbUser?.isAdminPanelUser,
  })) || isAdminEmail(emailToCheck);

  if (!hasAccess) {
    return fail('Access Denied: This account is not authorized for administrative access.', 403);
  }

  // 3. Record security audit log
  await db.auditLog.create({
    data: {
      userId: dbUser?.id || auth.userId,
      action: 'admin_portal_access_validated',
      entity: 'AdminConsole',
      metadata: JSON.stringify({
        email: emailToCheck,
        isMaster,
        timestamp: new Date().toISOString(),
      }),
    },
  }).catch(() => null);

  const userPerms = await getUserAdminPermissions(auth.userId, emailToCheck);

  return ok({
    authorized: true,
    redirectUrl: '/admin/analytics',
    adminEmail: emailToCheck,
    isMaster,
    permissions: userPerms.permissions,
  }, 'Admin credentials validated successfully.');
}
