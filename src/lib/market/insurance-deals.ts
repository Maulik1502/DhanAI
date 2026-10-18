import { db } from '@/lib/db';
import { cached, CacheKey, TTL } from '@/lib/redis';

export type InsuranceDeal = {
  id: string;
  category: 'TERM' | 'HEALTH' | 'CRITICAL_ILLNESS' | 'MOTOR';
  provider: string;
  planName: string;
  coverAmount: number;
  annualPremium: number;
  originalPremium?: number; // Pre-discount rate
  discountText?: string; // e.g., '10% Online Direct Discount', '₹1,500 Off via DhanAI'
  discountPercent?: number; // e.g. 10
  claimSettlementRatio: number; // e.g. 99.5%
  solvencyRatio: number; // IRDAI mandate > 1.5
  features: string[];
  bestFor: string;
  rating: number;
  networkHospitals?: number;
  sourceUrl?: string; // Affiliate referral link
  affiliateCommission?: string; // e.g., '18% FYC' (First Year Commission) for internal DhanAI income tracking
  priorityOrder?: number; // Lower number appears first (1, 2, 3...)
  isSponsored?: boolean; // Highlighted featured partner badge (1-100 reserved for sponsored)
  isActive?: boolean; // Visibility switch (true = shown to user, false = hidden)
  autoUpdateAllowed?: boolean; // If true, market sync updates directly; if false, updates go to request board
  approvedBy?: string;
  approvedByEmail?: string;
  approvedAt?: string;
  sourceRequestId?: string;
  createdAt?: string;
  updatedAt: string;
};

