import { requireUserId, fail, ok } from '@/lib/api/responses';
import { db } from '@/lib/db';
import { redis, CacheKey, checkRateLimit, getRateLimitStatus } from '@/lib/redis';
import { queryMultiAI } from '@/lib/ai/multi-provider';
import { formatINR } from '@/lib/calculators';
import type { RiskLevel } from '@/types';

export type PortfolioCheckReport = {
  healthScore: number; // 0 - 100
  status: 'EXCELLENT' | 'HEALTHY' | 'REBALANCING_RECOMMENDED' | 'HIGH_CONCENTRATION_RISK';
  executiveSummary: string;
  currentAllocation: {
    equityPct: number;
    debtPct: number;
    goldPct: number;
    otherPct: number;
  };
  targetAllocation: {
    equityPct: number;
    debtPct: number;
    goldPct: number;
    otherPct: number;
  };
  strengths: string[];
  risks: string[];
  rebalancingActions: Array<{
    title: string;
    description: string;
    priority: 'HIGH' | 'MEDIUM' | 'LOW';
    suggestedAmount?: string;
  }>;
  taxHarvesting: string[];
  checkedAt: string;
};

// Target asset allocation based on user risk level
function getTargetAllocation(risk: RiskLevel) {
  switch (risk) {
    case 'CONSERVATIVE':
      return { equityPct: 30, debtPct: 60, goldPct: 10, otherPct: 0 };
    case 'AGGRESSIVE':
      return { equityPct: 75, debtPct: 20, goldPct: 5, otherPct: 0 };
    case 'MODERATE':
    default:
      return { equityPct: 60, debtPct: 30, goldPct: 10, otherPct: 0 };
  }
}

// Get remaining monthly limit for FREE users
async function getMonthlyLimitStatus(userId: string, plan: string) {
  if (plan !== 'FREE') {
    return { allowed: true, remaining: 999, limit: 999, resetAt: 0 };
  }

  return getRateLimitStatus(userId, 'portfolio_ai_check_monthly', 2, 30 * 86400);
}

export async function GET() {
  const auth = await requireUserId();
  if ('error' in auth) return auth.error;

  const user = await db.user.findUnique({
    where: { id: auth.userId },
    select: { id: true, plan: true },
  }).catch(() => null);

  const userId = auth.userId;
  const userPlan = (user?.plan || auth.user?.plan || 'FREE') as 'FREE' | 'PRO' | 'ELITE';

  const limitStatus = await getMonthlyLimitStatus(userId, userPlan);

  // 1. Try Redis cache
  try {
    const cached = await redis.get<PortfolioCheckReport>(CacheKey.portfolioCheck(userId));
    if (cached) {
      return ok({
        report: cached,
        remaining: limitStatus.remaining,
        limit: limitStatus.limit,
        resetAt: limitStatus.resetAt,
        plan: userPlan,
        cached: true,
      });
    }
  } catch {}

  // 2. Fallback to DB
  try {
    const row = await db.marketData.findUnique({
      where: { type_code: { type: 'PORTFOLIO_CHECK', code: userId } },
    });

    if (row && row.data) {
      const report = JSON.parse(row.data) as PortfolioCheckReport;
      // Re-populate redis
      try {
        await redis.setex(CacheKey.portfolioCheck(userId), 604800, JSON.stringify(report));
      } catch {}

      return ok({
        report,
        remaining: limitStatus.remaining,
        limit: limitStatus.limit,
        resetAt: limitStatus.resetAt,
        plan: userPlan,
        cached: true,
      });
    }
  } catch {}

  return ok({
    report: null,
    remaining: limitStatus.remaining,
    limit: limitStatus.limit,
    resetAt: limitStatus.resetAt,
    plan: userPlan,
    cached: false,
  });
}

