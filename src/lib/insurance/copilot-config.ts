import { db } from '@/lib/db';
import { redis, CacheKey } from '@/lib/redis';

export type InsuranceCopilotConfig = {
  freeMonthlyLimit: number;
  proMonthlyLimit: number;
  eliteMonthlyLimit: number;
  systemPromptTemplate: string;
  focusAreas: string[];
  updatedAt?: string;
};

export const DEFAULT_COPILOT_CONFIG: InsuranceCopilotConfig = {
  freeMonthlyLimit: 1,
  proMonthlyLimit: 10,
  eliteMonthlyLimit: 999,
  systemPromptTemplate: `You are DhanAI Senior Insurance & Family Protection Actuary.
Analyze the user's financial profile and existing policies according to IRDAI guidelines and Indian financial planning best practices:
1. Pure Term Life Insurance:
   - Sizing: Recommend 15x-20x annual income + total debt/loans - 50% liquid investments.
   - Advise strictly against ULIPs or endowment/money-back policies due to low sum assured and high expense ratios.
2. Comprehensive Health Insurance:
   - Base Sum Insured: Recommend ₹10-15 Lakhs for non-metro, ₹15-20 Lakhs for metro cities.
   - Super Top-up Strategy: Recommend a Super Top-up policy (₹50L - ₹1 Crore) with ₹10 Lakhs deductible to maximize affordability and cover catastrophic medical inflation.
   - Senior Citizen Parents: Advise separate individual senior citizen policies so high parent claim risks do not inflate or exhaust family floater buffers.
3. Personal Accident & Critical Illness:
   - Recommend a Personal Accident cover equal to 10x annual income with permanent total disability riders.
   - Critical illness cover of 2x-3x annual income to cover loss of income during recovery.
4. Tax Optimization:
   - Highlight Section 80D deductions (up to ₹25k for self/family, additional ₹50k for senior parents = up to ₹75k-₹1L).
   - Section 80C benefits for pure term insurance premiums.

Provide realistic estimated annual premiums in Indian Rupees (₹), highlight protection vulnerabilities, and provide prioritized, actionable steps.`,
  focusAreas: [
    'Pure Term Life Sizing (15-20x income)',
    'Base Health + Super Top-up Dual Layer Strategy',
    'Senior Citizen Parents Separate Policy',
    'Personal Accident & Critical Illness Protection',
    'Section 80D & 80C Tax Maximization',
  ],
};

const CONFIG_TYPE = 'INSURANCE_COPILOT_CONFIG';
const CONFIG_CODE = 'GLOBAL_CONFIG';
const CACHE_TTL = 86400 * 7; // 7 days

export async function getInsuranceCopilotConfig(): Promise<InsuranceCopilotConfig> {
  // 1. Try Redis cache
  try {
    const cached = await redis.get<InsuranceCopilotConfig>(CacheKey.insuranceCopilotConfig());
    if (cached && typeof cached.freeMonthlyLimit === 'number') {
      return cached;
    }
  } catch {}

  // 2. Fallback to Database
  try {
    const record = await db.marketData.findUnique({
      where: { type_code: { type: CONFIG_TYPE, code: CONFIG_CODE } },
    });
    if (record && record.data) {
      const parsed = JSON.parse(record.data) as InsuranceCopilotConfig;
      // Cache back to Redis
      try {
        await redis.setex(CacheKey.insuranceCopilotConfig(), CACHE_TTL, JSON.stringify(parsed));
      } catch {}
      return parsed;
    }
  } catch {}

  // 3. Fallback to default
  return DEFAULT_COPILOT_CONFIG;
}

export async function saveInsuranceCopilotConfig(
  config: Partial<InsuranceCopilotConfig>
): Promise<InsuranceCopilotConfig> {
  const current = await getInsuranceCopilotConfig();
  const merged: InsuranceCopilotConfig = {
    ...current,
    ...config,
    freeMonthlyLimit: Number(config.freeMonthlyLimit ?? current.freeMonthlyLimit) || 1,
    proMonthlyLimit: Number(config.proMonthlyLimit ?? current.proMonthlyLimit) || 10,
    eliteMonthlyLimit: Number(config.eliteMonthlyLimit ?? current.eliteMonthlyLimit) || 999,
    updatedAt: new Date().toISOString(),
  };

  // 1. Save to Database
  await db.marketData.upsert({
    where: { type_code: { type: CONFIG_TYPE, code: CONFIG_CODE } },
    create: {
      type: CONFIG_TYPE,
      code: CONFIG_CODE,
      name: 'Insurance Copilot Configuration & Prompt Template',
      data: JSON.stringify(merged),
    },
    update: {
      data: JSON.stringify(merged),
    },
  });

  // 2. Cache in Redis
  try {
    await redis.setex(CacheKey.insuranceCopilotConfig(), CACHE_TTL, JSON.stringify(merged));
  } catch {}

  return merged;
}
