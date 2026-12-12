import { db } from '@/lib/db';
import { ok, fail, requireWritableUserId } from '@/lib/api/responses';

/**
 * POST /api/user/reset-data
 * Clears all financial records for the authenticated user (Incomes, Expenses,
 * Bank Accounts, Goals, Investments, Emergency Fund, Insurance, Tax Profile,
 * Corpus, Alerts, and Chat History) while preserving their account, plan,
 * credits, and admin permissions so they can start fresh.
 */
export async function POST() {
  const auth = await requireWritableUserId();
  if ('error' in auth) return auth.error;

  const userId = auth.userId;

  try {
    await db.$transaction([
      db.income.deleteMany({ where: { userId } }),
      db.expense.deleteMany({ where: { userId } }),
      db.investment.deleteMany({ where: { userId } }),
      db.goal.deleteMany({ where: { userId } }),
      db.bankAccount.deleteMany({ where: { userId } }),
      db.emergencyFund.deleteMany({ where: { userId } }),
      db.insurance.deleteMany({ where: { userId } }),
      db.taxProfile.deleteMany({ where: { userId } }),
      db.corpus.deleteMany({ where: { userId } }),
      db.alert.deleteMany({ where: { userId } }),
      db.chatMessage.deleteMany({ where: { userId } }),
    ]);

    try {
      const { invalidateUser } = await import('@/lib/redis');
      await invalidateUser(userId);
    } catch {}

    return ok({ cleared: true }, 'All financial data cleared. You are starting fresh.');
  } catch (error: any) {
    console.error('[ResetData] Failed to clear user financial data:', error);
    return fail(error?.message || 'Failed to clear financial data', 500);
  }
}
