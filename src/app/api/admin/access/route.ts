import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { fail, ok, requireUserId } from '@/lib/api/responses';
import { isMasterAdmin, MASTER_ADMIN_EMAIL } from '@/lib/config/master-admin';
import { AdminModule, AdminAction, ALL_ADMIN_MODULES, ALL_ADMIN_ACTIONS } from '@/lib/admin/permissions';
import { z } from 'zod';
import { sendAdminAccessEmail } from '@/lib/email/send-admin-access-email';

/**
 * Helper to ensure strictly Master Admin execution
 */
async function requireMasterAdminAuth() {
  const auth = await requireUserId();
  if ('error' in auth) return { error: auth.error };

  const dbUser = await db.user.findUnique({
    where: { id: auth.userId },
    select: { id: true, email: true, name: true },
  }).catch(() => null);

  const email = dbUser?.email || (auth.user as any)?.email;

  if (!isMasterAdmin(email)) {
    return {
      error: fail('Access Denied: Only the Master Administrator can manage administrative user rights.', 403),
    };
  }

  // ZERO-EXCEPTION DUAL AUTH: Master Admin must also have Dual Auth enabled
  const mfaRecord = await db.adminMfaRecord.findUnique({
    where: { userId: auth.userId },
    select: { isSetupDone: true },
  }).catch(() => null);

  if (!mfaRecord || !mfaRecord.isSetupDone) {
    return {
      error: fail('Access Denied: Dual-Factor Authentication (MFA) must be enabled before managing administrative access.', 403),
    };
  }

  // SEPARATE ADMIN SESSION: Master Admin must possess a valid dhanai_admin_session token
  const { cookies } = await import('next/headers');
  const { getAdminSessionFromCookies } = await import('@/lib/admin/session');
  const cookieStore = await cookies();
  const adminSession = getAdminSessionFromCookies(cookieStore);

  if (!adminSession || adminSession.userId !== auth.userId) {
    return {
      error: fail('Access Denied: Administrative session expired or unverified. Please authenticate with Dual-Factor code.', 401),
    };
  }

  return {
    userId: auth.userId,
    email: email as string,
    name: dbUser?.name || 'Master Admin',
  };
}

/**
 * GET /api/admin/access
 * Fetches all admin users with their permissions, plus available users for assignment.
 */
export async function GET(req: NextRequest) {
  const masterCheck = await requireMasterAdminAuth();
  if ('error' in masterCheck) return masterCheck.error;

  const { searchParams } = new URL(req.url);
  const searchQuery = searchParams.get('q')?.trim() || '';

  try {
    // 1. Fetch all users who have admin access configured
    const adminAccessRecords = await db.adminPanelAccess.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
            plan: true,
            isAdminPanelUser: true,
            createdAt: true,
          },
        },
        permissions: {
          select: {
            id: true,
            module: true,
            action: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // 2. Fetch potential users to grant access to (excluding master admin and already granted)
    const existingAdminUserIds = adminAccessRecords.map((r) => r.userId);

    const availableUsersWhere: any = {
      id: { notIn: existingAdminUserIds },
      email: { not: MASTER_ADMIN_EMAIL },
    };

    if (searchQuery) {
      availableUsersWhere.OR = [
        { name: { contains: searchQuery, mode: 'insensitive' } },
        { email: { contains: searchQuery, mode: 'insensitive' } },
      ];
    }

    const eligibleUsers = await db.user.findMany({
      where: availableUsersWhere,
      take: 25,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        avatar: true,
        plan: true,
        createdAt: true,
      },
    });

    return ok({
      masterAdminEmail: MASTER_ADMIN_EMAIL,
      adminUsers: adminAccessRecords,
      eligibleUsers,
      modules: ALL_ADMIN_MODULES,
      actions: ALL_ADMIN_ACTIONS,
    });
  } catch (error: any) {
    console.error('[API /admin/access GET] Error:', error);
    return fail('Failed to fetch admin users and permissions.', 500);
  }
}

const grantAccessSchema = z.object({
  targetUserId: z.string().min(1, 'Target user ID is required'),
  notes: z.string().optional(),
  permissions: z.array(
    z.object({
      module: z.nativeEnum(AdminModule),
      actions: z.array(z.nativeEnum(AdminAction)),
    })
  ).min(1, 'At least one module permission must be configured'),
});

