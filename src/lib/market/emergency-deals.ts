import { db } from '@/lib/db';
import { cached, CacheKey, TTL } from '@/lib/redis';

export type EmergencyDeal = {
  id: string;
  category: 'SAVINGS_ACCOUNT' | 'LIQUID_MF' | 'SWEEP_FD' | 'ARBITRAGE';
  provider: string;
  instrumentName: string;
  expectedReturn: number; // e.g. 7.15 (% p.a.)
  instantLiquidity: string; // e.g. 'Instant UPI / 24x7', 'Instant redemption up to ₹50,000 / T+1'
  lockInPeriod: string; // e.g. '0 Days', '7 Days Exit Load Free'
  minInvestment: number; // e.g. 500, 1000, 10000
  rating: number; // e.g. 4.9
  features: string[];
  bestFor: string;
  taxImplication: string;
  discountText?: string; // e.g. 'Zero exit load after 7 days', 'Exclusive 7.25% p.a. interest'
  sourceUrl?: string; // Referral / partner link
  affiliateCommission?: string; // e.g. '₹450 per verified account', '0.25% AUM trail'
  priorityOrder?: number;
  isSponsored?: boolean;
  isActive?: boolean;
  updatedAt: string;
};

export const TOP_MARKET_EMERGENCY_DEALS: EmergencyDeal[] = [
  // --- LIQUID MUTUAL FUNDS (Tier 2: Core Reserve - 50%) ---
  {
    id: 'liquid-ppfas',
    category: 'LIQUID_MF',
    provider: 'PPFAS Mutual Fund',
    instrumentName: 'Parag Parikh Liquid Fund Direct-Growth',
    expectedReturn: 7.15,
    instantLiquidity: 'Instant redemption up to ₹50,000 (within 30 mins) / T+1 payout',
    lockInPeriod: '0 Days (Zero exit load after 7 days)',
    minInvestment: 1000,
    rating: 4.9,
    features: [
      'Over 90% invested in Sovereign T-Bills & TREPS (Zero Credit Risk)',
      'Instant access up to ₹50,000 or 90% folio value 24x7 via IMPS',
      'Low expense ratio: 0.16% for Direct plan',
    ],
    bestFor: 'Highest safety liquid allocation with zero private credit risk',
    taxImplication: 'Gains added to income & taxed at slab rate',
    discountText: 'Zero exit load after 7 days • Direct 0% commission plan',
    sourceUrl: 'https://amc.ppfas.com',
    affiliateCommission: '0.25% AUM Trail / DhanAI Verified Partner',
    priorityOrder: 1,
    isSponsored: true,
    isActive: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'liquid-mirae',
    category: 'LIQUID_MF',
    provider: 'Mirae Asset Mutual Fund',
    instrumentName: 'Mirae Asset Liquid Fund Direct-Growth',
    expectedReturn: 7.25,
    instantLiquidity: 'Instant redemption up to ₹50,000 / T+1 payout',
    lockInPeriod: '0 Days (Graduated exit load only in first 7 days)',
    minInvestment: 5000,
    rating: 4.8,
    features: [
      'Top-quartile consistent 1Y/3Y returns in liquid category',
      '100% AAA/A1+ rated institutional instruments',
      'Daily NAV compounding with high portfolio liquidity',
    ],
    bestFor: 'Maximum return yield for 1–6 month parking',
    taxImplication: 'Gains added to income & taxed at slab rate',
    discountText: '7.25% annualized 30-day run rate',
    sourceUrl: 'https://www.miraeassetmf.co.in',
    affiliateCommission: '0.20% AUM Trail',
    priorityOrder: 2,
    isSponsored: false,
    isActive: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'liquid-icici',
    category: 'LIQUID_MF',
    provider: 'ICICI Prudential AMC',
    instrumentName: 'ICICI Prudential Liquid Fund Direct-Growth',
    expectedReturn: 7.12,
    instantLiquidity: 'Instant ATM withdrawal debit card + Instant ₹50k online',
    lockInPeriod: '0 Days (7-day graded exit load)',
    minInvestment: 100,
    rating: 4.8,
    features: [
      'ICICI Prudential Insta-Card for instant ATM cash withdrawals',
      'Largest AUM in category (>₹45,000 Cr) with extreme liquidity',
      'Low volatility with ultra-short average maturity (<45 days)',
    ],
    bestFor: 'Instant ATM card access on mutual fund reserves',
    taxImplication: 'Taxed at applicable slab rate',
    discountText: 'Free Insta-Redemption Debit Card option',
    sourceUrl: 'https://www.icicipruamc.com',
    affiliateCommission: '₹300 per verified onboarding + 0.15% AUM',
    priorityOrder: 3,
    isSponsored: true,
    isActive: true,
    updatedAt: new Date().toISOString(),
  },

  // --- HIGH-YIELD SAVINGS ACCOUNTS (Tier 1: Instant Access - 20%) ---
  {
    id: 'savings-idfc',
    category: 'SAVINGS_ACCOUNT',
    provider: 'IDFC FIRST Bank',
    instrumentName: 'IDFC FIRST Bank WOW Savings Account',
    expectedReturn: 7.25,
    instantLiquidity: 'Instant UPI, IMPS, ATM (24x7 0-second access)',
    lockInPeriod: '0 Days (Completely liquid)',
    minInvestment: 10000,
    rating: 4.9,
    features: [
      'Monthly interest compounding credit directly into account',
      'Zero charges on 28 essential banking services',
      'Unlimited free domestic ATM withdrawals with Visa Signature Card',
      'DICGC insurance coverage up to ₹5,00,000 per depositor',
    ],
    bestFor: 'Day-to-day instant UPI liquidity with highest savings interest',
    taxImplication: 'Section 80TTA allows deduction up to ₹10,000 on savings interest',
    discountText: 'Exclusive 7.25% p.a. with Monthly Interest Payout',
    sourceUrl: 'https://www.idfcfirstbank.com',
    affiliateCommission: '₹550 per funded digital savings account',
    priorityOrder: 4,
    isSponsored: true,
    isActive: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'savings-kotak811',
    category: 'SAVINGS_ACCOUNT',
    provider: 'Kotak Mahindra Bank',
    instrumentName: 'Kotak 811 Super Zero-Balance A/c',
    expectedReturn: 7.00,
    instantLiquidity: 'Instant Digital UPI / Virtual Debit Card',
    lockInPeriod: '0 Days (Zero balance requirement)',
    minInvestment: 0,
    rating: 4.7,
    features: [
      'Zero Minimum Balance commitment forever',
      'ActivMoney sweep feature automatically earns FD rates on idle balance',
      'Instant 5-minute video KYC account opening',
      'DICGC backed safe banking up to ₹5 Lakh',
    ],
    bestFor: 'Zero balance flexibility with auto sweep-in FD interest',
    taxImplication: 'Interest deductible up to ₹10,000 under Sec 80TTA',
    discountText: 'Zero Balance Forever • 5-min Video KYC setup',
    sourceUrl: 'https://www.kotak.com',
    affiliateCommission: '₹350 per verified digital account open',
    priorityOrder: 5,
    isSponsored: false,
    isActive: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'savings-indusind',
    category: 'SAVINGS_ACCOUNT',
    provider: 'IndusInd Bank',
    instrumentName: 'Indus Multiplier Max Savings Account',
    expectedReturn: 7.50,
    instantLiquidity: 'Instant UPI / Debit Card with auto un-sweep',
    lockInPeriod: '0 Days (Flexible sweep)',
    minInvestment: 10000,
    rating: 4.7,
    features: [
      'Automated sweep-in threshold triggers at ₹20,000 balance',
      'Smart-break feature: sweeps in ₹1,000 units on deficit without penalizing the rest',
      'Complimentary lounge access & fuel surcharge waiver',
    ],
    bestFor: 'Automated high-yield sweep without manual FD booking',
    taxImplication: 'Savings interest eligible for 80TTA deduction',
    discountText: 'Earn up to 7.50% via automated Multiplier Sweep',
    sourceUrl: 'https://www.indusind.com',
    affiliateCommission: '₹400 per account activation',
    priorityOrder: 6,
    isSponsored: false,
    isActive: true,
    updatedAt: new Date().toISOString(),
  },

  // --- SWEEP-IN FIXED DEPOSITS (Tier 3: Yield Enhancer - 30%) ---
  {
    id: 'sweep-hdfc',
    category: 'SWEEP_FD',
    provider: 'HDFC Bank',
    instrumentName: 'HDFC Bank Multi-Currency Sweep-In FD',
    expectedReturn: 7.10,
    instantLiquidity: 'Instant Auto-Sweep on Cheque, ATM or Netbanking deficit',
    lockInPeriod: 'Flexible (Breaks only required unit)',
    minInvestment: 25000,
    rating: 4.8,
    features: [
      'Automatically linked to your HDFC savings or salary account',
      'LIFO (Last In First Out) sweep rule minimizes interest loss',
      'Zero penalty on un-swept fixed deposit balance',
    ],
    bestFor: 'Existing HDFC salary account holders needing auto-backed liquidity',
    taxImplication: 'TDS applicable if annual FD interest exceeds ₹40,000',
    discountText: 'Senior citizens get +0.50% extra (7.60% p.a.)',
    sourceUrl: 'https://www.hdfcbank.com',
    affiliateCommission: '₹450 per linked FD booking',
    priorityOrder: 7,
    isSponsored: false,
    isActive: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'sweep-sbi',
    category: 'SWEEP_FD',
    provider: 'State Bank of India',
    instrumentName: 'SBI Multi Option Deposit Scheme (MODS)',
    expectedReturn: 7.00,
    instantLiquidity: 'Instant auto break in units of ₹1,000 via ATM or UPI',
    lockInPeriod: '1 Year to 5 Years (Liquid auto-break anytime)',
    minInvestment: 10000,
    rating: 4.9,
    features: [
      'Sovereign-backed maximum banking safety (D-SIB bank)',
      'Premature withdrawal allowed in multiples of ₹1,000 without breaking full deposit',
      'Loan facility available up to 90% of MODS balance without closing',
    ],
    bestFor: 'Ultimate institutional safety for capital-conscious users',
    taxImplication: 'Interest taxed at marginal slab rates',
    discountText: 'India’s safest Tier-1 Sovereign Backed Bank',
    sourceUrl: 'https://onlinesbi.sbi',
    affiliateCommission: '₹250 per account linkage',
    priorityOrder: 8,
    isSponsored: false,
    isActive: true,
    updatedAt: new Date().toISOString(),
  },

  // --- ARBITRAGE FUNDS (Tier 3 Alternative: Tax-Efficient Yield) ---
  {
    id: 'arbitrage-tata',
    category: 'ARBITRAGE',
    provider: 'Tata Mutual Fund',
    instrumentName: 'Tata Arbitrage Fund Direct-Growth',
    expectedReturn: 7.45,
    instantLiquidity: 'T+1 Working Day redemption',
    lockInPeriod: '0 Days (Exit load 0.25% only if redeemed within 15 days)',
    minInvestment: 5000,
    rating: 4.8,
    features: [
      'Zero directional equity risk: simultaneous cash market buy and futures sell',
      'Taxed as Equity Mutual Fund: STCG only 20% vs up to 39% slab rate on debt/FD',
      'Delivers post-tax return superior to bank FDs for 30%+ tax brackets',
    ],
    bestFor: 'High tax bracket earners (>15 Lakh) seeking post-tax liquid efficiency',
    taxImplication: 'Equity taxation: 20% STCG if held < 1 year (Massive tax saving vs 30% slab)',
    discountText: 'Huge Tax Advantage: Only 20% STCG vs 30%+ slab rate',
    sourceUrl: 'https://www.tatamutualfund.com',
    affiliateCommission: '0.25% AUM Trail',
    priorityOrder: 9,
    isSponsored: true,
    isActive: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'arbitrage-kotak',
    category: 'ARBITRAGE',
    provider: 'Kotak Mutual Fund',
    instrumentName: 'Kotak Equity Arbitrage Fund Direct-Growth',
    expectedReturn: 7.35,
    instantLiquidity: 'T+1 Working Day payout',
    lockInPeriod: '0 Days (Exit load 0.25% if redeemed within 30 days)',
    minInvestment: 1000,
    rating: 4.7,
    features: [
      'Consistent track record over 10+ years across bull and bear markets',
      'Hedging ratio maintained above 65% for statutory equity status',
      'Low volatility with risk profile similar to Liquid Funds',
    ],
    bestFor: 'Tax-sheltered 6-to-12 month emergency parking',
    taxImplication: 'Taxed as equity: 20% STCG',
    discountText: 'Consistent track record over 10+ years',
    sourceUrl: 'https://www.kotakmf.com',
    affiliateCommission: '0.20% AUM Trail',
    priorityOrder: 10,
    isSponsored: false,
    isActive: true,
    updatedAt: new Date().toISOString(),
  },
];

