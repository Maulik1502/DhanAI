import { requireAdminPermission } from '@/lib/admin/permissions';
import { AdminModule, AdminAction } from '@prisma/client';
import { db } from '@/lib/db';
import { ok, fail, readJson } from '@/lib/api/responses';
import { z } from 'zod';

const updateGroupSchema = z.object({
  name: z.string().min(2).optional(),
  description: z.string().nullable().optional(),
});

export async function PATCH(
  request: Request,
  props: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminPermission(AdminModule.CREDIT_SYSTEM, AdminAction.EDIT);
  if ('error' in auth) return auth.error;

  const { id } = await props.params;

  try {
    const body = await readJson(request);
    const parsed = updateGroupSchema.safeParse(body);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message || 'Invalid parameters', 400);
    }

    const updated = await db.creditGroup.update({
      where: { id },
      data: {
        ...(parsed.data.name ? { name: parsed.data.name.trim() } : {}),
        ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
      },
    });

    return ok(updated);
  } catch (error: any) {
    return fail(error.message || 'Failed to update credit group', 500);
  }
}

export async function DELETE(
  request: Request,
  props: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminPermission(AdminModule.CREDIT_SYSTEM, AdminAction.DELETE);
  if ('error' in auth) return auth.error;

  const { id } = await props.params;

  try {
    await db.creditGroup.delete({
      where: { id },
    });
    return ok({ message: 'Credit group deleted successfully' });
  } catch (error: any) {
    return fail(error.message || 'Failed to delete credit group', 500);
  }
}