/**
 * POST /api/admin/access
 * Grants admin panel access to a user and sets their granular permissions.
 */
export async function POST(req: NextRequest) {
  const masterCheck = await requireMasterAdminAuth();
  if ('error' in masterCheck) return masterCheck.error;

  let body: any = {};
  try {
    body = await req.json();
  } catch {
    return fail('Invalid JSON payload.', 400);
  }

  const parsed = grantAccessSchema.safeParse(body);
  if (!parsed.success) {
    const errorMsg = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', ');
    return fail(`Validation error: ${errorMsg}`, 400);
  }

  const { targetUserId, notes, permissions } = parsed.data;

  // 1. Verify target user exists
  const targetUser = await db.user.findUnique({
    where: { id: targetUserId },
    select: { id: true, email: true, name: true },
  });

  if (!targetUser) {
    return fail('Target user not found.', 404);
  }

  if (targetUser.email.toLowerCase() === MASTER_ADMIN_EMAIL) {
    return fail('Master Administrator already has permanent full access.', 400);
  }

  try {
    // 2. Mark user as isAdminPanelUser
    await db.user.update({
      where: { id: targetUserId },
      data: { isAdminPanelUser: true },
    });

    // 3. Upsert AdminPanelAccess record
    const accessRecord = await db.adminPanelAccess.upsert({
      where: { userId: targetUserId },
      update: {
        grantedBy: masterCheck.userId,
        grantedByEmail: masterCheck.email,
        isActive: true,
        notes: notes || null,
        updatedAt: new Date(),
      },
      create: {
        userId: targetUserId,
        grantedBy: masterCheck.userId,
        grantedByEmail: masterCheck.email,
        isActive: true,
        notes: notes || null,
      },
    });

    // 4. Reset & populate permissions
    await db.adminPermission.deleteMany({
      where: { accessId: accessRecord.id },
    });

    const permissionRows: { accessId: string; module: AdminModule; action: AdminAction }[] = [];
    for (const group of permissions) {
      // Security safeguard: non-master cannot be granted ACCESS_MGMT
      if (group.module === AdminModule.ACCESS_MGMT) {
        continue;
      }
      for (const action of group.actions) {
        permissionRows.push({
          accessId: accessRecord.id,
          module: group.module,
          action,
        });
      }
    }

    if (permissionRows.length > 0) {
      await db.adminPermission.createMany({
        data: permissionRows,
        skipDuplicates: true,
      });
    }

    // 5. Audit Log
    await db.auditLog.create({
      data: {
        userId: masterCheck.userId,
        action: 'GRANT_ADMIN_ACCESS',
        entity: 'AdminPanelAccess',
        entityId: targetUserId,
        metadata: JSON.stringify({
          targetUserEmail: targetUser.email,
          permissionsCount: permissionRows.length,
          grantedBy: masterCheck.email,
          timestamp: new Date().toISOString(),
        }),
      },
    }).catch(() => null);

    // Dispatch automated email notification to target user
    sendAdminAccessEmail({
      email: targetUser.email,
      name: targetUser.name,
      action: 'GRANT',
      grantedByEmail: masterCheck.email,
      modules: permissions.map((p) => p.module),
      notes: notes || null,
    }).catch(() => null);

    return ok({
      success: true,
      userId: targetUserId,
      accessId: accessRecord.id,
      assignedPermissionsCount: permissionRows.length,
    }, `Admin panel access successfully granted to ${targetUser.email}`);
  } catch (error: any) {
    console.error('[API /admin/access POST] Error:', error);
    return fail('Failed to grant admin access: ' + (error.message || 'Server error'), 500);
  }
}

/**
 * PATCH /api/admin/access
 * Updates an admin user's status (isActive toggle) or edits their permissions.
 */