/**
 * Fetch emergency investment deals with Redis caching and DB fallback.
 */
export async function getBestEmergencyDeals(
  category?: string,
  includeInactive = false
): Promise<EmergencyDeal[]> {
  const cacheKey = CacheKey.emergencyDeals(category || 'all');

  return cached(
    cacheKey,
    async () => {
      let deals: EmergencyDeal[] = [];

      try {
        const rows = await db.marketData.findMany({
          where: { type: 'EMERGENCY_DEAL' },
        });

        if (rows.length > 0) {
          deals = rows
            .map((r) => {
              try {
                return JSON.parse(r.data) as EmergencyDeal;
              } catch {
                return null;
              }
            })
            .filter((d): d is EmergencyDeal => d !== null);

          if (category && category !== 'all') {
            deals = deals.filter((d) => d.category.toUpperCase() === category.toUpperCase());
          }
        }
      } catch {
        // Fallback to memory defaults
      }

      if (deals.length === 0) {
        deals = category && category !== 'all'
          ? TOP_MARKET_EMERGENCY_DEALS.filter((d) => d.category.toUpperCase() === category.toUpperCase())
          : TOP_MARKET_EMERGENCY_DEALS;

        // Seed into DB
        for (const deal of deals) {
          await db.marketData
            .upsert({
              where: { type_code: { type: 'EMERGENCY_DEAL', code: deal.id } },
              create: {
                type: 'EMERGENCY_DEAL',
                code: deal.id,
                name: deal.instrumentName,
                data: JSON.stringify(deal),
              },
              update: {
                name: deal.instrumentName,
                data: JSON.stringify(deal),
              },
            })
            .catch(() => {});
        }
      }

      // Filter active (unless admin requested all)
      let result = includeInactive ? deals : deals.filter((d) => d.isActive !== false);

      // Sort by admin priorityOrder ascending, with sponsored items prioritized if same order
      result.sort((a, b) => {
        if (a.isSponsored && !b.isSponsored) return -1;
        if (!a.isSponsored && b.isSponsored) return 1;
        return (a.priorityOrder ?? 99) - (b.priorityOrder ?? 99);
      });

      return result;
    },
    TTL.EMERGENCY_DEALS
  );
}

