import { requireUserId, ok, fail } from '@/lib/api/responses';
import { db } from '@/lib/db';
import { getUserCreditInfo } from '@/lib/credits/engine';
import { getAllUseCases } from '@/lib/credits/config';
import { isDemoUser } from '@/lib/demo-data';

export async function GET() {
  const auth = await requireUserId();
  if ('error' in auth) return auth.error;

  if (isDemoUser(auth.userId)) {
    return ok({
      balance: 10,
      maxBalance: 10,
      plan: 'FREE',
      lifetimeEarned: 10,
      lifetimeUsed: 0,
      lastMonthlyTopUp: null,
      hasOverride: false,
      useCases: [
        { key: 'AI_CHAT', label: 'AI Financial Advisor Chat', creditCost: 1, isActive: true },
        { key: 'AI_ANALYZE', label: 'Financial Health Analysis', creditCost: 1, isActive: true },
        { key: 'AI_SUGGEST', label: 'AI Smart Suggestions', creditCost: 1, isActive: true },
        { key: 'INSURANCE_COPILOT', label: 'Insurance Co-Pilot Advisor', creditCost: 1, isActive: true },
      ],
      nextTopUpDate: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    });
  }

  try {
    const user = await db.user.findUnique({
      where: { id: auth.userId },
      select: { plan: true },
    });

    const [info, useCases] = await Promise.all([
      getUserCreditInfo(auth.userId, user?.plan || 'FREE'),
      getAllUseCases(),
    ]);

    const now = new Date();
    const nextTopUpDate = new Date(now.getFullYear(), now.getMonth() + 1, 1).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

    return ok({
      ...info,
      useCases,
      nextTopUpDate,
    });
  } catch (error: any) {
    return fail(error.message || 'Failed to fetch credit information', 500);
  }
}
