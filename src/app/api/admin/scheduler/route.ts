import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdminPermission, AdminModule, AdminAction } from '@/lib/admin/permissions';
import { ok, fail } from '@/lib/api/responses';
import { executeScheduledTask } from '@/lib/admin/task-runner';

export async function GET() {
  const perm = await requireAdminPermission(AdminModule.SCHEDULER, AdminAction.VIEW);
  if ('error' in perm) return perm.error;

  try {
    const tasks = await db.scheduledTask.findMany({
      orderBy: { createdAt: 'asc' },
      include: {
        history: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
    });

    return ok({ tasks });
  } catch (err: any) {
    return fail(err.message || 'Failed to fetch scheduled tasks', 500);
  }
}

export async function POST(request: Request) {
  const perm = await requireAdminPermission(AdminModule.SCHEDULER, AdminAction.EDIT);
  if ('error' in perm) return perm.error;

  try {
    const body = await request.json();
    const { action, taskKey, isEnabled, cronExpression } = body;

    if (!taskKey) {
      return fail('Task key is required', 400);
    }

    if (action === 'RUN') {
      const runResult = await executeScheduledTask(taskKey, 'ADMIN_MANUAL');
      return ok(runResult);
    }

    if (action === 'TOGGLE') {
      const updated = await db.scheduledTask.update({
        where: { key: taskKey },
        data: { isEnabled: Boolean(isEnabled) },
      });
      return ok({ task: updated });
    }

    if (action === 'UPDATE_CRON') {
      if (!cronExpression || typeof cronExpression !== 'string') {
        return fail('Valid cron expression is required', 400);
      }
      const updated = await db.scheduledTask.update({
        where: { key: taskKey },
        data: { cronExpression: cronExpression.trim() },
      });
      return ok({ task: updated });
    }

    return fail('Invalid action. Must be RUN, TOGGLE, or UPDATE_CRON', 400);
  } catch (err: any) {
    return fail(err.message || 'Failed to execute task operation', 500);
  }
}
