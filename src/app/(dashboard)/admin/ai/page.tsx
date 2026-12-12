import { getCurrentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { AdminAIManager } from '@/components/admin/admin-ai-manager';
import { ensurePlatformDefaultsSeeded } from '@/lib/admin/seed-platform';

export default async function AdminAIPage() {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) {
    redirect('/dashboard');
  }

  // Ensure default AI configs are populated
  await ensurePlatformDefaultsSeeded();

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [todayAgg, totalAgg, configs, recentLogs] = await Promise.all([
    db.aIUsageLog.aggregate({
      where: { createdAt: { gte: todayStart } },
      _count: { id: true },
      _sum: { totalTokens: true, estimatedCostInr: true },
    }),
    db.aIUsageLog.aggregate({
      where: { createdAt: { gte: thirtyDaysAgo } },
      _count: { id: true },
      _sum: { totalTokens: true, estimatedCostInr: true },
    }),
    db.aIFeatureConfig.findMany({
      orderBy: { createdAt: 'asc' },
    }),
    db.aIUsageLog.findMany({
      where: { createdAt: { gte: thirtyDaysAgo } },
      take: 500,
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  const cachedCount = recentLogs.filter((l) => l.cached).length;
  const cacheHitRate = recentLogs.length > 0 ? Math.round((cachedCount / recentLogs.length) * 100) : 0;

  // Feature stats
  const featureStats: Record<string, { calls: number; tokens: number; cost: number; latencyTotal: number }> = {};
  for (const log of recentLogs) {
    if (!featureStats[log.featureKey]) {
      featureStats[log.featureKey] = { calls: 0, tokens: 0, cost: 0, latencyTotal: 0 };
    }
    featureStats[log.featureKey].calls += 1;
    featureStats[log.featureKey].tokens += log.totalTokens;
    featureStats[log.featureKey].cost += log.estimatedCostInr;
    featureStats[log.featureKey].latencyTotal += log.latencyMs;
  }

  // Provider stats
  const providerStats: Record<string, { calls: number; tokens: number; cost: number }> = {};
  for (const log of recentLogs) {
    const p = log.provider || 'Unknown';
    if (!providerStats[p]) {
      providerStats[p] = { calls: 0, tokens: 0, cost: 0 };
    }
    providerStats[p].calls += 1;
    providerStats[p].tokens += log.totalTokens;
    providerStats[p].cost += log.estimatedCostInr;
  }

  // Top users
  const userStats: Record<string, { email: string; calls: number; tokens: number; cost: number }> = {};
  for (const log of recentLogs) {
    if (!userStats[log.userId]) {
      userStats[log.userId] = { email: log.userEmail || log.userId, calls: 0, tokens: 0, cost: 0 };
    }
    userStats[log.userId].calls += 1;
    userStats[log.userId].tokens += log.totalTokens;
    userStats[log.userId].cost += log.estimatedCostInr;
  }

  const topUsers = Object.entries(userStats)
    .map(([userId, stats]) => ({ userId, ...stats }))
    .sort((a, b) => b.tokens - a.tokens)
    .slice(0, 10);

  return (
    <div className='pb-8'>
      <AdminAIManager
        initialMetrics={{
          todayCalls: todayAgg._count.id || 0,
          todayTokens: todayAgg._sum.totalTokens || 0,
          todayCostInr: Number((todayAgg._sum.estimatedCostInr || 0).toFixed(2)),
          monthCalls: totalAgg._count.id || 0,
          monthTokens: totalAgg._sum.totalTokens || 0,
          monthCostInr: Number((totalAgg._sum.estimatedCostInr || 0).toFixed(2)),
          cacheHitRate,
        }}
        initialConfigs={configs as any}
        initialFeatureStats={featureStats}
        initialProviderStats={providerStats}
        initialTopUsers={topUsers}
      />
    </div>
  );
}