export async function POST() {
  const auth = await requireUserId();
  if ('error' in auth) return auth.error;

  const user = await db.user.findUnique({
    where: { id: auth.userId },
    select: { id: true, name: true, plan: true, riskLevel: true, taxRegime: true },
  }).catch(() => null);

  const userId = auth.userId;
  const userPlan = (user?.plan || auth.user?.plan || 'FREE') as 'FREE' | 'PRO' | 'ELITE';
  const userRisk = (user?.riskLevel || 'MODERATE') as RiskLevel;
  const userTax = user?.taxRegime || 'NEW';

  // 1. Check Rate Limit for FREE users: Only 2 checks allowed in 30 days
  let limitRemaining = 999;
  let resetAtTimestamp = 0;

  if (userPlan === 'FREE') {
    const limitRes = await checkRateLimit(
      userId,
      'portfolio_ai_check_monthly',
      2, // Max 2 per month
      30 * 86400 // 30 days window in seconds
    );

    if (!limitRes.allowed) {
      const daysLeft = Math.max(1, Math.ceil((limitRes.resetAt - Date.now()) / (1000 * 60 * 60 * 24)));
      return Response.json(
        {
          success: false,
          error: 'Free plan monthly limit reached',
          message: `Free accounts are allowed 2 AI Portfolio Checks per month. You have used both checks for this 30-day window. Resets in ${daysLeft} days. Upgrade to Pro for unlimited AI portfolio checks.`,
          remaining: 0,
          resetAt: limitRes.resetAt,
          plan: 'FREE',
        },
        { status: 429 }
      );
    }

    limitRemaining = limitRes.remaining;
    resetAtTimestamp = limitRes.resetAt;
  }

  // 2. Fetch user's holdings
  const holdings = await db.investment.findMany({
    where: { userId, status: { not: 'SOLD' } },
  });

  if (holdings.length === 0) {
    return fail(
      'Your portfolio has no active holdings. Please add your investments or upload a statement first before running the AI Portfolio Check.',
      400
    );
  }

  // 3. Compute Portfolio Analytics
  const totalInvested = holdings.reduce((sum, h) => sum + h.amount, 0);
  const totalValue = holdings.reduce((sum, h) => sum + (h.currentValue ?? h.amount), 0);
  const totalGain = totalValue - totalInvested;
  const returnPct = totalInvested > 0 ? (totalGain / totalInvested) * 100 : 0;

  const equityValue = holdings
    .filter((h) => ['MUTUAL_FUND', 'STOCK', 'ELSS'].includes(h.type))
    .reduce((sum, h) => sum + (h.currentValue ?? h.amount), 0);

  const debtValue = holdings
    .filter((h) => ['FD', 'RD', 'BOND', 'PPF', 'NPS'].includes(h.type))
    .reduce((sum, h) => sum + (h.currentValue ?? h.amount), 0);

  const goldValue = holdings
    .filter((h) => ['SGB'].includes(h.type))
    .reduce((sum, h) => sum + (h.currentValue ?? h.amount), 0);

  const otherValue = Math.max(0, totalValue - (equityValue + debtValue + goldValue));

  const equityPct = totalValue > 0 ? Math.round((equityValue / totalValue) * 100) : 0;
  const debtPct = totalValue > 0 ? Math.round((debtValue / totalValue) * 100) : 0;
  const goldPct = totalValue > 0 ? Math.round((goldValue / totalValue) * 100) : 0;
  const otherPct = Math.max(0, 100 - (equityPct + debtPct + goldPct));

  const targetAlloc = getTargetAllocation(userRisk);

  // Check largest single holding concentration
  const sortedByValue = [...holdings].sort(
    (a, b) => (b.currentValue ?? b.amount) - (a.currentValue ?? a.amount)
  );
  const topHolding = sortedByValue[0];
  const topHoldingVal = topHolding ? (topHolding.currentValue ?? topHolding.amount) : 0;
  const topHoldingPct = totalValue > 0 ? Math.round((topHoldingVal / totalValue) * 100) : 0;

  // 4. Determine Health Score & Status
  let healthScore = 88;
  const diffEquity = Math.abs(equityPct - targetAlloc.equityPct);
  const diffDebt = Math.abs(debtPct - targetAlloc.debtPct);

  if (diffEquity > 20 || diffDebt > 20) healthScore -= 15;
  else if (diffEquity > 10 || diffDebt > 10) healthScore -= 8;

  if (topHoldingPct > 35) healthScore -= 15;
  else if (topHoldingPct > 25) healthScore -= 8;

  if (holdings.length < 3) healthScore -= 10;
  if (totalGain < 0) healthScore -= 5;

  healthScore = Math.max(45, Math.min(98, healthScore));

  let status: PortfolioCheckReport['status'] = 'HEALTHY';
  if (topHoldingPct > 30) status = 'HIGH_CONCENTRATION_RISK';
  else if (diffEquity > 15 || diffDebt > 15) status = 'REBALANCING_RECOMMENDED';
  else if (healthScore >= 85) status = 'EXCELLENT';

  // 5. Build AI Diagnostics Prompt
  const prompt = `Analyze this Indian investor's portfolio:
Investor Risk Level: ${userRisk}
Total Invested: Rs. ${Math.round(totalInvested).toLocaleString('en-IN')}
Current Value: Rs. ${Math.round(totalValue).toLocaleString('en-IN')} (Gain: Rs. ${Math.round(totalGain).toLocaleString('en-IN')}, ${returnPct.toFixed(1)}%)
Holdings Count: ${holdings.length}
Largest Single Asset: ${topHolding?.name || 'N/A'} representing ${topHoldingPct}% of total portfolio.
Current Asset Allocation:
- Equity: ${equityPct}% (Target: ${targetAlloc.equityPct}%)
- Debt & FDs: ${debtPct}% (Target: ${targetAlloc.debtPct}%)
- Gold & SGB: ${goldPct}% (Target: ${targetAlloc.goldPct}%)
- Others: ${otherPct}%

Provide 3 concise strengths, 2-3 specific risk factors, and 3 actionable rebalancing steps in rupee terms.`;

  let aiSummary = '';
  try {
    const aiResult = await queryMultiAI({
      prompt,
      systemPrompt:
        'You are DhanAI Senior Portfolio Health & Asset Rebalancing Analyst. Be concise, mathematically accurate in Indian Rupees, and adhere to SEBI diversification norms.',
      userKey: userId,
    });
    aiSummary = aiResult.response;
  } catch {}

  // 6. Assemble Structured Report
  const strengths: string[] = [];
  if (totalGain > 0) strengths.push(`Positive wealth compounding: Net returns of ${formatINR(totalGain)} (${returnPct.toFixed(1)}%).`);
  if (equityPct >= 40) strengths.push(`Healthy inflation-beating equity engine (${equityPct}%) powering long-term corpus growth.`);
  if (debtPct >= 15) strengths.push(`Capital preservation safety cushion in fixed income & debt (${debtPct}%).`);
  if (goldPct >= 5) strengths.push(`Strategic gold hedge (${goldPct}%) shielding against rupee depreciation.`);
  if (strengths.length < 2) strengths.push('Good foundation established with active holdings tracked.');

  const risks: string[] = [];
  if (topHoldingPct > 25 && topHolding) {
    risks.push(`Concentration Risk: "${topHolding.name}" accounts for ${topHoldingPct}% of total wealth. Ideal single asset cap is under 20%.`);
  }
  if (diffEquity > 15) {
    risks.push(
      `Equity Allocation Deviation: Current equity (${equityPct}%) deviates significantly from recommended target (${targetAlloc.equityPct}%).`
    );
  }
  if (debtPct < 10) {
    risks.push('Low Debt Cushion: Debt exposure is under 10%, leaving your portfolio vulnerable to sudden market corrections.');
  }
  if (holdings.length < 4) {
    risks.push(`Low Breadth: Only ${holdings.length} investment(s) tracked. Consider spreading capital across diversified mutual funds.`);
  }

  const rebalancingActions: PortfolioCheckReport['rebalancingActions'] = [];

  if (diffEquity > 10) {
    const direction = equityPct > targetAlloc.equityPct ? 'Trim' : 'Increase';
    const amountVal = Math.round((Math.abs(diffEquity) / 100) * totalValue);
    rebalancingActions.push({
      title: `${direction} Equity Allocation towards ${targetAlloc.equityPct}%`,
      description: `${direction} ${formatINR(amountVal)} in equity mutual funds / large-cap index funds to achieve your target ${userRisk.toLowerCase()} profile.`,
      priority: 'HIGH' as const,
      suggestedAmount: formatINR(amountVal),
    });
  }

  if (diffDebt > 10) {
    const direction = debtPct < targetAlloc.debtPct ? 'Add' : 'Rebalance';
    const amountVal = Math.round((Math.abs(diffDebt) / 100) * totalValue);
    rebalancingActions.push({
      title: `${direction} Debt & Fixed Income Buffer`,
      description: `Target debt allocation is ${targetAlloc.debtPct}%. Deploy ${formatINR(amountVal)} into high-quality Short Duration Debt Funds, Arbitrage Funds, or Corporate FDs (7.2%+ p.a.).`,
      priority: 'HIGH' as const,
      suggestedAmount: formatINR(amountVal),
    });
  }

  if (goldPct < targetAlloc.goldPct && targetAlloc.goldPct > 0) {
    const amountVal = Math.round(((targetAlloc.goldPct - goldPct) / 100) * totalValue);
    rebalancingActions.push({
      title: 'Top Up Sovereign Gold Bonds (SGB) or Gold ETF',
      description: `Increase gold hedge by ${formatINR(amountVal)} to achieve the recommended ${targetAlloc.goldPct}% portfolio allocation.`,
      priority: 'MEDIUM' as const,
      suggestedAmount: formatINR(amountVal),
    });
  }

  if (rebalancingActions.length === 0) {
    rebalancingActions.push({
      title: 'Maintain Current Disciplined SIP Strategy',
      description: 'Your asset allocation is currently well-aligned with your target profile. Continue scheduled SIPs and review every quarter.',
      priority: 'MEDIUM' as const,
    });
  }

  rebalancingActions.push({
    title: 'Review Annual LTCG Tax-Free Exemption',
    description: 'Under Section 112A, long-term capital gains up to ₹1,25,000 per financial year are completely tax-exempt. Harvest gains annually to reset your cost base.',
    priority: 'LOW' as const,
  });

  const taxHarvesting = [
    'Annual LTCG Harvesting: Realize up to ₹1,25,000 in equity mutual fund gains every March to lock in zero capital gains tax.',
    userTax === 'OLD'
      ? 'Section 80C Opportunity: If investing in mutual funds, direct up to ₹1.5 Lakh toward ELSS to save up to ₹46,800 in tax.'
      : 'New Tax Regime Advantage: Enjoy lower slab rates with no lock-in requirement on your equity holdings.',
  ];

  const executiveSummary =
    aiSummary && aiSummary.length > 50 && aiSummary.length < 500
      ? aiSummary.replace(/\*/g, '')
      : `Portfolio health is rated ${healthScore}/100 with ${formatINR(totalValue)} across ${holdings.length} holding(s). Asset allocation stands at ${equityPct}% Equity, ${debtPct}% Debt, and ${goldPct}% Gold. Rebalancing alignment with your ${userRisk} target allocation will optimize risk-adjusted returns.`;

  const report: PortfolioCheckReport = {
    healthScore,
    status,
    executiveSummary,
    currentAllocation: { equityPct, debtPct, goldPct, otherPct },
    targetAllocation: targetAlloc,
    strengths,
    risks,
    rebalancingActions,
    taxHarvesting,
    checkedAt: new Date().toISOString(),
  };

  // 7. Save to Database (market_data table under type: 'PORTFOLIO_CHECK', code: userId)
  await db.marketData.upsert({
    where: { type_code: { type: 'PORTFOLIO_CHECK', code: userId } },
    create: {
      type: 'PORTFOLIO_CHECK',
      code: userId,
      name: 'AI Portfolio Check Report',
      data: JSON.stringify(report),
    },
    update: {
      data: JSON.stringify(report),
    },
  });

  // 8. Cache in Redis with 7-day TTL
  try {
    await redis.setex(CacheKey.portfolioCheck(userId), 604800, JSON.stringify(report));
  } catch {}

  return ok({
    report,
    remaining: limitRemaining,
    limit: userPlan === 'FREE' ? 2 : 999,
    resetAt: resetAtTimestamp,
    plan: userPlan,
  });
}
