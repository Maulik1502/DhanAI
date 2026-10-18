import { requireUserId, fail, ok } from '@/lib/api/responses';
import { db } from '@/lib/db';
import { redis, CacheKey, checkRateLimit, getRateLimitStatus } from '@/lib/redis';
import { queryMultiAI } from '@/lib/ai/multi-provider';
import { formatINR, toMonthly } from '@/lib/calculators';
import { getInsuranceCopilotConfig } from '@/lib/insurance/copilot-config';

export type InsuranceCopilotReport = {
  healthScore: number; // 0 - 100
  status: 'OPTIMAL' | 'ADEQUATELY_COVERED' | 'PARTIALLY_PROTECTED' | 'CRITICAL_GAP';
  executiveSummary: string;
  termAnalysis: {
    recommendedCover: number;
    activeCover: number;
    gap: number;
    multiplierText: string;
    suggestedAction: string;
    estimatedAnnualPremium: number;
  };
  healthAnalysis: {
    recommendedBase: number;
    recommendedSuperTopUp: number;
    totalRecommended: number;
    activeCover: number;
    gap: number;
    isMetro: boolean;
    suggestedAction: string;
    estimatedAnnualPremium: number;
  };
  criticalAndAccident: {
    recommendedPersonalAccident: number;
    recommendedCriticalIllness: number;
    rationale: string;
  };
  risksIdentified: string[];
  priorityActions: Array<{
    title: string;
    description: string;
    priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
    estimatedCost: string;
    targetType: 'TERM' | 'HEALTH' | 'ACCIDENT' | 'TAX';
  }>;
  taxOptimization: string[];
  checkedAt: string;
};

// Calculate monthly rate limit status
async function getMonthlyLimitStatus(userId: string, plan: 'FREE' | 'PRO' | 'ELITE') {
  const config = await getInsuranceCopilotConfig();
  const limit =
    plan === 'FREE'
      ? config.freeMonthlyLimit
      : plan === 'PRO'
      ? config.proMonthlyLimit
      : config.eliteMonthlyLimit;

  return getRateLimitStatus(userId, 'insurance_copilot_monthly', limit, 30 * 86400);
}