/**
 * Save or update an emergency deal (Used by Admin Panel)
 */
export async function saveAdminEmergencyDeal(deal: EmergencyDeal): Promise<EmergencyDeal> {
  const updatedDeal = { ...deal, updatedAt: new Date().toISOString() };

  await db.marketData.upsert({
    where: { type_code: { type: 'EMERGENCY_DEAL', code: deal.id } },
    create: {
      type: 'EMERGENCY_DEAL',
      code: deal.id,
      name: deal.instrumentName,
      data: JSON.stringify(updatedDeal),
    },
    update: {
      name: deal.instrumentName,
      data: JSON.stringify(updatedDeal),
    },
  });

  // Invalidate Redis cache to immediately reflect updates to users
  try {
    const { redis } = await import('@/lib/redis');
    await redis.del(CacheKey.emergencyDeals('all'));
    await redis.del(CacheKey.emergencyDeals('savings_account'));
    await redis.del(CacheKey.emergencyDeals('liquid_mf'));
    await redis.del(CacheKey.emergencyDeals('sweep_fd'));
    await redis.del(CacheKey.emergencyDeals('arbitrage'));
  } catch {}

  return updatedDeal;
}

/**
 * Delete an emergency deal (Used by Admin Panel)
 */
export async function deleteAdminEmergencyDeal(dealId: string): Promise<void> {
  await db.marketData.deleteMany({
    where: { type: 'EMERGENCY_DEAL', code: dealId },
  });

  try {
    const { redis } = await import('@/lib/redis');
    await redis.del(CacheKey.emergencyDeals('all'));
    await redis.del(CacheKey.emergencyDeals('savings_account'));
    await redis.del(CacheKey.emergencyDeals('liquid_mf'));
    await redis.del(CacheKey.emergencyDeals('sweep_fd'));
    await redis.del(CacheKey.emergencyDeals('arbitrage'));
  } catch {}
}

