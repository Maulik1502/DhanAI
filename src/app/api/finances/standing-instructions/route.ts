import { z } from 'zod';
import { db } from '@/lib/db';
import { ok, fail, requireUserId, requireWritableUserId, validateJson } from '@/lib/api/responses';
import {
  getStandingInstructions,
  getSiConfirmations,
  getPendingConfirmations,
  getUpcomingSiAlerts,
  getMoneyIntelligence,
  getSiSettings,
  saveSiSettings,
  confirmSiOccurrence,
  skipSiOccurrence,
  toggleSiActive,
  updateSiRule,
} from '@/lib/finances/si-engine';

export async function GET() {
  const auth = await requireUserId();
  if ('error' in auth) return auth.error;

  const [instructions, confirmations, pending, upcoming, intelligence, settings] =
    await Promise.all([
      getStandingInstructions(auth.userId),
      getSiConfirmations(auth.userId),
      getPendingConfirmations(auth.userId),
      getUpcomingSiAlerts(auth.userId),
      getMoneyIntelligence(auth.userId),
      getSiSettings(auth.userId),
    ]);

  return ok({
    instructions,
    confirmations,
    pending,
    upcoming: upcoming.alerts,
    reminderDays: upcoming.reminderDays,
    intelligence,
    settings,
  });
}

const actionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('CONFIRM'),
    siId: z.string().min(1),
    type: z.enum(['INCOME', 'EXPENSE', 'INVESTMENT']),
    actualAmount: z.number().positive().optional(),
    bankAccountId: z.string().nullable().optional(),
    cycleKey: z.string().optional(),
    note: z.string().optional(),
  }),
  z.object({
    action: z.literal('SKIP'),
    siId: z.string().min(1),
    cycleKey: z.string().optional(),
    note: z.string().optional(),
  }),
  z.object({
    action: z.literal('UPDATE_SETTINGS'),
    reminderDays: z.number().int().min(1).max(30),
  }),
  z.object({
    action: z.literal('TOGGLE_STATUS'),
    id: z.string().min(1),
    type: z.enum(['INCOME', 'EXPENSE', 'INVESTMENT']),
    isActive: z.boolean(),
  }),
  z.object({
    action: z.literal('UPDATE_RULE'),
    id: z.string().min(1),
    type: z.enum(['INCOME', 'EXPENSE', 'INVESTMENT']),
    name: z.string().min(1).optional(),
    amount: z.number().positive().optional(),
    dueDay: z.number().int().min(1).max(31).optional(),
    bankAccountId: z.string().nullable().optional(),
  }),
]);

export async function POST(request: Request) {
  const auth = await requireWritableUserId();
  if ('error' in auth) return auth.error;

  try {
    const body = await validateJson(request, actionSchema);

    switch (body.action) {
      case 'CONFIRM': {
        const result = await confirmSiOccurrence(auth.userId, {
          siId: body.siId,
          type: body.type,
          actualAmount: body.actualAmount,
          bankAccountId: body.bankAccountId,
          cycleKey: body.cycleKey,
          note: body.note,
        });
        return ok(result, 'Standing instruction confirmed and recorded');
      }

      case 'SKIP': {
        const result = await skipSiOccurrence(auth.userId, {
          siId: body.siId,
          cycleKey: body.cycleKey,
          note: body.note,
        });
        return ok(result, 'Occurrence skipped for this cycle');
      }

      case 'UPDATE_SETTINGS': {
        const updated = await saveSiSettings(auth.userId, {
          reminderDays: body.reminderDays,
        });
        return ok(updated, 'Reminder preferences saved');
      }

      case 'TOGGLE_STATUS': {
        await toggleSiActive(auth.userId, body.type, body.id, body.isActive);
        return ok({ id: body.id, isActive: body.isActive }, 'Status updated');
      }

      case 'UPDATE_RULE': {
        await updateSiRule(auth.userId, body.type, body.id, {
          name: body.name,
          amount: body.amount,
          dueDay: body.dueDay,
          bankAccountId: body.bankAccountId,
        });
        return ok({ id: body.id }, 'Standing instruction rule updated');
      }
    }
  } catch (err: any) {
    return fail(err.message || 'Failed to process request', 400);
  }
}

export async function DELETE(request: Request) {
  const auth = await requireWritableUserId();
  if ('error' in auth) return auth.error;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const type = searchParams.get('type') as 'INCOME' | 'EXPENSE' | 'INVESTMENT';

    if (!id || !type) {
      return fail('Missing id or type parameter', 400);
    }

    if (type === 'INCOME') {
      await db.income.deleteMany({ where: { id, userId: auth.userId } });
    } else if (type === 'EXPENSE') {
      await db.expense.deleteMany({ where: { id, userId: auth.userId } });
    } else if (type === 'INVESTMENT') {
      if (id.startsWith('goal-')) {
        await db.goal.updateMany({
          where: { id: id.replace(/^goal-/, ''), userId: auth.userId },
          data: { monthlySIP: 0, updatedAt: new Date() },
        });
      } else {
        const inv = await db.investment.findFirst({ where: { id, userId: auth.userId } });
        if (inv) {
          const cleanNote = (inv.note || '')
            .replace(/isSIP:(true|false)/gi, '')
            .replace(/sipAmount:\d+(?:\.\d+)?/gi, '')
            .replace(/sipDay:\d+/gi, '')
            .replace(/bankAccountId:[a-zA-Z0-9_-]+/gi, '')
            .trim();
          await db.investment.update({
            where: { id },
            data: { note: cleanNote || null, updatedAt: new Date() },
          });
        }
      }
    }

    return ok({ id }, 'Standing instruction removed');
  } catch (err: any) {
    return fail(err.message || 'Failed to remove standing instruction', 400);
  }
}
