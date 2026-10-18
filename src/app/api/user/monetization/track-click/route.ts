import { requireUserId } from '@/lib/api/responses';
import { db } from '@/lib/db';
import { recordPartnerClick } from '@/lib/monetization/config';
import { ok, fail } from '@/lib/api/responses';

export async function POST(request: Request) {
  const auth = await requireUserId();
  if ('error' in auth) return auth.error;

  try {
    const body = await request.json().catch(() => ({}));
    const { moduleKey, productName, productId, userFinancialContext } = body;

    if (!moduleKey) {
      return fail('moduleKey is required', 400);
    }

    // Look up module config to get the partner URL and payout info
    const config = await db.monetizationModuleConfig.findUnique({
      where: { key: moduleKey },
    });

    const user = await db.user.findUnique({
      where: { id: auth.userId },
      select: { email: true, name: true },
    });

    const targetUrl = config?.partnerUrl || '/dashboard';
    const partnerName = config?.partnerName || 'DhanAI Partner';
    const estimatedPayout = config?.payoutInfo || null;

    const ipAddress = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || null;
    const userAgent = request.headers.get('user-agent') || null;

    // Async fire-and-forget record
    recordPartnerClick({
      userId: auth.userId,
      userEmail: user?.email,
      userName: user?.name,
      moduleKey,
      partnerName,
      productName: productName || config?.label || moduleKey,
      productId: productId || null,
      targetUrl,
      estimatedPayout,
      userFinancialContext: userFinancialContext ? JSON.stringify(userFinancialContext) : null,
      ipAddress,
      userAgent,
    });

    return ok({ redirectUrl: targetUrl });
  } catch (error: any) {
    console.error('[TrackClickRoute] Error:', error);
    return fail(error.message || 'Failed to track partner click', 500);
  }
}
