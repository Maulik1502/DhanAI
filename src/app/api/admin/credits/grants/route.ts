import { requireAdminPermission } from '@/lib/admin/permissions';
import { AdminModule, AdminAction, BonusTargetType } from '@prisma/client';
import { db } from '@/lib/db';
import { applyBonusGrant } from '@/lib/credits/engine';
import { ok, fail, readJson } from '@/lib/api/responses';
import { z } from 'zod';

export async function GET() {
  const auth = await requireAdminPermission(AdminModule.CREDIT_SYSTEM, AdminAction.VIEW);
  if ('error' in auth) return auth.error;

  try {
    const grants = await db.creditBonusGrant.findMany({
      include: {
        group: {
          select: { id: true, name: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return ok(grants);
  } catch (error: any) {
    return fail(error.message || 'Failed to fetch bonus grants', 500);
  }
}

const createGrantSchema = z.object({
  targetType: z.enum(['USER', 'GROUP']),
  targetUserId: z.string().optional(),
  targetGroupId: z.string().optional(),
  amount: z.coerce.number().int().min(1, 'Amount must be at least 1 credit'),
  reason: z.string().min(3, 'A reason of at least 3 characters is required'),
});

export async function POST(request: Request) {
  const auth = await requireAdminPermission(AdminModule.CREDIT_SYSTEM, AdminAction.ADD);
  if ('error' in auth) return auth.error;

  try {
    const body = await readJson(request);
    const parsed = createGrantSchema.safeParse(body);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message || 'Invalid parameters', 400);
    }

    if (parsed.data.targetType === 'USER' && !parsed.data.targetUserId) {
      return fail('Please select a target user for the bonus grant', 400);
    }

    if (parsed.data.targetType === 'GROUP' && !parsed.data.targetGroupId) {
      return fail('Please select a target group for the bonus grant', 400);
    }

    // 1. Create the grant record
    const grant = await db.creditBonusGrant.create({
      data: {
        targetType: parsed.data.targetType as BonusTargetType,
        targetUserId: parsed.data.targetType === 'USER' ? parsed.data.targetUserId : null,
        targetGroupId: parsed.data.targetType === 'GROUP' ? parsed.data.targetGroupId : null,
        amount: parsed.data.amount,
        reason: parsed.data.reason.trim(),
        grantedBy: auth.userId,
        grantedByEmail: auth.email,
      },
    });

    // 2. Apply it immediately
    const applyResult = await applyBonusGrant(grant.id);
    if (!applyResult.success) {
      return fail(applyResult.error || 'Grant created but could not be applied', 500);
    }

    return ok({
      grant,
      recipientCount: applyResult.recipientCount,
      message: `Bonus grant applied to ${applyResult.recipientCount} user(s) successfully`,
    });
  } catch (error: any) {
    return fail(error.message || 'Failed to create and apply bonus grant', 500);
  }
}
