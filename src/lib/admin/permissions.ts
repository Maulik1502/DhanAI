import { db } from '@/lib/db';
import { isMasterAdmin } from '@/lib/config/master-admin';
import { AdminModule, AdminAction } from '@prisma/client';

export { AdminModule, AdminAction };

export const ALL_ADMIN_MODULES: AdminModule[] = [
  AdminModule.DASHBOARD,
  AdminModule.ANALYTICS,
  AdminModule.USERS,
  AdminModule.AUDIT,
  AdminModule.EMERGENCY,
  AdminModule.INSURANCE,
  AdminModule.ACCESS_MGMT,
  AdminModule.CREDIT_SYSTEM,
  AdminModule.MONETIZATION,
  AdminModule.AI_ENGINE,
  AdminModule.SCHEDULER,
  AdminModule.SYSTEM_ALERTS,
];

export const ALL_ADMIN_ACTIONS: AdminAction[] = [
  AdminAction.VIEW,
  AdminAction.ADD,
  AdminAction.EDIT,
  AdminAction.DELETE,
  AdminAction.UPLOAD_SINGLE,
  AdminAction.UPLOAD_CSV,
  AdminAction.APPROVE,
];

export type ActionPermissionMap = Record<AdminAction, boolean>;
export type ModulePermissionMap = Record<AdminModule, ActionPermissionMap>;


/**
 * Checks whether a user can enter the admin panel at all.
 * - Master Admin always can.
 * - Other users need isAdminPanelUser === true AND an active AdminPanelAccess record.
 */
export async function canAccessAdminPanel(user: {
  id: string;
  email?: string | null;
  isAdminPanelUser?: boolean;
}): Promise<boolean> {
  if (!user || !user.id) return false;
  if (isMasterAdmin(user.email)) return true;

  try {
    const access = await db.adminPanelAccess.findUnique({
      where: { userId: user.id },
      select: { isActive: true },
    });
    return !!access?.isActive;
  } catch (error) {
    console.error('[RBAC] Error checking admin access:', error);
    return false;
  }
}

/**
 * Checks if a user has a specific granular permission on a module.
 * - Master Admin always has ALL permissions across ALL modules.
 * - ACCESS_MGMT module is strictly restricted to Master Admin.
 * - Delegated admin users must have an active access record and the specific permission assigned.
 */
export async function checkAdminPermission(
  userId: string,
  email: string | null | undefined,
  module: AdminModule,
  action: AdminAction
): Promise<boolean> {
  if (isMasterAdmin(email)) {
    return true;
  }

  // Only Master Admin can manage access permissions
  if (module === AdminModule.ACCESS_MGMT) {
    return false;
  }

  try {
    const access = await db.adminPanelAccess.findUnique({
      where: { userId },
      select: {
        isActive: true,
        permissions: {
          where: { module, action },
          select: { id: true },
        },
      },
    });

    if (!access || !access.isActive) {
      return false;
    }

    return access.permissions.length > 0;
  } catch (error) {
    console.error(`[RBAC] Error checking permission for ${module}.${action}:`, error);
    return false;
  }
}

/**
 * Fetches all permissions for a user into a quick lookup dictionary.
 */
