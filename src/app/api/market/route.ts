import { db } from '@/lib/db';
import { ok } from '@/lib/api/responses';
import { getOrRefreshMarketSnapshot } from '@/lib/market/market-service';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const type = url.searchParams.get('type');
  const refresh = url.searchParams.get('refresh') === 'true';

  if (type) {
    const marketData = await db.marketData.findMany({
      where: { type },
      orderBy: { updatedAt: 'desc' },
    });
    return ok(marketData);
  }

  // High-concurrency safe: Uses Redis distributed lock & L1/L2 caching
  const snapshot = await getOrRefreshMarketSnapshot(refresh);

  return new Response(JSON.stringify({ success: true, data: snapshot }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      // Edge cache header: cache for 15s at edge/CDN, stale-while-revalidate for 45s
      'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=45',
    },
  });
}