export const TOP_MARKET_INSURANCE_DEALS: InsuranceDeal[] = [
  // Term Life (1 Cr - 2 Cr)
  {
    id: 'term-hdfc-click2protect',
    category: 'TERM',
    provider: 'HDFC Life',
    planName: 'Click 2 Protect Super',
    coverAmount: 10000000,
    annualPremium: 11450,
    originalPremium: 12900,
    discountText: '11% Online Direct Discount',
    discountPercent: 11,
    claimSettlementRatio: 99.5,
    solvencyRatio: 2.03,
    features: ['Accidental Death Benefit add-on', 'Waiver of Premium on Critical Illness', 'Terminal Illness accelerator'],
    bestFor: 'Highest Claim Settlement & Reliability',
    rating: 4.9,
    sourceUrl: 'https://www.hdfclife.com',
    affiliateCommission: '20% First-Year Commission (FYC)',
    priorityOrder: 1,
    isSponsored: true,
    isActive: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'term-max-smartsecure',
    category: 'TERM',
    provider: 'Max Life',
    planName: 'Smart Secure Plus',
    coverAmount: 10000000,
    annualPremium: 10890,
    originalPremium: 12100,
    discountText: '10% Salaried Professional Discount',
    discountPercent: 10,
    claimSettlementRatio: 99.65,
    solvencyRatio: 2.14,
    features: ['Special exit value at age 65', 'Terminal illness built-in', 'Increasing cover option (5% p.a.)'],
    bestFor: 'Lowest Premium & Exit Benefit',
    rating: 4.9,
    sourceUrl: 'https://www.maxlifeinsurance.com',
    affiliateCommission: '22% FYC + Renewal',
    priorityOrder: 2,
    isSponsored: false,
    isActive: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'term-tata-sampoorna',
    category: 'TERM',
    provider: 'Tata AIA Life',
    planName: 'Sampoorna Raksha Supreme',
    coverAmount: 20000000,
    annualPremium: 21200,
    originalPremium: 24000,
    discountText: '₹2,800 Off for Sum Assured > 1.5 Cr',
    discountPercent: 12,
    claimSettlementRatio: 99.1,
    solvencyRatio: 1.95,
    features: ['2 Crore High-Sum Assured discount', 'Whole of life cover up to 100 yrs', 'Express claim settlement under 4 hours'],
    bestFor: 'High Cover (2 Cr) for Families with Dependents',
    rating: 4.8,
    sourceUrl: 'https://www.tataaia.com',
    affiliateCommission: '18% FYC',
    priorityOrder: 3,
    isSponsored: false,
    isActive: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'term-icici-iprotect',
    category: 'TERM',
    provider: 'ICICI Prudential Life',
    planName: 'iProtect Smart',
    coverAmount: 20000000,
    annualPremium: 22100,
    originalPremium: 23900,
    discountText: '8% Non-Smoker Discount',
    discountPercent: 8,
    claimSettlementRatio: 99.17,
    solvencyRatio: 2.09,
    features: ['Covers 34 critical illnesses with lump sum payout', 'Life Stage protection upgrade on marriage/child'],
    bestFor: 'Dual Term + Critical Illness Protection',
    rating: 4.8,
    sourceUrl: 'https://www.iciciprulife.com',
    affiliateCommission: '20% FYC',
    priorityOrder: 4,
    isSponsored: false,
    isActive: true,
    updatedAt: new Date().toISOString(),
  },

  // Health Insurance (10L - 25L)
  {
    id: 'health-niva-reassure',
    category: 'HEALTH',
    provider: 'Niva Bupa',
    planName: 'ReAssure 2.0 (Titanium)',
    coverAmount: 1000000,
    annualPremium: 14200,
    originalPremium: 16000,
    discountText: '11% Digital Onboarding Discount',
    discountPercent: 11,
    claimSettlementRatio: 91.6,
    solvencyRatio: 1.72,
    features: ['Unlimited ReAssure lock-the-clock restoration', 'No room rent capping', 'Cumulative bonus up to 500%'],
    bestFor: 'Zero Room Rent Capping & Unlimited Restoration',
    rating: 4.9,
    networkHospitals: 10200,
    sourceUrl: 'https://www.nivabupa.com',
    affiliateCommission: '15% Direct Commission',
    priorityOrder: 1,
    isSponsored: true,
    isActive: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'health-care-supreme',
    category: 'HEALTH',
    provider: 'Care Health',
    planName: 'Care Supreme Comprehensive',
    coverAmount: 1000000,
    annualPremium: 13800,
    originalPremium: 15300,
    discountText: '10% Multi-Year Policy Savings',
    discountPercent: 10,
    claimSettlementRatio: 95.2,
    solvencyRatio: 1.82,
    features: ['Unlimited automatic recharge', 'Cumulative bonus 500%', 'Annual health checkup included from Day 1'],
    bestFor: 'Best Value Comprehensive Family Floater',
    rating: 4.8,
    networkHospitals: 11400,
    sourceUrl: 'https://www.careinsurance.com',
    affiliateCommission: '15% Direct Commission',
    priorityOrder: 2,
    isSponsored: false,
    isActive: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'health-hdfc-ergo-optima',
    category: 'HEALTH',
    provider: 'HDFC ERGO',
    planName: 'Optima Secure',
    coverAmount: 1000000,
    annualPremium: 16800,
    originalPremium: 18500,
    discountText: 'Instant 2X Cover on Day 1',
    discountPercent: 9,
    claimSettlementRatio: 97.5,
    solvencyRatio: 1.89,
    features: ['2X cover from Day 1 at zero extra cost', 'Restore benefit applies on same illness', 'Protects against non-medical costs'],
    bestFor: 'Instant 2X Cover (10L becomes 20L automatically)',
    rating: 4.9,
    networkHospitals: 13000,
    sourceUrl: 'https://www.hdfcergo.com',
    affiliateCommission: '17.5% Direct Commission',
    priorityOrder: 3,
    isSponsored: false,
    isActive: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'health-star-comprehensive',
    category: 'HEALTH',
    provider: 'Star Health',
    planName: 'Star Comprehensive Insurance',
    coverAmount: 2500000,
    annualPremium: 26500,
    originalPremium: 29500,
    discountText: '₹3,000 Off on 2-Year Term',
    discountPercent: 10,
    claimSettlementRatio: 89.9,
    solvencyRatio: 1.67,
    features: ['₹25 Lakh High-Shield Hospitalisation', 'Bariatric & Maternity Cover included', 'Zero co-payment across India'],
    bestFor: 'High Cover (25L) for Parents & Extended Family',
    rating: 4.7,
    networkHospitals: 14000,
    sourceUrl: 'https://www.starhealth.in',
    affiliateCommission: '15% Commission',
    priorityOrder: 4,
    isSponsored: false,
    isActive: true,
    updatedAt: new Date().toISOString(),
  },
];

/**
 * Helper to ensure priority rules:
 * - Sponsored deals: 1 to 100
 * - Standard deals: 101 and above
 */
export function sanitizePriorityOrder(priorityOrder: number | undefined | null, isSponsored: boolean, fallbackIndex = 1): number {
  if (isSponsored) {
    if (!priorityOrder || priorityOrder < 1 || priorityOrder > 100) {
      return Math.min(fallbackIndex, 100);
    }
    return priorityOrder;
  }
  // Standard (non-sponsored) deals must be 101+
  if (!priorityOrder || priorityOrder < 101) {
    return 100 + fallbackIndex;
  }
  return priorityOrder;
}

