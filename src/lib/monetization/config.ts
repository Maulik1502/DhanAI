import { db } from '@/lib/db';
import { redis, cached } from '@/lib/redis';

export const MONETIZATION_CACHE_KEYS = {
  ALL_CONFIGS: 'monetization:all_configs',
  ACTIVE_MODULES: 'monetization:active_modules',
  PLATFORM_USER_COUNT: 'platform:user_count',
};

export const DEFAULT_MONETIZATION_MODULES = [
  {
    key: 'LOAN_REFINANCING',
    label: 'Home Loan Balance Transfer',
    category: 'LENDING',
    description: 'Refinance existing high-interest home loans to 8.40% interest rate and reduce monthly EMIs',
    isEnabled: false,
    minUserThreshold: 0,
    rolloutPercentage: 0,
    partnerName: 'Kotak Mahindra / HDFC Bank',
    partnerUrl: 'https://www.hdfcbank.com/personal/borrow/popular-loans/home-loan-balance-transfer',
    payoutInfo: '0.40% of disbursed loan amount (₹15,000–₹25,000)',
    badgeText: 'Save up to ₹8.5 Lakh',
    bannerHeadline: 'Slash Your Home Loan Interest Rate to 8.40%',
    bannerSubtext: 'Lower your monthly EMI with our direct banking partner. Fast approval & zero processing fee for DhanAI users.',
  },
  {
    key: 'CREDIT_CARDS',
    label: 'Category Cashback & Spends Cards',
    category: 'CARDS',
    description: 'Curated 5% cashback cards on groceries, fuel, dining, and utility bills matching user expense habits',
    isEnabled: false,
    minUserThreshold: 0,
    rolloutPercentage: 0,
    partnerName: 'Airtel Axis Bank / SBI Cashback',
    partnerUrl: 'https://www.axisbank.com/retail/cards/credit-card/airtel-axis-bank-credit-card',
    payoutInfo: '₹2,200 bounty per approved card',
    badgeText: '5% Flat Cashback',
    bannerHeadline: 'Matched to Your Monthly Grocery & Utility Spends',
    bannerSubtext: 'Based on your recent expenses, this card saves you an estimated ₹14,200 annually on essential family bills.',
  },
  {
    key: 'HIGH_YIELD_FD',
    label: 'High-Yield 8.90% DICGC Insured FDs',
    category: 'DEPOSITS',
    description: 'Grow emergency fund reserves with RBI-regulated, DICGC-insured fixed deposits earning up to 8.90% p.a.',
    isEnabled: false,
    minUserThreshold: 0,
    rolloutPercentage: 0,
    partnerName: 'Unity Small Finance Bank / Shriram Finance',
    partnerUrl: 'https://unitybank.co.in/fixed-deposit.html',
    payoutInfo: '0.80% of deposit principal',
    badgeText: '8.90% p.a. • DICGC Insured',
    bannerHeadline: 'Boost Your Emergency Fund Yield to 8.90%',
    bannerSubtext: '100% safe, RBI-regulated, and DICGC insured up to ₹5,00,000 per bank. Premature withdrawal supported.',
  },
  {
    key: 'INSURANCE_DEALS',
    label: 'Curated Term & Health Protection Marketplace',
    category: 'INSURANCE',
    description: 'High-solvency term and health insurance policies with >98% claim settlement ratios',
    isEnabled: false,
    minUserThreshold: 0,
    rolloutPercentage: 0,
    partnerName: 'HDFC Life / Care Health',
    partnerUrl: 'https://www.hdfclife.com/term-insurance-plans/click-2-protect-life',
    payoutInfo: '30% of 1st year premium (₹3,500–₹5,000)',
    badgeText: '99.1% Claim Ratio',
    bannerHeadline: 'Bridge Your Family’s Life & Health Protection Gap',
    bannerSubtext: 'Actuarially vetted plans matching your family profile with zero hidden commission markup.',
  },
  {
    key: 'CA_TAX_MARKETPLACE',
    label: 'Expert CA Assisted ITR Filing',
    category: 'TAX',
    description: 'Connect with verified Chartered Accountants for complex capital gains, foreign stocks, and F&O tax returns',
    isEnabled: false,
    minUserThreshold: 0,
    rolloutPercentage: 0,
    partnerName: 'ClearTax / TaxBuddy Network',
    partnerUrl: 'https://cleartax.in/s/ca-assisted-tax-filing',
    payoutInfo: '35% revenue share on filing fee',
    badgeText: 'Verified CA Review',
    bannerHeadline: 'Have Capital Gains or Crypto? File with a Verified CA',
    bannerSubtext: 'Maximize tax savings under both Old and New regimes with full audit defense and notice protection.',
  },
];

