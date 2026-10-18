import { z } from 'zod';
import { db } from '@/lib/db';
import { calcEmergencyFund, toMonthly } from '@/lib/calculators';
import { fail, ok, requireUserId, requireWritableUserId, validateJson } from '@/lib/api/responses';

const updateSchema = z.object({
  currentAmount: z.number().nonnegative(),
  targetAmount: z.number().positive().optional(),
  monthlyAlloc: z.number().nonnegative().optional(),
  instrument: z.string().optional(),
});

async function getRecommendation(userId: string) {
  const [user, expenses] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { occupation: true } }),
    db.expense.findMany({ where: { userId, isActive: true } }),
  ]);
  const monthlyExpenses = expenses.reduce((sum, item) => sum + toMonthly(item.amount, item.frequency), 0);
  return calcEmergencyFund(monthlyExpenses, user?.occupation || 'SALARY');
}

export async function GET() {
  const auth = await requireUserId();
  if ('error' in auth) return auth.error;
  const recommendation = await getRecommendation(auth.userId);
  const fund = await db.emergencyFund.findUnique({ where: { userId: auth.userId } });
  return ok({ fund, recommendation });
}

export async function PATCH(request: Request) {
  const auth = await requireWritableUserId();
  if ('error' in auth) return auth.error;
  try {
    const body = await validateJson(request, updateSchema);
    const existing = await db.emergencyFund.findUnique({ where: { userId: auth.userId } });
    const targetAmount = body.targetAmount ?? existing?.targetAmount ?? (await getRecommendation(auth.userId)).target;
    const monthlyBase = targetAmount > 0 ? targetAmount / 6 : 0;
    const monthsCovered = monthlyBase > 0 ? body.currentAmount / monthlyBase : 0;
    const status = body.currentAmount >= targetAmount && targetAmount > 0 ? 'COMPLETE' : 'BUILDING';

    const fund = await db.emergencyFund.upsert({
      where: { userId: auth.userId },
      create: {
        userId: auth.userId,
        targetAmount,
        currentAmount: body.currentAmount,
        monthlyAlloc: body.monthlyAlloc || 0,
        instrument: body.instrument || 'Liquid Mutual Fund',
        monthsCovered,
        status,
      },
      update: {
        targetAmount,
        currentAmount: body.currentAmount,
        monthlyAlloc: body.monthlyAlloc ?? existing?.monthlyAlloc ?? 0,
        instrument: body.instrument ?? existing?.instrument ?? 'Liquid Mutual Fund',
        monthsCovered,
        status,
      },
    });
    return ok(fund, 'Emergency fund updated');
  } catch (error) { return fail(error, 400); }
}