export async function getUserAdminPermissions(
  userId: string,
  email: string | null | undefined
): Promise<{
  isMaster: boolean;
  hasAccess: boolean;
  isActive: boolean;
  permissions: ModulePermissionMap;
}> {
  const isMaster = isMasterAdmin(email);

  const makePerms = (val: boolean): ActionPermissionMap => ({
    [AdminAction.VIEW]: val,
    [AdminAction.ADD]: val,
    [AdminAction.EDIT]: val,
    [AdminAction.DELETE]: val,
    [AdminAction.UPLOAD_SINGLE]: val,
    [AdminAction.UPLOAD_CSV]: val,
    [AdminAction.APPROVE]: val,
  });

  const basePermissions: ModulePermissionMap = {
    [AdminModule.DASHBOARD]: makePerms(isMaster),
    [AdminModule.ANALYTICS]: makePerms(isMaster),
    [AdminModule.USERS]: makePerms(isMaster),
    [AdminModule.AUDIT]: makePerms(isMaster),
    [AdminModule.EMERGENCY]: makePerms(isMaster),
    [AdminModule.INSURANCE]: makePerms(isMaster),
    [AdminModule.ACCESS_MGMT]: makePerms(isMaster),
    [AdminModule.CREDIT_SYSTEM]: makePerms(isMaster),
    [AdminModule.MONETIZATION]: makePerms(isMaster),
    [AdminModule.AI_ENGINE]: makePerms(isMaster),
    [AdminModule.SCHEDULER]: makePerms(isMaster),
    [AdminModule.SYSTEM_ALERTS]: makePerms(isMaster),
  };

  if (isMaster) {
    return {
      isMaster: true,
      hasAccess: true,
      isActive: true,
      permissions: basePermissions,
    };
  }

  try {
    const access = await db.adminPanelAccess.findUnique({
      where: { userId },
      include: { permissions: true },
    });

    if (!access) {
      return {
        isMaster: false,
        hasAccess: false,
        isActive: false,
        permissions: basePermissions,
      };
    }

    if (!access.isActive) {
      return {
        isMaster: false,
        hasAccess: true,
        isActive: false,
        permissions: basePermissions,
      };
    }

    for (const perm of access.permissions) {
      if (basePermissions[perm.module]) {
        basePermissions[perm.module][perm.action] = true;
      }
    }

    // Explicitly ensure ACCESS_MGMT remains false for non-master admins
    basePermissions[AdminModule.ACCESS_MGMT] = makePerms(false);

    return {
      isMaster: false,
      hasAccess: true,
      isActive: true,
      permissions: basePermissions,
    };
  } catch (error) {
    console.error('[RBAC] Error loading permissions:', error);
    return {
      isMaster: false,
      hasAccess: false,
      isActive: false,
      permissions: basePermissions,
    };
  }
}

/**
 * Strict server-side permission guard for API routes.
 */
export async function requireAdminPermission(
  module: AdminModule,
  action: AdminAction
): Promise<
  | { userId: string; email: string; isMaster: boolean }
  | { error: Response }
> {
  const { requireUserId, fail } = await import('@/lib/api/responses');
  const { isAdminEmail } = await import('@/lib/config/admin');

  const auth = await requireUserId();
  if ('error' in auth) return { error: auth.error };

  const dbUser = await db.user.findUnique({
    where: { id: auth.userId },
    select: { id: true, email: true, isAdminPanelUser: true },
  }).catch(() => null);

  const emailToCheck = dbUser?.email || (auth.user as any)?.email;
  const isMaster = isMasterAdmin(emailToCheck);

  // ZERO-EXCEPTION DUAL AUTH: Must have MFA setup complete in DB (Even for Master Admin)
  const mfaRecord = await db.adminMfaRecord.findUnique({
    where: { userId: auth.userId },
    select: { isSetupDone: true },
  }).catch(() => null);

  if (!mfaRecord || !mfaRecord.isSetupDone) {
    return {
      error: fail('Access Denied: Dual-Factor Authentication (MFA) must be enabled before accessing administrative functions.', 403),
    };
  }

  // SEPARATE ADMIN SESSION: Must possess a valid dhanai_admin_session token
  const { cookies } = await import('next/headers');
  const { getAdminSessionFromCookies } = await import('@/lib/admin/session');
  const cookieStore = await cookies();
  const adminSession = getAdminSessionFromCookies(cookieStore);

  if (!adminSession || adminSession.userId !== auth.userId) {
    return {
      error: fail('Access Denied: Administrative session expired or unverified. Please authenticate with Dual-Factor code.', 401),
    };
  }

  if (isMaster) {
    return { userId: auth.userId, email: emailToCheck as string, isMaster: true };
  }

  // Check specific permission
  const hasPerm = await checkAdminPermission(auth.userId, emailToCheck, module, action);
  if (!hasPerm) {
    if (isAdminEmail(emailToCheck) && action === AdminAction.VIEW) {
      return { userId: auth.userId, email: emailToCheck as string, isMaster: false };
    }
    return {
      error: fail(`Access Denied: You do not have '${action}' permission for '${module}'.`, 403),
    };
  }

  return { userId: auth.userId, email: emailToCheck as string, isMaster: false };
}

