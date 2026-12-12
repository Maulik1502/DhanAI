import { db } from '@/lib/db';
import { cached, CacheKey, TTL } from '@/lib/redis';

export interface LogAIUsageParams {
  userId: string;
  userEmail?: string | null;
  featureKey: 'AI_CHAT' | 'AI_ANALYZE' | 'AI_SUGGEST' | 'INSURANCE_COPILOT' | 'TAX_ADVISOR';
  provider: string; // e.g. 'gemini-2.5-flash', 'claude-3-5-sonnet', 'gpt-4o-mini'
  modelName?: string;
  promptTokens?: number;
  responseTokens?: number;
  totalTokens?: number;
  latencyMs?: number;
  cached?: boolean;
  creditsCharged?: number;
  success?: boolean;
  errorCode?: string;
}

/**
 * Indicative per-token cost in Indian Rupees (₹) for standard models:
 * - Gemini 2.5 Flash: ~₹0.00003 per token (₹30 per 1M tokens)
 * - GPT-4o Mini: ~₹0.00004 per token (₹40 per 1M tokens)
 * - Claude 3.5 Sonnet: ~₹0.00035 per token (₹350 per 1M tokens)
 */
function calculateCostInr(provider: string, totalTokens: number, isCached: boolean): number {
  if (isCached || totalTokens <= 0) return 0;

  const prov = provider.toLowerCase();
  let ratePerToken = 0.000035; // Default approx ~₹35 per 1M tokens

  if (prov.includes('claude') || prov.includes('anthropic') || prov.includes('sonnet')) {
    ratePerToken = 0.00030; // Claude Sonnet
  } else if (prov.includes('gpt-4o-mini') || prov.includes('openai')) {
    ratePerToken = 0.000045; // GPT-4o mini
  } else if (prov.includes('gemini') || prov.includes('flash')) {
    ratePerToken = 0.000028; // Gemini 2.5 Flash
  }

  return Number((totalTokens * ratePerToken).toFixed(4));
}

/**
 * Checks whether an AI feature is globally enabled and returns its operational config.
 */
export async function getAIFeatureConfig(featureKey: string) {
  try {
    const config = await db.aIFeatureConfig.findUnique({
      where: { key: featureKey },
    });
    return config || {
      key: featureKey,
      label: featureKey,
      isEnabled: true,
      preferredProvider: null,
      maxTokensPerCall: 2000,
      cacheEnabled: true,
      cacheTtlSeconds: 3600,
      dailyCallLimit: 0,
      monthlyCostCapInr: 0,
      alertThresholdInr: 1000,
    };
  } catch {
    return {
      key: featureKey,
      label: featureKey,
      isEnabled: true,
      preferredProvider: null,
      maxTokensPerCall: 2000,
      cacheEnabled: true,
      cacheTtlSeconds: 3600,
      dailyCallLimit: 0,
      monthlyCostCapInr: 0,
      alertThresholdInr: 1000,
    };
  }
}

/**
 * Logs an AI execution to the database, computes ₹ expenditure, and checks alert thresholds.
 */
export async function logAIUsage(params: LogAIUsageParams) {
  const {
    userId,
    userEmail,
    featureKey,
    provider,
    modelName,
    promptTokens = 0,
    responseTokens = 0,
    totalTokens = (promptTokens + responseTokens) || 0,
    latencyMs = 0,
    cached = false,
    creditsCharged = 0,
    success = true,
    errorCode,
  } = params;

  const estimatedCostInr = calculateCostInr(provider, totalTokens, cached);

  try {
    // 1. Persist the log entry
    const entry = await db.aIUsageLog.create({
      data: {
        userId,
        userEmail,
        featureKey,
        provider,
        modelName,
        promptTokens,
        responseTokens,
        totalTokens,
        latencyMs,
        cached,
        creditsCharged,
        estimatedCostInr,
        success,
        errorCode,
      },
    });

    // 2. Check if daily cost threshold for this feature was crossed
    const config = await getAIFeatureConfig(featureKey);
    if (config.alertThresholdInr > 0) {
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      const todayUsage = await db.aIUsageLog.aggregate({
        where: {
          featureKey,
          createdAt: { gte: todayStart },
        },
        _sum: { estimatedCostInr: true },
      });

      const todayTotalInr = todayUsage._sum.estimatedCostInr || 0;
      if (todayTotalInr >= config.alertThresholdInr) {
        // Create an admin alert (deduplicated per day)
        const alertKey = `AI_COST_SPIKE_${featureKey}_${todayStart.toISOString().split('T')[0]}`;
        const existingAlert = await db.adminAlert.findFirst({
          where: {
            type: 'AI_COST_SPIKE',
            entityId: alertKey,
          },
        });

        if (!existingAlert) {
          await db.adminAlert.create({
            data: {
              type: 'AI_COST_SPIKE',
              severity: 'WARNING',
              title: `AI Cost Alert: ${config.label} exceeded ₹${config.alertThresholdInr}/day`,
              message: `Today's spend for ${config.label} has reached ₹${todayTotalInr.toFixed(2)}. Consider enabling caching or reducing max token limits.`,
              entityType: 'AI_FEATURE',
              entityId: alertKey,
              actionUrl: '/admin/ai',
            },
          });
        }
      }
    }

    return entry;
  } catch (err) {
    console.error('[AI Usage Logger] Failed to persist AI usage log:', err);
    return null;
  }
}
