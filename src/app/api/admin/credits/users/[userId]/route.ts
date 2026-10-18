import { requireAdminPermission } from '@/lib/admin/permissions';
import { AdminModule, AdminAction } from '@prisma/client';
import { db } from '@/lib/db';
import { getUserCreditInfo } from '@/lib/credits/engine';
import { ok, fail, readJson } from '@/lib/api/responses';
import { z } from 'zod';

export async function GET(
  request: Request,
  props: { params: Promise<{ userId: string }> }
) {
  const auth = await requireAdminPermission(AdminModule.CREDIT_SYSTEM, AdminAction.VIEW);
  if ('error' in auth) return auth.error;

  const { userId } = await props.params;

  try {
    const user = await db.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        plan: true,
        avatar: true,
        creditOverride: true,
      },
    });

    if (!user) return fail('User not found', 404);

    const [creditInfo, transactions] = await Promise.all([
      getUserCreditInfo(userId, user.plan),
      db.creditTransaction.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
    ]);

    return ok({
      user,
      creditInfo,
      transactions,
    });
  } catch (error: any) {
    return fail(error.message || 'Failed to retrieve user credit details', 500);
  }
}

const overrideSchema = z.object({
  maxBalance: z.number().nullable().optional(),
  notes: z.string().nullable().optional(),
});

export async function PATCH(
  request: Request,
  props: { params: Promise<{ userId: string }> }
) {
  const auth = await requireAdminPermission(AdminModule.CREDIT_SYSTEM, AdminAction.EDIT);
  if ('error' in auth) return auth.error;

  const { userId } = await props.params;

  try {
    const body = await readJson(request);
    const parsed = overrideSchema.safeParse(body);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message || 'Invalid parameters', 400);
    }

    if (parsed.data.maxBalance === null || parsed.data.maxBalance === undefined) {
      // Clear override if null
      await db.userCreditOverride.deleteMany({
        where: { userId },
      });
      return ok({ message: 'User credit override removed successfully' });
    }

    const updated = await db.userCreditOverride.upsert({
      where: { userId },
      update: {
        maxBalance: parsed.data.maxBalance,
        notes: parsed.data.notes,
        grantedBy: auth.email,
      },
      create: {
        userId,
        maxBalance: parsed.data.maxBalance,
        notes: parsed.data.notes,
        grantedBy: auth.email,
      },
    });

    return ok(updated);
  } catch (error: any) {
    return fail(error.message || 'Failed to update user credit override', 500);
  }
}