/**
 * Convert DB InsuranceDeal row to application InsuranceDeal type
 */
function mapDbDeal(row: any): InsuranceDeal {
  let features: string[] = [];
  try {
    features = typeof row.features === 'string' ? JSON.parse(row.features) : row.features || [];
  } catch {
    features = [];
  }

  return {
    id: row.id,
    category: row.category as any,
    provider: row.provider,
    planName: row.planName,
    coverAmount: row.coverAmount,
    annualPremium: row.annualPremium,
    originalPremium: row.originalPremium ?? undefined,
    discountText: row.discountText ?? undefined,
    discountPercent: row.discountPercent ?? undefined,
    claimSettlementRatio: row.claimSettlementRatio,
    solvencyRatio: row.solvencyRatio,
    features,
    bestFor: row.bestFor,
    rating: row.rating,
    networkHospitals: row.networkHospitals ?? undefined,
    sourceUrl: row.sourceUrl ?? undefined,
    affiliateCommission: row.affiliateCommission ?? undefined,
    priorityOrder: row.priorityOrder,
    isSponsored: row.isSponsored,
    isActive: row.isActive,
    autoUpdateAllowed: row.autoUpdateAllowed,
    approvedBy: row.approvedBy,
    approvedByEmail: row.approvedByEmail,
    approvedAt: row.approvedAt ? new Date(row.approvedAt).toISOString() : undefined,
    sourceRequestId: row.sourceRequestId ?? undefined,
    createdAt: row.createdAt ? new Date(row.createdAt).toISOString() : undefined,
    updatedAt: row.updatedAt ? new Date(row.updatedAt).toISOString() : new Date().toISOString(),
  };
}

/**
 * Fetch approved top insurance deals:
 * 1. Checks Redis cache
 * 2. Checks DB insurance_deals table (only APPROVED deals live here)
 * 3. Priority logic: Sponsored 1-100 first, standard 101+ next, ordered by priorityOrder ascending
 */
export async function getBestInsuranceDeals(
  category?: string,
  includeInactive = false
): Promise<InsuranceDeal[]> {
  const cacheKey = CacheKey.insuranceDeals(category || 'all');

  return cached(
    cacheKey,
    async () => {
      // 1. Check if DB has any deals; if 0, seed with initial market deals safely
      const totalCount = await db.insuranceDeal.count().catch(() => 0);
      if (totalCount === 0) {
        let sponsoredIdx = 1;
        let standardIdx = 1;
        for (const seed of TOP_MARKET_INSURANCE_DEALS) {
          const priority = seed.isSponsored
            ? sanitizePriorityOrder(seed.priorityOrder, true, sponsoredIdx++)
            : sanitizePriorityOrder(seed.priorityOrder, false, standardIdx++);

          await db.insuranceDeal
            .create({
              data: {
                id: seed.id,
                category: seed.category,
                provider: seed.provider,
                planName: seed.planName,
                coverAmount: seed.coverAmount,
                annualPremium: seed.annualPremium,
                originalPremium: seed.originalPremium,
                discountText: seed.discountText,
                discountPercent: seed.discountPercent,
                claimSettlementRatio: seed.claimSettlementRatio,
                solvencyRatio: seed.solvencyRatio,
                features: JSON.stringify(seed.features || []),
                bestFor: seed.bestFor,
                rating: seed.rating,
                networkHospitals: seed.networkHospitals,
                sourceUrl: seed.sourceUrl,
                affiliateCommission: seed.affiliateCommission,
                priorityOrder: priority,
                isSponsored: seed.isSponsored || false,
                isActive: seed.isActive !== false,
                autoUpdateAllowed: false,
                approvedBy: 'system',
                approvedByEmail: 'system@dhanai.com',
                approvedAt: new Date(),
              },
            })
            .catch(() => {});
        }
      }

      // 2. Query approved deals
      const dbRecords = await db.insuranceDeal
        .findMany({
          where: {
            ...(category && category !== 'all' ? { category: category.toUpperCase() } : {}),
            ...(includeInactive ? {} : { isActive: true }),
          },
        })
        .catch(() => []);

      const deals: InsuranceDeal[] = dbRecords.map(mapDbDeal);

      // Sort: Sponsored first (1-100), then standard (101+)
      deals.sort((a, b) => {
        if (a.isSponsored && !b.isSponsored) return -1;
        if (!a.isSponsored && b.isSponsored) return 1;
        return (a.priorityOrder ?? 999) - (b.priorityOrder ?? 999);
      });

      return deals;
    },
    TTL.INSURANCE_DEALS
  );
}

