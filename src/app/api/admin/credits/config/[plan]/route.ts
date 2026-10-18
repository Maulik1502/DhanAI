import { requireAdminPermission } from '@/lib/admin/permissions';
import { AdminModule, AdminAction, UserPlan } from '@prisma/client';
import { db } from '@/lib/db';
import { invalidatePlanConfigCache } from '@/lib/credits/config';
import { ok, fail, readJson } from '@/lib/api/responses';
import { z } from 'zod';

const updatePlanConfigSchema = z.object({
  signupBonus: z.coerce.number().min(0).max(1000),
  monthlyTopup: z.coerce.number().min(0).max(1000),
  maxBalance: z.coerce.number().min(1).max(5000),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  props: { params: Promise<{ plan: string }> }
) {
  const auth = await requireAdminPermission(AdminModule.CREDIT_SYSTEM, AdminAction.EDIT);
  if ('error' in auth) return auth.error;

  const { plan: rawPlan } = await props.params;
  const plan = rawPlan.toUpperCase() as UserPlan;

  if (!Object.values(UserPlan).includes(plan)) {
    return fail('Invalid plan tier specified', 400);
  }

  try {
    const body = await readJson(request);
    const parsed = updatePlanConfigSchema.safeParse(body);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message || 'Invalid parameters', 400);
    }

    const updated = await db.creditConfig.upsert({
      where: { plan },
      update: {
        signupBonus: parsed.data.signupBonus,
        monthlyTopup: parsed.data.monthlyTopup,
        maxBalance: parsed.data.maxBalance,
        ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
        updatedBy: auth.email,
      },
      create: {
        plan,
        signupBonus: parsed.data.signupBonus,
        monthlyTopup: parsed.data.monthlyTopup,
        maxBalance: parsed.data.maxBalance,
        isActive: parsed.data.isActive ?? true,
        updatedBy: auth.email,
      },
    });

    await invalidatePlanConfigCache();

    return ok(updated);
  } catch (error: any) {
    return fail(error.message || 'Failed to update plan credit config', 500);
  }
}
