import { requireAdminPermission } from '@/lib/admin/permissions';
import { AdminModule, AdminAction } from '@prisma/client';
import { db } from '@/lib/db';
import { invalidateUseCasesCache } from '@/lib/credits/config';
import { ok, fail, readJson } from '@/lib/api/responses';
import { z } from 'zod';

const updateUseCaseSchema = z.object({
  creditCost: z.coerce.number().min(0).max(100),
  isActive: z.boolean().optional(),
  label: z.string().optional(),
  description: z.string().optional(),
});

export async function PATCH(
  request: Request,
  props: { params: Promise<{ key: string }> }
) {
  const auth = await requireAdminPermission(AdminModule.CREDIT_SYSTEM, AdminAction.EDIT);
  if ('error' in auth) return auth.error;

  const { key } = await props.params;

  try {
    const body = await readJson(request);
    const parsed = updateUseCaseSchema.safeParse(body);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message || 'Invalid parameters', 400);
    }

    const updated = await db.creditUseCase.update({
      where: { key },
      data: {
        creditCost: parsed.data.creditCost,
        ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
        ...(parsed.data.label ? { label: parsed.data.label } : {}),
        ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
        updatedBy: auth.email,
      },
    });

    await invalidateUseCasesCache();

    return ok(updated);
  } catch (error: any) {
    return fail(error.message || 'Failed to update use case configuration', 500);
  }
}