export async function GET() {
  const auth = await requireUserId();
  if ('error' in auth) return auth.error;

  const user = await db.user.findUnique({
    where: { id: auth.userId },
    select: { id: true, plan: true },
  }).catch(() => null);

  const userId = auth.userId;
  const userPlan = (user?.plan || (auth.user as any)?.plan || 'FREE') as 'FREE' | 'PRO' | 'ELITE';

  const limitStatus = await getMonthlyLimitStatus(userId, userPlan);

  // 1. Check Redis Cache
  try {
    const cached = await redis.get<InsuranceCopilotReport>(CacheKey.insuranceCopilot(userId));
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

  // 2. Check Database Fallback
  try {
    const row = await db.marketData.findUnique({
      where: { type_code: { type: 'INSURANCE_COPILOT', code: userId } },
    });

    if (row && row.data) {
      const report = JSON.parse(row.data) as InsuranceCopilotReport;
      // Re-populate redis
      try {
        await redis.setex(CacheKey.insuranceCopilot(userId), 604800, JSON.stringify(report));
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
    select: {
      id: true,
      name: true,
      plan: true,
      age: true,
      gender: true,
      cityType: true,
      occupation: true,
      maritalStatus: true,
      dependents: true,
      dependentDetails: true,
      spouseDependent: true,
      parentsDependent: true,
      childrenCount: true,
      hasActiveLoans: true,
      taxRegime: true,
    },
  }).catch(() => null);

  const userId = auth.userId;
  const userPlan = (user?.plan || (auth.user as any)?.plan || 'FREE') as 'FREE' | 'PRO' | 'ELITE';
  const userName = user?.name || 'Investor';

  // Credit Gate: Check and deduct credit for Insurance Co-Pilot usage
  const { checkAndDeductCredits } = await import('@/lib/credits/gate');
  const gate = await checkAndDeductCredits(userId, userPlan, 'INSURANCE_COPILOT');
  if (!gate.allowed) {
    return Response.json(
      {
        success: false,
        error: gate.reason,
        code: 'CREDITS_EXHAUSTED',
        balance: gate.balance,
        nextTopUpDate: gate.nextTopUpDate,
      },
      { status: 402 }
    );
  }

  // 1. Check Rate Limit using Admin-configured limits
  const config = await getInsuranceCopilotConfig();
  const limit =
    userPlan === 'FREE'
      ? config.freeMonthlyLimit
      : userPlan === 'PRO'
      ? config.proMonthlyLimit
      : config.eliteMonthlyLimit;

  let limitRemaining = 999;
  let resetAtTimestamp = 0;

  if (limit < 999) {
    const limitRes = await checkRateLimit(
      userId,
      'insurance_copilot_monthly',
      limit,
      30 * 86400 // 30 days rolling window
    );

    if (!limitRes.allowed) {
      const daysLeft = Math.max(1, Math.ceil((limitRes.resetAt - Date.now()) / (1000 * 60 * 60 * 24)));
      return Response.json(
        {
          success: false,
          error: 'Monthly limit reached',
          message: `${userPlan} accounts are allowed ${limit} Protection Co-pilot check${
            limit > 1 ? 's' : ''
          } per month. You have reached your quota for this 30-day window. Resets in ${daysLeft} days. Upgrade to Pro for increased or unlimited access.`,
          remaining: 0,
          limit,
          resetAt: limitRes.resetAt,
          plan: userPlan,
        },
        { status: 429 }
      );
    }

    limitRemaining = limitRes.remaining;
    resetAtTimestamp = limitRes.resetAt;
  }

  // 2. Fetch full user financial and insurance context
  const [incomes, expenses, insurances, investments, emergencyFund] = await Promise.all([
    db.income.findMany({ where: { userId, isActive: true } }).catch(() => []),
    db.expense.findMany({ where: { userId, isActive: true } }).catch(() => []),
    db.insurance.findMany({ where: { userId } }).catch(() => []),
    db.investment.findMany({ where: { userId, status: { not: 'SOLD' } } }).catch(() => []),
    db.emergencyFund.findUnique({ where: { userId } }).catch(() => null),
  ]);

  // Aggregate financial metrics
  const annualIncome = incomes.reduce(
    (sum, item) => sum + toMonthly(item.amount, item.frequency) * 12,
    0
  ) || 1200000;

  const annualExpenses = expenses.reduce(
    (sum, item) => sum + toMonthly(item.amount, item.frequency) * 12,
    0
  ) || 600000;

  const totalEmi = expenses
    .filter((e) => e.isEMI)
    .reduce((sum, item) => sum + toMonthly(item.amount, item.frequency), 0);

  const estimatedLoans = totalEmi > 0 ? totalEmi * 60 : user?.hasActiveLoans ? 2500000 : 0;
  const netWorth = investments.reduce((sum, i) => sum + (i.currentValue ?? i.amount), 0);
  const emergencyCash = emergencyFund?.currentAmount || 0;

  const dependentsCount =
    (user?.dependents || 0) +
    (user?.childrenCount || 0) +
    (user?.spouseDependent ? 1 : 0) +
    (user?.parentsDependent ? 1 : 0);

  const userAge = user?.age || 30;
  const isMetro = user?.cityType === 'METRO';

  // 3. Mathematical baseline sizing
  const termMultiplier = userAge <= 35 ? 20 : userAge <= 45 ? 15 : 10;
  const recommendedTermCover = Math.max(
    5000000,
    annualIncome * termMultiplier + estimatedLoans - Math.min(netWorth * 0.3, 2000000)
  );

  const recommendedHealthBase = isMetro ? 1500000 : 1000000; // ₹15L Metro / ₹10L Non-Metro
  const recommendedSuperTopUp = dependentsCount >= 2 ? 10000000 : 5000000; // ₹1 Cr for family, ₹50L for individual
  const totalRecommendedHealth = recommendedHealthBase + recommendedSuperTopUp;

  const recommendedAccident = Math.round(annualIncome * 10);
  const recommendedCriticalIllness = Math.round(annualIncome * 2.5);

  // Active cover sums
  const activeTermCover = insurances
    .filter((i) => i.type === 'TERM' && i.status === 'ACTIVE')
    .reduce((s, i) => s + (i.coverAmount || 0), 0);

  const activeHealthCover = insurances
    .filter((i) => i.type === 'HEALTH' && i.status === 'ACTIVE')
    .reduce((s, i) => s + (i.coverAmount || 0), 0);

  const termGap = Math.max(0, recommendedTermCover - activeTermCover);
  const healthGap = Math.max(0, totalRecommendedHealth - activeHealthCover);

  // Health Score Calculation
  let healthScore = 95;
  if (termGap > 0) {
    const termShortfallPct = (termGap / recommendedTermCover) * 100;
    if (termShortfallPct > 70) healthScore -= 35;
    else if (termShortfallPct > 30) healthScore -= 20;
    else healthScore -= 10;
  }
  if (healthGap > 0) {
    const healthShortfallPct = (healthGap / totalRecommendedHealth) * 100;
    if (healthShortfallPct > 70) healthScore -= 30;
    else if (healthShortfallPct > 30) healthScore -= 15;
    else healthScore -= 8;
  }
  if (estimatedLoans > 0 && activeTermCover < estimatedLoans) {
    healthScore -= 15; // Vulnerability: Loans exceed life insurance
  }
  if (dependentsCount > 0 && activeTermCover === 0) {
    healthScore -= 10; // Breadwinner with dependents but zero term life
  }
  healthScore = Math.max(25, Math.min(98, healthScore));

  let status: InsuranceCopilotReport['status'] = 'OPTIMAL';
  if (healthScore < 50) status = 'CRITICAL_GAP';
  else if (healthScore < 75) status = 'PARTIALLY_PROTECTED';
  else if (healthScore < 90) status = 'ADEQUATELY_COVERED';

  // 4. Construct AI Prompt with Demographics
  const prompt = `Analyze this Indian investor's complete insurance protection profile:
- Investor: ${userName}, Age ${userAge}, Gender ${user?.gender || 'N/A'}, City ${user?.cityType || 'METRO'}
- Occupation: ${user?.occupation || 'Salaried Professional'}, Marital Status: ${user?.maritalStatus || 'N/A'}
- Dependents: ${dependentsCount} total (${user?.dependentDetails || 'Family members'}, Children: ${user?.childrenCount || 0}, Parents Dependent: ${user?.parentsDependent ? 'Yes' : 'No'}, Spouse Dependent: ${user?.spouseDependent ? 'Yes' : 'No'})
- Annual Income: Rs. ${Math.round(annualIncome).toLocaleString('en-IN')}
- Annual Living Expenses: Rs. ${Math.round(annualExpenses).toLocaleString('en-IN')}
- Outstanding Debt / Loan Liabilities: Rs. ${Math.round(estimatedLoans).toLocaleString('en-IN')} (Monthly EMI: Rs. ${Math.round(totalEmi).toLocaleString('en-IN')})
- Net Worth / Investments: Rs. ${Math.round(netWorth).toLocaleString('en-IN')}, Liquid Buffer: Rs. ${Math.round(emergencyCash).toLocaleString('en-IN')}
- Existing Active Insurance:
  * Term Life: Rs. ${Math.round(activeTermCover).toLocaleString('en-IN')} (Recommended: Rs. ${Math.round(recommendedTermCover).toLocaleString('en-IN')}, Gap: Rs. ${Math.round(termGap).toLocaleString('en-IN')})
  * Health Insurance: Rs. ${Math.round(activeHealthCover).toLocaleString('en-IN')} (Recommended Dual Layer: Rs. ${Math.round(totalRecommendedHealth).toLocaleString('en-IN')}, Gap: Rs. ${Math.round(healthGap).toLocaleString('en-IN')})
  * Existing Policies Count: ${insurances.filter((i) => i.status === 'ACTIVE').length}

Provide:
1. Concise executive diagnosis (2-3 sentences max)
2. 3 specific risks or protection vulnerabilities
3. 3 prioritized action items with estimated annual premiums in INR.`;

  let aiSummary = '';
  try {
    const aiRes = await queryMultiAI({
      prompt,
      systemPrompt: config.systemPromptTemplate,
      userKey: userId,
    });
    aiSummary = aiRes.response;
  } catch {}

  // Estimated annual premiums
  const estimatedTermPremium = Math.round(
    (termGap / 10000000) * (userAge < 35 ? 12000 : userAge < 45 ? 19000 : 34000)
  );
  const estimatedHealthPremium = Math.round(
    isMetro ? 18000 + (dependentsCount > 1 ? 9000 : 0) : 14000
  );

  // 5. Assemble Structured Report
  const risksIdentified: string[] = [];
  if (activeTermCover === 0 && dependentsCount > 0) {
    risksIdentified.push(
      `Zero Life Insurance Buffer: Your family has ${dependentsCount} dependent(s) but no active term cover. In an unforeseen event, income loss is unprotected.`
    );
  } else if (termGap > 0) {
    risksIdentified.push(
      `Term Protection Shortfall of ${formatINR(termGap)}: Current life cover does not adequately shield ongoing expenses (${formatINR(annualExpenses)}/yr) and loan liabilities (${formatINR(estimatedLoans)}).`
    );
  }

  if (activeHealthCover === 0) {
    risksIdentified.push(
      `Zero Personal Health Cover: Relying on corporate group cover poses major risk if you switch jobs, are laid off, or retire.`
    );
  } else if (healthGap > 0) {
    risksIdentified.push(
      `Catastrophic Medical Risk: Active health cover (${formatINR(activeHealthCover)}) is below the recommended ₹${Math.round(totalRecommendedHealth / 100000)} Lakhs dual-layer threshold required for critical hospitalization in ${isMetro ? 'Tier-1 Metros' : 'modern tertiary hospitals'}.`
    );
  }

  if (user?.parentsDependent) {
    risksIdentified.push(
      `Senior Citizen Parent Exposure: Parents should have a separate health policy rather than sharing a family floater to avoid premium loading for the entire family.`
    );
  }

  if (risksIdentified.length < 2) {
    risksIdentified.push(
      `Personal Accident & Disability Gap: Ensure you have permanent total and partial disability cover to protect future earning capability.`
    );
  }

  const priorityActions: InsuranceCopilotReport['priorityActions'] = [];

  if (termGap > 0) {
    priorityActions.push({
      title: `Secure ₹${(recommendedTermCover / 10000000).toFixed(1)} Cr Pure Term Plan`,
      description: `Purchase a plain vanilla term insurance plan up to age 60-65 with claim settlement ratio > 98%. Estimated annual premium: ~${formatINR(estimatedTermPremium)}/yr.`,
      priority: 'CRITICAL',
      estimatedCost: `~${formatINR(estimatedTermPremium)}/year`,
      targetType: 'TERM',
    });
  }

  if (healthGap > 0) {
    priorityActions.push({
      title: `Add ₹50L - ₹1 Cr Super Top-Up Health Policy`,
      description: `Pair your base cover with a high-deductible (₹10L) Super Top-up policy. This unlocks massive ₹1 Crore coverage at a very low cost (~₹4,500 - ₹7,000/yr).`,
      priority: 'HIGH',
      estimatedCost: '~₹5,500/year',
      targetType: 'HEALTH',
    });
  }

  priorityActions.push({
    title: `Add ₹${Math.round(recommendedAccident / 100000)} Lakh Personal Accident Cover`,
    description: `Protect your active income with a comprehensive accidental death and permanent total disability (PTD) policy.`,
    priority: 'MEDIUM',
    estimatedCost: '~₹2,500 - ₹3,500/year',
    targetType: 'ACCIDENT',
  });

  const taxOptimization = [
    `Section 80D Health Deduction: Claim up to ₹25,000 for self/family and an extra ₹50,000 for senior citizen parents (total ₹75,000 tax deduction).`,
    `Section 80C Term Life Exemption: Annual premium paid for pure term insurance qualifies for tax deduction up to ₹1,50,000 limit.`,
    `Preventive Health Checkup: Claim up to ₹5,000 within the 80D sub-limit for annual family health checkups.`,
  ];

  const executiveSummary =
    aiSummary && aiSummary.length > 60 && aiSummary.length < 600
      ? aiSummary.replace(/\*/g, '')
      : `Your family protection health score is rated ${healthScore}/100. Based on ${dependentsCount} dependent(s) and an annual income of ${formatINR(annualIncome)}, you require ${formatINR(recommendedTermCover)} Term Cover and ${formatINR(totalRecommendedHealth)} Health Cover. Addressing your ${formatINR(termGap)} life protection gap is top priority.`;

  const report: InsuranceCopilotReport = {
    healthScore,
    status,
    executiveSummary,
    termAnalysis: {
      recommendedCover: recommendedTermCover,
      activeCover: activeTermCover,
      gap: termGap,
      multiplierText: `${termMultiplier}x Annual Income (${formatINR(annualIncome)}) + Debt Cushion`,
      suggestedAction: termGap > 0 ? `Secure ${formatINR(termGap)} pure term life cover` : 'Term cover is 100% adequate',
      estimatedAnnualPremium: estimatedTermPremium,
    },
    healthAnalysis: {
      recommendedBase: recommendedHealthBase,
      recommendedSuperTopUp: recommendedSuperTopUp,
      totalRecommended: totalRecommendedHealth,
      activeCover: activeHealthCover,
      gap: healthGap,
      isMetro,
      suggestedAction: healthGap > 0 ? `Add ₹${Math.round(recommendedSuperTopUp / 100000)} Lakh Super Top-up` : 'Dual-layer health buffer is optimal',
      estimatedAnnualPremium: estimatedHealthPremium,
    },
    criticalAndAccident: {
      recommendedPersonalAccident: recommendedAccident,
      recommendedCriticalIllness: recommendedCriticalIllness,
      rationale: `10x annual income for accident disability + 2.5x annual income for critical illness recuperation.`,
    },
    risksIdentified,
    priorityActions,
    taxOptimization,
    checkedAt: new Date().toISOString(),
  };

  // 6. Save to PostgreSQL MarketData table under (type: 'INSURANCE_COPILOT', code: userId)
  await db.marketData.upsert({
    where: { type_code: { type: 'INSURANCE_COPILOT', code: userId } },
    create: {
      type: 'INSURANCE_COPILOT',
      code: userId,
      name: 'Insurance Protection Copilot Report',
      data: JSON.stringify(report),
    },
    update: {
      data: JSON.stringify(report),
    },
  });

  // 7. Cache in Redis
  try {
    await redis.setex(CacheKey.insuranceCopilot(userId), 604800, JSON.stringify(report));
  } catch {}

  return ok({
    report,
    remaining: limitRemaining,
    limit: limit < 999 ? limit : 999,
    resetAt: resetAtTimestamp,
    plan: userPlan,
  });
}