/**
 * Save or update an approved insurance deal (Used by Admin Panel)
 */
export async function saveAdminInsuranceDeal(deal: Partial<InsuranceDeal> & { id?: string; planName: string; provider: string; category: string }): Promise<InsuranceDeal> {
  const isSponsored = !!deal.isSponsored;
  const priorityOrder = sanitizePriorityOrder(deal.priorityOrder, isSponsored);
  const dealId = deal.id || `${deal.category.toLowerCase()}-${deal.provider.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`;

  const saved = await db.insuranceDeal.upsert({
    where: { id: dealId },
    create: {
      id: dealId,
      category: deal.category,
      provider: deal.provider,
      planName: deal.planName,
      coverAmount: deal.coverAmount || 10000000,
      annualPremium: deal.annualPremium || 10000,
      originalPremium: deal.originalPremium,
      discountText: deal.discountText,
      discountPercent: deal.discountPercent,
      claimSettlementRatio: deal.claimSettlementRatio || 99.0,
      solvencyRatio: deal.solvencyRatio || 1.8,
      features: JSON.stringify(deal.features || []),
      bestFor: deal.bestFor || 'Reliable protection',
      rating: deal.rating || 4.8,
      networkHospitals: deal.networkHospitals,
      sourceUrl: deal.sourceUrl,
      affiliateCommission: deal.affiliateCommission,
      priorityOrder,
      isSponsored,
      isActive: deal.isActive !== false,
      autoUpdateAllowed: !!deal.autoUpdateAllowed,
      approvedBy: deal.approvedBy || 'admin',
      approvedByEmail: deal.approvedByEmail || 'admin@dhanai.com',
      approvedAt: deal.approvedAt ? new Date(deal.approvedAt) : new Date(),
    },
    update: {
      category: deal.category,
      provider: deal.provider,
      planName: deal.planName,
      coverAmount: deal.coverAmount,
      annualPremium: deal.annualPremium,
      originalPremium: deal.originalPremium,
      discountText: deal.discountText,
      discountPercent: deal.discountPercent,
      claimSettlementRatio: deal.claimSettlementRatio,
      solvencyRatio: deal.solvencyRatio,
      features: deal.features ? JSON.stringify(deal.features) : undefined,
      bestFor: deal.bestFor,
      rating: deal.rating,
      networkHospitals: deal.networkHospitals,
      sourceUrl: deal.sourceUrl,
      affiliateCommission: deal.affiliateCommission,
      priorityOrder,
      isSponsored,
      isActive: deal.isActive,
      autoUpdateAllowed: deal.autoUpdateAllowed,
    },
  });

  // Invalidate Redis cache to immediately reflect updates to users
  try {
    const { redis } = await import('@/lib/redis');
    await redis.del(CacheKey.insuranceDeals('all'));
    await redis.del(CacheKey.insuranceDeals('term'));
    await redis.del(CacheKey.insuranceDeals('health'));
  } catch {}

  return mapDbDeal(saved);
}

/**
 * Delete an approved insurance deal (Used by Admin Panel)
 */
export async function deleteAdminInsuranceDeal(dealId: string): Promise<void> {
  await db.insuranceDeal.delete({
    where: { id: dealId },
  }).catch(() => {});

  try {
    const { redis } = await import('@/lib/redis');
    await redis.del(CacheKey.insuranceDeals('all'));
    await redis.del(CacheKey.insuranceDeals('term'));
    await redis.del(CacheKey.insuranceDeals('health'));
  } catch {}
}

/**
 * Refresh insurance deals against latest market reference:
 * - If deal already approved AND autoUpdateAllowed === true: direct update
 * - If deal already approved AND autoUpdateAllowed === false: queue in InsuranceDealRequest
 * - If new market deal: queue in InsuranceDealRequest for approval before showing to users
 */
