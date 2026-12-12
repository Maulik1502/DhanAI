import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdminPermission, AdminModule, AdminAction } from '@/lib/admin/permissions';
import { ok, fail } from '@/lib/api/responses';

export async function GET() {
  const perm = await requireAdminPermission(AdminModule.AI_ENGINE, AdminAction.VIEW);
  if ('error' in perm) return perm.error;

  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    // 1. Overall stats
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

    // Compute cache hit rate
    const cachedCount = recentLogs.filter((l) => l.cached).length;
    const cacheHitRate = recentLogs.length > 0 ? Math.round((cachedCount / recentLogs.length) * 100) : 0;

    // 2. Feature breakdown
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

    // 3. Provider breakdown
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

    // 4. Top users by consumption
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

    return ok({
      metrics: {
        todayCalls: todayAgg._count.id || 0,
        todayTokens: todayAgg._sum.totalTokens || 0,
        todayCostInr: Number((todayAgg._sum.estimatedCostInr || 0).toFixed(2)),
        monthCalls: totalAgg._count.id || 0,
        monthTokens: totalAgg._sum.totalTokens || 0,
        monthCostInr: Number((totalAgg._sum.estimatedCostInr || 0).toFixed(2)),
        cacheHitRate,
      },
      configs,
      featureStats,
      providerStats,
      topUsers,
    });
  } catch (err: any) {
    return fail(err.message || 'Failed to fetch AI usage intelligence', 500);
  }
}

export async function PATCH(request: Request) {
  const perm = await requireAdminPermission(AdminModule.AI_ENGINE, AdminAction.EDIT);
  if ('error' in perm) return perm.error;

  try {
    const body = await request.json();
    const {
      key,
      isEnabled,
      preferredProvider,
      maxTokensPerCall,
      cacheEnabled,
      cacheTtlSeconds,
      monthlyCostCapInr,
      alertThresholdInr,
    } = body;

    if (!key) {
      return fail('Feature key is required', 400);
    }

    const updated = await db.aIFeatureConfig.update({
      where: { key },
      data: {
        ...(typeof isEnabled === 'boolean' ? { isEnabled } : {}),
        ...(preferredProvider !== undefined ? { preferredProvider: preferredProvider || null } : {}),
        ...(maxTokensPerCall !== undefined ? { maxTokensPerCall: Number(maxTokensPerCall) } : {}),
        ...(typeof cacheEnabled === 'boolean' ? { cacheEnabled } : {}),
        ...(cacheTtlSeconds !== undefined ? { cacheTtlSeconds: Number(cacheTtlSeconds) } : {}),
        ...(monthlyCostCapInr !== undefined ? { monthlyCostCapInr: Number(monthlyCostCapInr) } : {}),
        ...(alertThresholdInr !== undefined ? { alertThresholdInr: Number(alertThresholdInr) } : {}),
      },
    });

    return ok({ config: updated });
  } catch (err: any) {
    return fail(err.message || 'Failed to update AI feature config', 500);
  }
}