/**
 * Deterministically checks if a user falls within the rollout percentage bucket (0-99).
 * Ensures a user consistently sees or doesn't see a canary feature across visits.
 */
export function isUserInRollout(userId: string, moduleKey: string, rolloutPercentage: number): boolean {
  if (rolloutPercentage >= 100) return true;
  if (rolloutPercentage <= 0) return false;

  let hash = 0;
  const str = `${userId}:${moduleKey}`;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  const bucket = Math.abs(hash) % 100;
  return bucket < rolloutPercentage;
}

/**
 * Ensures all 5 monetization modules exist in the database with defaults.
 */
export async function seedDefaultMonetizationModules() {
  for (const mod of DEFAULT_MONETIZATION_MODULES) {
    await db.monetizationModuleConfig.upsert({
      where: { key: mod.key },
      create: mod,
      update: {}, // Don't overwrite existing admin modifications
    });
  }
}

/**
 * Retrieves total platform user count cached in Redis (15-min TTL).
 */
export async function getPlatformUserCount(): Promise<number> {
  return cached(
    MONETIZATION_CACHE_KEYS.PLATFORM_USER_COUNT,
    async () => {
      return await db.user.count();
    },
    900 // 15 mins
  );
}

/**
 * Returns all module configs for the Admin panel.
 */
export async function getAllMonetizationConfigs() {
  await seedDefaultMonetizationModules();
  return await db.monetizationModuleConfig.findMany({
    orderBy: { createdAt: 'asc' },
  });
}

/**
 * Returns active modules for a given user, applying:
 * 1. Master toggle (`isEnabled`)
 * 2. Platform user threshold (`totalUsers >= minUserThreshold`)
 * 3. Canary rollout percentage (`isUserInRollout`)
 */
export async function getActiveMonetizationModulesForUser(userId?: string) {
  const [configs, totalUsers] = await Promise.all([
    getAllMonetizationConfigs(),
    getPlatformUserCount(),
  ]);

  return configs.filter((config) => {
    // 1. Must be enabled by Admin
    if (!config.isEnabled) return false;

    // 2. User count milestone check
    if (config.minUserThreshold > 0 && totalUsers < config.minUserThreshold) {
      return false;
    }

    // 3. Canary rollout percentage check
    if (config.rolloutPercentage < 100) {
      if (!userId) return false;
      return isUserInRollout(userId, config.key, config.rolloutPercentage);
    }

    return true;
  });
}

/**
 * Invalidates Redis caches after an admin updates module configuration.
 */
export async function invalidateMonetizationCache() {
  try {
    await Promise.allSettled([
      redis.del(MONETIZATION_CACHE_KEYS.ALL_CONFIGS),
      redis.del(MONETIZATION_CACHE_KEYS.ACTIVE_MODULES),
    ]);
  } catch {}
}

/**
 * Non-blocking lead tracker that logs clickstream data into MonetizationActivityLog asynchronously.
 */
export function recordPartnerClick(params: {
  userId: string;
  userEmail?: string | null;
  userName?: string | null;
  moduleKey: string;
  partnerName: string;
  productName: string;
  productId?: string | null;
  targetUrl: string;
  estimatedPayout?: string | null;
  userFinancialContext?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}) {
  // Fire-and-forget: execute asynchronously without blocking HTTP response
  db.monetizationActivityLog
    .create({
      data: {
        userId: params.userId,
        userEmail: params.userEmail,
        userName: params.userName,
        moduleKey: params.moduleKey,
        partnerName: params.partnerName,
        productName: params.productName,
        productId: params.productId,
        targetUrl: params.targetUrl,
        estimatedPayout: params.estimatedPayout,
        userFinancialContext: params.userFinancialContext,
        ipAddress: params.ipAddress,
        userAgent: params.userAgent,
      },
    })
    .catch((err) => {
      console.error('[MonetizationActivityLog] Async log failure:', err);
    });
}
