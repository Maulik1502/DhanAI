import { z } from 'zod';
import { db } from '@/lib/db';
import { fail, ok, requireUserId, requireWritableUserId, validateJson } from '@/lib/api/responses';
import { generateUserAlerts } from '@/lib/alerts/engine';

const patchSchema = z.object({
  id: z.string().optional(),
  read: z.boolean().optional(),
  markAllRead: z.boolean().default(false),
});

const deleteSchema = z.object({
  id: z.string().optional(),
  clearAllRead: z.boolean().default(false),
});

export async function GET(request: Request) {
  const auth = await requireUserId();
  if ('error' in auth) return auth.error;

  const url = new URL(request.url);
  const unreadOnly = url.searchParams.get('unread') === 'true';
  const page = Math.max(1, Number(url.searchParams.get('page') || 1));
  const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get('pageSize') || 50)));

  // Periodically generate dynamic alerts for this user (background)
  generateUserAlerts(auth.userId).catch(() => {});

  const where = { userId: auth.userId, ...(unreadOnly ? { read: false } : {}) };
  const [alerts, total, unread] = await Promise.all([
    db.alert.findMany({
      where,
      orderBy: [{ read: 'asc' }, { createdAt: 'desc' }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    db.alert.count({ where }),
    db.alert.count({ where: { userId: auth.userId, read: false } }),
  ]);

  return ok({ alerts, page, pageSize, total, unread });
}

export async function PATCH(request: Request) {
  const auth = await requireUserId();
  if ('error' in auth) return auth.error;

  try {
    const body = await validateJson(request, patchSchema);

    if (body.markAllRead) {
      await db.alert.updateMany({
        where: { userId: auth.userId },
        data: { read: true },
      });
      const unread = await db.alert.count({ where: { userId: auth.userId, read: false } });
      return ok({ allRead: true, unread });
    }

    if (!body.id) {
      return fail('Alert id is required unless markAllRead is true', 400);
    }

    const readState = body.read !== undefined ? body.read : true;
    const updated = await db.alert.updateMany({
      where: { id: body.id, userId: auth.userId },
      data: { read: readState },
    });

    if (!updated.count) return fail('Alert not found', 404);

    const unread = await db.alert.count({ where: { userId: auth.userId, read: false } });
    return ok({ id: body.id, read: readState, unread });
  } catch (error) {
    return fail(error, 400);
  }
}

export async function DELETE(request: Request) {
  const auth = await requireWritableUserId();
  if ('error' in auth) return auth.error;

  try {
    const url = new URL(request.url);
    const paramId = url.searchParams.get('id');
    const paramClearAllRead = url.searchParams.get('clearAllRead') === 'true';

    let id = paramId || undefined;
    let clearAllRead = paramClearAllRead;

    // Check body if query params not provided
    if (!id && !clearAllRead) {
      const body = await request.json().catch(() => ({}));
      if (body.id) id = body.id;
      if (body.clearAllRead) clearAllRead = true;
    }

    if (clearAllRead) {
      const deleted = await db.alert.deleteMany({
        where: { userId: auth.userId, read: true },
      });
      const unread = await db.alert.count({ where: { userId: auth.userId, read: false } });
      return ok({ cleared: deleted.count, unread });
    }

    if (!id) {
      return fail('Alert id or clearAllRead is required', 400);
    }

    const deleted = await db.alert.deleteMany({
      where: { id, userId: auth.userId },
    });

    if (!deleted.count) return fail('Alert not found', 404);

    const unread = await db.alert.count({ where: { userId: auth.userId, read: false } });
    return ok({ id, deleted: true, unread });
  } catch (error) {
    return fail(error, 400);
  }
}
