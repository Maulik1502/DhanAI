import { requireUserId, ok, fail } from '@/lib/api/responses';
import { db } from '@/lib/db';
import { getUserCreditInfo } from '@/lib/credits/engine';
import { getAllUseCases } from '@/lib/credits/config';

export async function GET() {
  const auth = await requireUserId();
  if ('error' in auth) return auth.error;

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