export async function PATCH(req: NextRequest) {
  const masterCheck = await requireMasterAdminAuth();
  if ('error' in masterCheck) return masterCheck.error;

  let body: any = {};
  try {
    body = await req.json();
  } catch {
    return fail('Invalid JSON body.', 400);
  }

  const { targetUserId, isActive, notes, permissions } = body;
  if (!targetUserId || typeof targetUserId !== 'string') {
    return fail('targetUserId is required.', 400);
  }

  const existingAccess = await db.adminPanelAccess.findUnique({
    where: { userId: targetUserId },
    include: { user: { select: { email: true, name: true } } },
  });

  if (!existingAccess) {
    return fail('No administrative access record found for this user.', 404);
  }

  try {
    const updateData: any = {};
    if (typeof isActive === 'boolean') {
      updateData.isActive = isActive;
    }
    if (typeof notes === 'string') {
      updateData.notes = notes;
    }

    const updated = await db.adminPanelAccess.update({
      where: { userId: targetUserId },
      data: updateData,
    });

    // If new permissions array provided, update them
    if (Array.isArray(permissions)) {
      await db.adminPermission.deleteMany({
        where: { accessId: existingAccess.id },
      });

      const permissionRows: { accessId: string; module: AdminModule; action: AdminAction }[] = [];
      for (const group of permissions) {
        if (group.module === AdminModule.ACCESS_MGMT) continue;
        if (Array.isArray(group.actions)) {
          for (const action of group.actions) {
            permissionRows.push({
              accessId: existingAccess.id,
              module: group.module,
              action,
            });
          }
        }
      }

      if (permissionRows.length > 0) {
        await db.adminPermission.createMany({
          data: permissionRows,
          skipDuplicates: true,
        });
      }
    }

    // Audit log
    await db.auditLog.create({
      data: {
        userId: masterCheck.userId,
        action: 'UPDATE_ADMIN_ACCESS',
        entity: 'AdminPanelAccess',
        entityId: targetUserId,
        metadata: JSON.stringify({
          updatedFields: Object.keys(updateData),
          isActive: updated.isActive,
          grantedBy: masterCheck.email,
          timestamp: new Date().toISOString(),
        }),
      },
    }).catch(() => null);

    // Dispatch automated email notification to target user
    if (existingAccess.user?.email) {
      sendAdminAccessEmail({
        email: existingAccess.user.email,
        name: existingAccess.user.name,
        action: 'UPDATE',
        grantedByEmail: masterCheck.email,
        modules: Array.isArray(permissions) ? permissions.map((p: any) => p.module) : [],
        notes: typeof notes === 'string' ? notes : null,
      }).catch(() => null);
    }

    return ok(updated, 'Admin permissions updated successfully.');
  } catch (error: any) {
    console.error('[API /admin/access PATCH] Error:', error);
    return fail('Failed to update admin permissions.', 500);
  }
}

/**
 * DELETE /api/admin/access?userId=...
 * Completely revokes admin panel access from a user.
 */
export async function DELETE(req: NextRequest) {
  const masterCheck = await requireMasterAdminAuth();
  if ('error' in masterCheck) return masterCheck.error;

  const { searchParams } = new URL(req.url);
  const targetUserId = searchParams.get('userId');

  if (!targetUserId) {
    return fail('targetUserId query parameter is required.', 400);
  }

  try {
    const access = await db.adminPanelAccess.findUnique({
      where: { userId: targetUserId },
      include: { user: { select: { email: true, name: true } } },
    });

    if (!access) {
      return fail('No admin access record found for this user.', 404);
    }

    // Delete permissions and access
    await db.adminPermission.deleteMany({
      where: { accessId: access.id },
    });

    await db.adminPanelAccess.delete({
      where: { userId: targetUserId },
    });

    // Remove user flag
    await db.user.update({
      where: { id: targetUserId },
      data: { isAdminPanelUser: false },
    });

    // Audit log
    await db.auditLog.create({
      data: {
        userId: masterCheck.userId,
        action: 'REVOKE_ADMIN_ACCESS',
        entity: 'AdminPanelAccess',
        entityId: targetUserId,
        metadata: JSON.stringify({
          targetUserEmail: access.user?.email,
          revokedBy: masterCheck.email,
          timestamp: new Date().toISOString(),
        }),
      },
    }).catch(() => null);

    // Dispatch automated revocation email to user
    if (access.user?.email) {
      sendAdminAccessEmail({
        email: access.user.email,
        name: access.user.name,
        action: 'REVOKE',
        grantedByEmail: masterCheck.email,
      }).catch(() => null);
    }

    return ok({ revoked: true, userId: targetUserId }, 'Admin panel access successfully revoked.');
  } catch (error: any) {
    console.error('[API /admin/access DELETE] Error:', error);
    return fail('Failed to revoke admin access.', 500);
  }
}
