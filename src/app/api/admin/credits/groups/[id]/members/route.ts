import { requireAdminPermission } from '@/lib/admin/permissions';
import { AdminModule, AdminAction } from '@prisma/client';
import { db } from '@/lib/db';
import { ok, fail, readJson } from '@/lib/api/responses';
import { z } from 'zod';

export async function GET(
  request: Request,
  props: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminPermission(AdminModule.CREDIT_SYSTEM, AdminAction.VIEW);
  if ('error' in auth) return auth.error;

  const { id } = await props.params;

  try {
    const members = await db.creditGroupMember.findMany({
      where: { groupId: id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            plan: true,
            avatar: true,
            creditBalance: {
              select: { balance: true },
            },
          },
        },
      },
      orderBy: { addedAt: 'desc' },
    });

    const data = members.map((m) => ({
      id: m.id,
      userId: m.userId,
      groupId: m.groupId,
      userName: m.user.name,
      userEmail: m.user.email,
      userPlan: m.user.plan,
      userAvatar: m.user.avatar,
      currentBalance: m.user.creditBalance?.balance ?? 0,
      addedBy: m.addedBy,
      addedAt: m.addedAt,
    }));

    return ok(data);
  } catch (error: any) {
    return fail(error.message || 'Failed to retrieve group members', 500);
  }
}

const addMembersSchema = z.object({
  userIds: z.array(z.string()).min(1, 'Please specify at least one user ID'),
});

export async function POST(
  request: Request,
  props: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminPermission(AdminModule.CREDIT_SYSTEM, AdminAction.EDIT);
  if ('error' in auth) return auth.error;

  const { id } = await props.params;

  try {
    const body = await readJson(request);
    const parsed = addMembersSchema.safeParse(body);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message || 'Invalid parameters', 400);
    }

    let addedCount = 0;
    for (const userId of parsed.data.userIds) {
      try {
        await db.creditGroupMember.upsert({
          where: {
            groupId_userId: { groupId: id, userId },
          },
          update: {},
          create: {
            groupId: id,
            userId,
            addedBy: auth.email,
          },
        });
        addedCount++;
      } catch {}
    }

    return ok({ message: `Successfully added ${addedCount} member(s) to group`, addedCount });
  } catch (error: any) {
    return fail(error.message || 'Failed to add members to group', 500);
  }
}

const removeMemberSchema = z.object({
  userId: z.string(),
});

export async function DELETE(
  request: Request,
  props: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminPermission(AdminModule.CREDIT_SYSTEM, AdminAction.DELETE);
  if ('error' in auth) return auth.error;

  const { id } = await props.params;

  try {
    const body = await readJson(request);
    const parsed = removeMemberSchema.safeParse(body);
    if (!parsed.success) {
      return fail('User ID is required to remove member', 400);
    }

    await db.creditGroupMember.deleteMany({
      where: {
        groupId: id,
        userId: parsed.data.userId,
      },
    });

    return ok({ message: 'Member removed from group successfully' });
  } catch (error: any) {
    return fail(error.message || 'Failed to remove member from group', 500);
  }
}