/**
 * Synchronize / Refresh emergency deals in marketData
 */
export async function refreshEmergencyDealsInMarket(): Promise<{ count: number; refreshedAt: string }> {
  for (const deal of TOP_MARKET_EMERGENCY_DEALS) {
    const updatedDeal = { ...deal, updatedAt: new Date().toISOString() };
    await db.marketData
      .upsert({
        where: { type_code: { type: 'EMERGENCY_DEAL', code: deal.id } },
        create: {
          type: 'EMERGENCY_DEAL',
          code: deal.id,
          name: deal.instrumentName,
          data: JSON.stringify(updatedDeal),
        },
        update: {
          name: deal.instrumentName,
          data: JSON.stringify(updatedDeal),
        },
      })
      .catch(() => {});
  }

  try {
    const { redis } = await import('@/lib/redis');
    await redis.del(CacheKey.emergencyDeals('all'));
    await redis.del(CacheKey.emergencyDeals('savings_account'));
    await redis.del(CacheKey.emergencyDeals('liquid_mf'));
    await redis.del(CacheKey.emergencyDeals('sweep_fd'));
    await redis.del(CacheKey.emergencyDeals('arbitrage'));
  } catch {}

  return {
    count: TOP_MARKET_EMERGENCY_DEALS.length,
    refreshedAt: new Date().toISOString(),
  };
}
