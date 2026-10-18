import { requireAdminPermission } from '@/lib/admin/permissions';
import { AdminModule, AdminAction } from '@prisma/client';
import { db } from '@/lib/db';
import { ok, fail, readJson } from '@/lib/api/responses';
import { z } from 'zod';

export async function GET() {
  const auth = await requireAdminPermission(AdminModule.CREDIT_SYSTEM, AdminAction.VIEW);
  if ('error' in auth) return auth.error;

  try {
    const groups = await db.creditGroup.findMany({
      include: {
        _count: {
          select: { members: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const data = groups.map((g) => ({
      id: g.id,
      name: g.name,
      description: g.description,
      createdBy: g.createdBy,
      memberCount: g._count.members,
      createdAt: g.createdAt,
      updatedAt: g.updatedAt,
    }));

    return ok(data);
  } catch (error: any) {
    return fail(error.message || 'Failed to fetch credit groups', 500);
  }
}

const createGroupSchema = z.object({
  name: z.string().min(2, 'Group name must be at least 2 characters'),
  description: z.string().optional(),
});

export async function POST(request: Request) {
  const auth = await requireAdminPermission(AdminModule.CREDIT_SYSTEM, AdminAction.ADD);
  if ('error' in auth) return auth.error;

  try {
    const body = await readJson(request);
    const parsed = createGroupSchema.safeParse(body);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message || 'Invalid parameters', 400);
    }

    const existing = await db.creditGroup.findUnique({
      where: { name: parsed.data.name.trim() },
    });
    if (existing) {
      return fail('A credit group with this name already exists', 409);
    }

    const created = await db.creditGroup.create({
      data: {
        name: parsed.data.name.trim(),
        description: parsed.data.description?.trim() || null,
        createdBy: auth.email,
      },
    });

    return ok(created);
  } catch (error: any) {
    return fail(error.message || 'Failed to create credit group', 500);
  }
}
