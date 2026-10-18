import { db } from '@/lib/db';
import { redis, CacheKey } from '@/lib/redis';
import { UserPlan, PlanCreditConfig, UseCaseConfig } from './types';

export const DEFAULT_PLAN_CONFIGS: Record<UserPlan, { signupBonus: number; monthlyTopup: number; maxBalance: number }> = {
  FREE: { signupBonus: 5, monthlyTopup: 3, maxBalance: 10 },
  PRO: { signupBonus: 10, monthlyTopup: 5, maxBalance: 20 },
  ELITE: { signupBonus: 15, monthlyTopup: 7, maxBalance: 50 },
};

export const DEFAULT_USE_CASES = [
  {
    key: 'AI_CHAT',
    label: 'AI Financial Advisor Chat',
    creditCost: 1,
    description: 'Conversational financial guidance and strategy',
    isActive: true,
  },
  {
    key: 'AI_ANALYZE',
    label: 'Financial Health Analysis',
    creditCost: 1,
    description: 'Comprehensive financial snapshot & risk audit',
    isActive: true,
  },
  {
    key: 'AI_SUGGEST',
    label: 'AI Smart Suggestions',
    creditCost: 1,
    description: 'Automated tax and portfolio optimization suggestions',
    isActive: true,
  },
  {
    key: 'INSURANCE_COPILOT',
    label: 'Insurance Co-Pilot Advisor',
    creditCost: 1,
    description: 'Curated policy diagnostics and gap analysis',
    isActive: true,
  },
];

const CONFIG_CACHE_KEY = 'credits:config:plans';
const USE_CASES_CACHE_KEY = 'credits:config:use_cases';
const CACHE_TTL = 300; // 5 minutes

/**
 * Ensures initial default configs exist in the database.
 */
export async function ensureDefaultConfigsSeeded(): Promise<void> {
  try {
    // Seed plan configs
    for (const [plan, defaults] of Object.entries(DEFAULT_PLAN_CONFIGS) as [UserPlan, { signupBonus: number; monthlyTopup: number; maxBalance: number }][]) {
      await db.creditConfig.upsert({
        where: { plan },
        update: {},
        create: {
          plan,
          signupBonus: defaults.signupBonus,
          monthlyTopup: defaults.monthlyTopup,
          maxBalance: defaults.maxBalance,
          isActive: true,
        },
      });
    }

    // Seed use cases
    for (const uc of DEFAULT_USE_CASES) {
      await db.creditUseCase.upsert({
        where: { key: uc.key },
        update: {},
        create: {
          key: uc.key,
          label: uc.label,
          creditCost: uc.creditCost,
          description: uc.description,
          isActive: uc.isActive,
        },
      });
    }
  } catch (error) {
    console.error('[CreditConfig] Error seeding default configs:', error);
  }
}

/**
 * Fetches configuration for a specific user plan.
 */
export async function getPlanCreditConfig(plan: UserPlan): Promise<PlanCreditConfig> {
  try {
    const cached = await redis.get<Record<string, PlanCreditConfig>>(CONFIG_CACHE_KEY);
    if (cached && cached[plan]) {
      return cached[plan];
    }

    const configs = await getAllPlanConfigs();
    const found = configs.find((c) => c.plan === plan);
    if (found) return found;
  } catch (err) {
    console.warn('[CreditConfig] Cache retrieval error:', err);
  }

  // Fallback to defaults
  const def = DEFAULT_PLAN_CONFIGS[plan] || DEFAULT_PLAN_CONFIGS.FREE;
  return {
    plan,
    signupBonus: def.signupBonus,
    monthlyTopup: def.monthlyTopup,
    maxBalance: def.maxBalance,
    isActive: true,
  };
}

/**
 * Fetches all plan configurations.
 */
export async function getAllPlanConfigs(): Promise<PlanCreditConfig[]> {
  try {
    let rows = await db.creditConfig.findMany();
    if (!rows || rows.length === 0) {
      await ensureDefaultConfigsSeeded();
      rows = await db.creditConfig.findMany();
    }

    const list: PlanCreditConfig[] = rows.map((r) => ({
      plan: r.plan,
      signupBonus: r.signupBonus,
      monthlyTopup: r.monthlyTopup,
      maxBalance: r.maxBalance,
      isActive: r.isActive,
    }));

    // Cache the dictionary by plan
    const dict: Record<string, PlanCreditConfig> = {};
    for (const c of list) {
      dict[c.plan] = c;
    }
    await redis.set(CONFIG_CACHE_KEY, dict, { ex: CACHE_TTL }).catch(() => {});

    return list;
  } catch (err) {
    console.error('[CreditConfig] Failed to fetch all plan configs:', err);
    return (Object.keys(DEFAULT_PLAN_CONFIGS) as UserPlan[]).map((plan) => ({
      plan,
      ...DEFAULT_PLAN_CONFIGS[plan],
      isActive: true,
    }));
  }
}

/**
 * Invalidate plan config cache after admin updates.
 */
export async function invalidatePlanConfigCache(): Promise<void> {
  try {
    await redis.del(CONFIG_CACHE_KEY);
  } catch {}
}

/**
 * Fetches all active AI use-case configurations.
 */
export async function getAllUseCases(): Promise<UseCaseConfig[]> {
  try {
    const cached = await redis.get<UseCaseConfig[]>(USE_CASES_CACHE_KEY);
    if (cached && cached.length > 0) return cached;

    let rows = await db.creditUseCase.findMany({
      orderBy: { key: 'asc' },
    });

    if (!rows || rows.length === 0) {
      await ensureDefaultConfigsSeeded();
      rows = await db.creditUseCase.findMany({ orderBy: { key: 'asc' } });
    }

    const list = rows.map((r) => ({
      key: r.key,
      label: r.label,
      creditCost: r.creditCost,
      description: r.description,
      isActive: r.isActive,
    }));

    await redis.set(USE_CASES_CACHE_KEY, list, { ex: CACHE_TTL }).catch(() => {});
    return list;
  } catch (err) {
    console.error('[CreditConfig] Error getting use cases:', err);
    return DEFAULT_USE_CASES;
  }
}

/**
 * Gets credit cost for a specific AI use case.
 */
export async function getUseCaseCost(key: string): Promise<{ cost: number; isActive: boolean }> {
  try {
    const useCases = await getAllUseCases();
    const found = useCases.find((u) => u.key === key);
    if (found) {
      return { cost: found.creditCost, isActive: found.isActive };
    }
  } catch {}

  return { cost: 1, isActive: true };
}

/**
 * Invalidate use cases cache after admin updates.
 */
export async function invalidateUseCasesCache(): Promise<void> {
  try {
    await redis.del(USE_CASES_CACHE_KEY);
  } catch {}
}