export async function refreshInsuranceDealsInMarket(): Promise<{
  count: number;
  autoUpdatedCount: number;
  queuedRequestsCount: number;
  refreshedAt: string;
}> {
  let autoUpdatedCount = 0;
  let queuedRequestsCount = 0;

  for (const marketDeal of TOP_MARKET_INSURANCE_DEALS) {
    const existing = await db.insuranceDeal.findFirst({
      where: {
        OR: [
          { id: marketDeal.id },
          { provider: marketDeal.provider, planName: marketDeal.planName },
        ],
      },
    });

    if (existing) {
      if (existing.autoUpdateAllowed) {
        // Direct auto-update allowed by admin
        await db.insuranceDeal.update({
          where: { id: existing.id },
          data: {
            claimSettlementRatio: marketDeal.claimSettlementRatio,
            solvencyRatio: marketDeal.solvencyRatio,
            annualPremium: marketDeal.annualPremium,
            originalPremium: marketDeal.originalPremium,
            discountText: marketDeal.discountText,
            features: JSON.stringify(marketDeal.features || []),
            bestFor: marketDeal.bestFor,
            rating: marketDeal.rating,
          },
        });
        autoUpdatedCount++;
      } else {
        // Queue as update request in InsuranceDealRequest
        const pendingRequest = await db.insuranceDealRequest.findFirst({
          where: {
            dealRefId: existing.id,
            status: 'PENDING',
          },
        });

        if (!pendingRequest) {
          await db.insuranceDealRequest.create({
            data: {
              dealRefId: existing.id,
              category: marketDeal.category,
              provider: marketDeal.provider,
              planName: marketDeal.planName,
              coverAmount: marketDeal.coverAmount,
              annualPremium: marketDeal.annualPremium,
              originalPremium: marketDeal.originalPremium,
              discountText: marketDeal.discountText,
              discountPercent: marketDeal.discountPercent,
              claimSettlementRatio: marketDeal.claimSettlementRatio,
              solvencyRatio: marketDeal.solvencyRatio,
              features: JSON.stringify(marketDeal.features || []),
              bestFor: marketDeal.bestFor,
              rating: marketDeal.rating,
              networkHospitals: marketDeal.networkHospitals,
              sourceUrl: marketDeal.sourceUrl,
              affiliateCommission: marketDeal.affiliateCommission,
              priorityOrder: existing.priorityOrder,
              isSponsored: existing.isSponsored,
              status: 'PENDING',
              uploadedBy: 'system',
              uploadedByEmail: 'system-market-feed@dhanai.com',
              notes: 'Auto-fetched market data update awaiting admin review (autoUpdateAllowed=false)',
            },
          });
          queuedRequestsCount++;
        }
      }
    } else {
      // New deal discovered: NEVER show directly to user without confirmation
      const pendingNew = await db.insuranceDealRequest.findFirst({
        where: {
          provider: marketDeal.provider,
          planName: marketDeal.planName,
          status: 'PENDING',
        },
      });

      if (!pendingNew) {
        await db.insuranceDealRequest.create({
          data: {
            category: marketDeal.category,
            provider: marketDeal.provider,
            planName: marketDeal.planName,
            coverAmount: marketDeal.coverAmount,
            annualPremium: marketDeal.annualPremium,
            originalPremium: marketDeal.originalPremium,
            discountText: marketDeal.discountText,
            discountPercent: marketDeal.discountPercent,
            claimSettlementRatio: marketDeal.claimSettlementRatio,
            solvencyRatio: marketDeal.solvencyRatio,
            features: JSON.stringify(marketDeal.features || []),
            bestFor: marketDeal.bestFor,
            rating: marketDeal.rating,
            networkHospitals: marketDeal.networkHospitals,
            sourceUrl: marketDeal.sourceUrl,
            affiliateCommission: marketDeal.affiliateCommission,
            priorityOrder: marketDeal.isSponsored ? 1 : 101,
            isSponsored: !!marketDeal.isSponsored,
            status: 'PENDING',
            uploadedBy: 'system',
            uploadedByEmail: 'system-market-feed@dhanai.com',
            notes: 'Auto-discovered market deal awaiting admin approval before publishing',
          },
        });
        queuedRequestsCount++;
      }
    }
  }

  // Clear Redis if any updates happened
  if (autoUpdatedCount > 0) {
    try {
      const { redis } = await import('@/lib/redis');
      await redis.del(CacheKey.insuranceDeals('all'));
      await redis.del(CacheKey.insuranceDeals('term'));
      await redis.del(CacheKey.insuranceDeals('health'));
    } catch {}
  }

  return {
    count: autoUpdatedCount + queuedRequestsCount,
    autoUpdatedCount,
    queuedRequestsCount,
    refreshedAt: new Date().toISOString(),
  };
}
