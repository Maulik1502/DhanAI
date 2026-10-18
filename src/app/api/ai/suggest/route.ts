import { db } from '@/lib/db';
import { buildFinancialAdvice, buildTaxSuggestion } from '@/lib/ai/advisor';
import { ok, readJson, requireUserId } from '@/lib/api/responses';

export async function POST(request: Request) {
  const auth = await requireUserId();
  if ('error' in auth) return auth.error;

  const user = await db.user.findUnique({ where: { id: auth.userId } });
  if (!user) {
    return Response.json({ success: false, error: 'User not found' }, { status: 404 });
  }

  // Credit Gate: Check and deduct credit for AI suggest
  const { checkAndDeductCredits } = await import('@/lib/credits/gate');
  const gate = await checkAndDeductCredits(auth.userId, user.plan, 'AI_SUGGEST');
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

  const body = await readJson<{ type?: string; grossIncome?: number; deductions?: Record<string, number> }>(request);
  if (body.type === 'tax') {
    return ok(buildTaxSuggestion(body.grossIncome || 0, body.deductions || {}));
  }

  const [incomes, expenses, goals] = await Promise.all([
    db.income.findMany({ where: { userId: auth.userId, isActive: true } }),
    db.expense.findMany({ where: { userId: auth.userId, isActive: true } }),
    db.goal.findMany({ where: { userId: auth.userId, status: 'ACTIVE' } }),
  ]);
  return ok({ suggestion: buildFinancialAdvice({ user, incomes, expenses, goals }) });
}


