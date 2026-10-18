import { requireUserId } from '@/lib/api/responses';
import { getActiveMonetizationModulesForUser } from '@/lib/monetization/config';
import { ok, fail } from '@/lib/api/responses';

export async function GET() {
  const auth = await requireUserId();
  if ('error' in auth) {
    // If unauthenticated, return empty active modules
    return ok({ modules: [] });
  }

  try {
    const modules = await getActiveMonetizationModulesForUser(auth.userId);
    return ok({ modules });
  } catch (error: any) {
    console.error('[MonetizationActiveRoute] Error:', error);
    return fail(error.message || 'Failed to fetch active partner modules', 500);
  }
}
