import { requireAdminPermission } from '@/lib/admin/permissions';
import { AdminModule, AdminAction } from '@prisma/client';
import { adjustBalance } from '@/lib/credits/engine';
import { ok, fail, readJson } from '@/lib/api/responses';
import { z } from 'zod';

const adjustSchema = z.object({
  amount: z.coerce.number().int().refine((n) => n !== 0, 'Amount cannot be 0'),
  reason: z.string().min(3, 'A reason of at least 3 characters is required'),
});

export async function POST(
  request: Request,
  props: { params: Promise<{ userId: string }> }
) {
  const auth = await requireAdminPermission(AdminModule.CREDIT_SYSTEM, AdminAction.EDIT);
  if ('error' in auth) return auth.error;

  const { userId } = await props.params;

  try {
    const body = await readJson(request);
    const parsed = adjustSchema.safeParse(body);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message || 'Invalid parameters', 400);
    }

    const result = await adjustBalance(
      userId,
      parsed.data.amount,
      parsed.data.reason,
      auth.userId,
      auth.email
    );

    if (!result.success) {
      return fail(result.error || 'Failed to adjust credit balance', 500);
    }

    return ok(result);
  } catch (error: any) {
    return fail(error.message || 'Error executing manual credit adjustment', 500);
  }
}
