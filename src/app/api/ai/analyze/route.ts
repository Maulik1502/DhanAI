import { db } from '@/lib/db';
import { buildFinancialAdvice, summarizeFinances } from '@/lib/ai/advisor';
import { ok, requireUserId } from '@/lib/api/responses';

export async function POST() {
  const auth = await requireUserId();
  if ('error' in auth) return auth.error;

  const user = await db.user.findUnique({ where: { id: auth.userId } });
  if (!user) {
    return Response.json({ success: false, error: 'User not found' }, { status: 404 });
  }

  // Credit Gate: Check and deduct credit for AI analysis
  const { checkAndDeductCredits } = await import('@/lib/credits/gate');
  const gate = await checkAndDeductCredits(auth.userId, user.plan, 'AI_ANALYZE');
  if (!gate.allowed) {
    return Response.json(
      {
        success: false,
        error: gate.reason,
        code: 'CREDITS_EXHAUSTED',
        balance: gate.balance,
        nextTopUpDate: gate.nextTopUpDate,
      },
      { status: 402 }
    );
  }

  const [incomes, expenses, goals] = await Promise.all([
    db.income.findMany({ where: { userId: auth.userId, isActive: true } }),
    db.expense.findMany({ where: { userId: auth.userId, isActive: true } }),
    db.goal.findMany({ where: { userId: auth.userId, status: 'ACTIVE' } }),
  ]);
  const snapshot = { user, incomes, expenses, goals };
  return ok({ summary: summarizeFinances(snapshot), advice: buildFinancialAdvice(snapshot) });
}


