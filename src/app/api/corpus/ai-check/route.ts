import { requireUserId, fail, ok } from '@/lib/api/responses';
import { db } from '@/lib/db';
import { redis, CacheKey, checkRateLimit, getRateLimitStatus } from '@/lib/redis';
import { queryMultiAI } from '@/lib/ai/multi-provider';
import { formatINR, toMonthly, calcCorpusProjections, CORPUS_RETURNS } from '@/lib/calculators';
import type { RiskLevel } from '@/types';

export type CorpusCheckReport = {
  healthScore: number;
  status: 'ON_TRACK' | 'AHEAD_OF_SCHEDULE' | 'SAVINGS_DEFICIT' | 'NEEDS_STEP_UP' | 'REBALANCING_RECOMMENDED';
  executiveSummary: string;
  financialMetrics: {
    accumulatedCorpus: number;
    monthlyInvestment: number;
    targetAmount: number;
    projectedCorpusAt20y: number;
    monthlyPassiveIncome4Pct: number;
    requiredMonthlySIP: number;
    sipDeficitOrSurplus: number;
    yearsToTargetAtCurrentRate: number;
    savingsRate: number;
  };
  assetAllocation: {
    current: { equityPct: number; debtPct: number; goldPct: number };
    recommended: { equityPct: number; debtPct: number; goldPct: number };
    expectedCagr: number;
  };
  projections: Record<string, number>;
  stepUpImpact: {
    stepUpPct: number;
    extraCorpusGenerated: number;
    yearsSaved: number;
    description: string;
  };
  recommendations: string[];
  priorityActions: Array<{
    title: string;
    description: string;
    priority: 'HIGH' | 'MEDIUM' | 'LOW';
  }>;
  checkedAt: string;
};

async function getMonthlyLimitStatus(userId: string, plan: 'FREE' | 'PRO' | 'ELITE') {
  const limit = plan === 'FREE' ? 1 : 999;
  return getRateLimitStatus(userId, 'corpus_ai_check_monthly', limit, 30 * 86400);
}

export async function GET() {
  const auth = await requireUserId();
  if ('error' in auth) return auth.error;

  const user = await db.user.findUnique({
    where: { id: auth.userId },
    select: { id: true, plan: true },
  }).catch(() => null);

  const userId = auth.userId;
  const userPlan = (user?.plan || 'FREE') as 'FREE' | 'PRO' | 'ELITE';
  const limitStatus = await getMonthlyLimitStatus(userId, userPlan);

  // 1. Try Redis cache
  try {
    const cached = await redis.get<CorpusCheckReport>(CacheKey.corpusCheck(userId));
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

  // 2. Fallback to Database
  try {
    const row = await db.marketData.findUnique({
      where: { type_code: { type: 'CORPUS_CHECK', code: userId } },
    });
    if (row && row.data) {
      const report = JSON.parse(row.data) as CorpusCheckReport;
      try {
        await redis.setex(CacheKey.corpusCheck(userId), 604800, JSON.stringify(report));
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
      riskLevel: true,
      age: true,
      dependents: true,
      occupation: true,
      cityType: true,
    },
  }).catch(() => null);

  const userId = auth.userId;
  const userPlan = (user?.plan || 'FREE') as 'FREE' | 'PRO' | 'ELITE';
  const userRisk = (user?.riskLevel || 'MODERATE') as RiskLevel;
  const userAge = user?.age || 30;
  const retirementAge = 60;
  const yearsToRetirement = Math.max(5, retirementAge - userAge);

  // 1. Rate Limit — 1 check/month for FREE
  const limit = userPlan === 'FREE' ? 1 : 999;
  let limitRemaining = 999;
  let resetAtTimestamp = 0;

  if (userPlan === 'FREE') {
    const limitRes = await checkRateLimit(userId, 'corpus_ai_check_monthly', limit, 30 * 86400);
    if (!limitRes.allowed) {
      const daysLeft = Math.max(1, Math.ceil((limitRes.resetAt - Date.now()) / (1000 * 60 * 60 * 24)));
      return Response.json(
        {
          success: false,
          error: 'Free plan monthly limit reached',
          message: `Free accounts are allowed 1 AI Corpus check per month. You have used your check for this 30-day window. Resets in ${daysLeft} days. Upgrade to Pro for unlimited checks.`,
          remaining: 0,
          limit,
          resetAt: limitRes.resetAt,
          plan: 'FREE',
        },
        { status: 429 }
      );
    }
    limitRemaining = limitRes.remaining;
    resetAtTimestamp = limitRes.resetAt;
  }

  // 2. Fetch all user financial data
  const [corpus, incomes, expenses, investments, goals] = await Promise.all([
    db.corpus.findUnique({ where: { userId } }).catch(() => null),
    db.income.findMany({ where: { userId, isActive: true } }).catch(() => []),
    db.expense.findMany({ where: { userId, isActive: true } }).catch(() => []),
    db.investment.findMany({ where: { userId, status: { not: 'SOLD' } } }).catch(() => []),
    db.goal.findMany({ where: { userId, status: 'ACTIVE' } }).catch(() => []),
  ]);

  // 3. Compute financials
  const monthlyIncome = incomes.reduce((s, i) => s + toMonthly(i.amount, i.frequency), 0) || 100000;
  const monthlyExpenses = expenses.reduce((s, e) => s + toMonthly(e.amount, e.frequency), 0) || 50000;
  const monthlySurplus = Math.max(0, monthlyIncome - monthlyExpenses);
  const savingsRate = monthlyIncome > 0 ? Math.round((monthlySurplus / monthlyIncome) * 100) : 0;

  const allocation = CORPUS_RETURNS[userRisk] || { equity: 0.5, debt: 0.4, gold: 0.1, expectedReturn: 11 };
  const currentCorpus = corpus?.currentValue || 0;
  const monthlyCorpusInvestment = corpus?.monthlyInvestment || 0;
  const targetAmount = corpus?.targetAmount || 10000000;
  const expectedReturn = corpus?.expectedReturn || allocation.expectedReturn;

  // Projections
  const projections = calcCorpusProjections(currentCorpus, monthlyCorpusInvestment, expectedReturn);
  const projectedAt20y = projections['20'] || 0;
  const monthlyPassive4Pct = Math.round((targetAmount * 0.04) / 12);

  // Total investments value
  const totalInvestmentValue = investments.reduce((s, i) => s + (i.currentValue || i.amount || 0), 0);

  // Years to target (approximate)
  const monthlyReturn = expectedReturn / 100 / 12;
  let yearsToTarget = yearsToRetirement;
  if (monthlyCorpusInvestment > 0 && monthlyReturn > 0) {
    const needed = targetAmount - currentCorpus;
    if (needed > 0) {
      const months = Math.log((needed * monthlyReturn / monthlyCorpusInvestment) + 1) / Math.log(1 + monthlyReturn);
      yearsToTarget = Math.min(50, Math.max(1, Math.round(months / 12)));
    } else {
      yearsToTarget = 0;
    }
  }

  // Required monthly SIP to hit target in retirement years
  const requiredMonthlyN = yearsToRetirement * 12;
  const requiredSIP = monthlyReturn > 0
    ? Math.round(((targetAmount - currentCorpus * Math.pow(1 + monthlyReturn, requiredMonthlyN)) * monthlyReturn) / (Math.pow(1 + monthlyReturn, requiredMonthlyN) - 1))
    : Math.round((targetAmount - currentCorpus) / requiredMonthlyN);
  const sipDeficit = monthlyCorpusInvestment - Math.max(0, requiredSIP);

  // Step-up impact (10% annual step-up)
  let corpusWithStepUp = currentCorpus;
  let corpusWithoutStepUp = currentCorpus;
  let sipAmount = monthlyCorpusInvestment;
  for (let yr = 1; yr <= 20; yr++) {
    for (let m = 0; m < 12; m++) {
      corpusWithStepUp = corpusWithStepUp * (1 + monthlyReturn) + sipAmount;
      corpusWithoutStepUp = corpusWithoutStepUp * (1 + monthlyReturn) + monthlyCorpusInvestment;
    }
    sipAmount = Math.round(sipAmount * 1.10);
  }
  const extraCorpusFromStepUp = Math.round(corpusWithStepUp - corpusWithoutStepUp);

  // 4. Health Score
  let healthScore = 75;
  if (currentCorpus >= targetAmount) healthScore = 98;
  else if (yearsToTarget <= yearsToRetirement) healthScore += 15;
  else healthScore -= 10;

  if (savingsRate >= 30) healthScore += 5;
  else if (savingsRate < 15) healthScore -= 10;

  if (monthlyCorpusInvestment >= Math.max(0, requiredSIP)) healthScore += 5;
  else if (monthlyCorpusInvestment < Math.max(0, requiredSIP) * 0.5) healthScore -= 15;

  healthScore = Math.max(25, Math.min(98, healthScore));

  let status: CorpusCheckReport['status'] = 'ON_TRACK';
  if (currentCorpus >= targetAmount) status = 'AHEAD_OF_SCHEDULE';
  else if (sipDeficit < -5000) status = 'SAVINGS_DEFICIT';
  else if (yearsToTarget > yearsToRetirement + 5) status = 'NEEDS_STEP_UP';
  else if (Math.abs(allocation.equity - 0.5) > 0.15) status = 'REBALANCING_RECOMMENDED';

  // 5. AI Diagnosis
  const prompt = `Analyze this Indian investor's retirement corpus and passive income plan:
- Age: ${userAge}, Target Retirement Age: ${retirementAge} (${yearsToRetirement} years left)
- Risk Profile: ${userRisk}
- Monthly Income: Rs. ${Math.round(monthlyIncome).toLocaleString('en-IN')}
- Monthly Expenses: Rs. ${Math.round(monthlyExpenses).toLocaleString('en-IN')}
- Savings Rate: ${savingsRate}%
- Accumulated Corpus: Rs. ${Math.round(currentCorpus).toLocaleString('en-IN')}
- Monthly Corpus SIP: Rs. ${Math.round(monthlyCorpusInvestment).toLocaleString('en-IN')}
- Target Retirement Corpus: Rs. ${Math.round(targetAmount).toLocaleString('en-IN')} (4% SWR = Rs. ${monthlyPassive4Pct.toLocaleString('en-IN')}/mo passive)
- Required Monthly SIP to reach target: Rs. ${Math.round(Math.max(0, requiredSIP)).toLocaleString('en-IN')}
- SIP Deficit/Surplus: Rs. ${sipDeficit.toLocaleString('en-IN')}/mo
- Years to target at current rate: ${yearsToTarget}
- 20-Year Projected Corpus: Rs. ${Math.round(projectedAt20y).toLocaleString('en-IN')}
- Total Investment Portfolio: Rs. ${Math.round(totalInvestmentValue).toLocaleString('en-IN')}
- Current Allocation: Equity ${Math.round(allocation.equity * 100)}% / Debt ${Math.round(allocation.debt * 100)}% / Gold ${Math.round(allocation.gold * 100)}%
- Active Financial Goals: ${goals.length}

Provide:
1. Executive retirement corpus feasibility diagnosis (2-3 sentences, specific numbers)
2. 3 specific compound acceleration recommendations (include 10% step-up impact, asset allocation, inflation hedge)
3. 2 priority actions with rupee amounts.`;

  let aiSummary = '';
  try {
    const aiRes = await queryMultiAI({
      prompt,
      systemPrompt:
        'You are DhanAI Senior Retirement & Wealth Corpus Strategist. Analyze using the 4% Safe Withdrawal Rule, Indian inflation (6-7%), tax-efficient ELSS/NPS routing, and step-up compounding. Be concise, mathematically precise in Indian Rupees (₹), and provide realistic actionable advice.',
      userKey: userId,
    });
    aiSummary = aiRes.response;
  } catch {}

  // 6. Build recommendations
  const recommendations: string[] = [
    `10% Annual Step-Up Power: Increasing your Rs. ${monthlyCorpusInvestment.toLocaleString('en-IN')}/mo SIP by 10% yearly generates an additional ${formatINR(extraCorpusFromStepUp)} over 20 years.`,
    sipDeficit < -3000
      ? `SIP Gap Alert: You need ${formatINR(Math.abs(sipDeficit))}/mo more to reach your ${formatINR(targetAmount)} target by age ${retirementAge}. Consider redirecting surplus or extending timeline.`
      : `Discipline Checkpoint: Your current ${formatINR(monthlyCorpusInvestment)}/mo allocation is ${sipDeficit >= 0 ? 'sufficient' : 'close'} to reach your retirement target. Maintain consistency.`,
    `Inflation-Adjusted Target: At 6% inflation, your ${formatINR(targetAmount)} corpus in ${yearsToRetirement} years equals ${formatINR(Math.round(targetAmount / Math.pow(1.06, yearsToRetirement)))} in today's purchasing power. Review target annually.`,
  ];

  const priorityActions: CorpusCheckReport['priorityActions'] = [];
  if (sipDeficit < -5000) {
    priorityActions.push({
      title: `Increase SIP by ${formatINR(Math.abs(sipDeficit))}/mo`,
      description: `Bridge the ${formatINR(Math.abs(sipDeficit))}/mo gap to stay on track for your ${formatINR(targetAmount)} retirement corpus by age ${retirementAge}.`,
      priority: 'HIGH',
    });
  } else if (monthlyCorpusInvestment === 0) {
    priorityActions.push({
      title: `Start with ${formatINR(Math.max(5000, Math.round(monthlySurplus * 0.3 / 500) * 500))}/mo SIP`,
      description: 'No corpus SIP is active. Begin with 30% of your monthly surplus into a Nifty 50 Index Fund for long-term compounding.',
      priority: 'HIGH',
    });
  } else {
    priorityActions.push({
      title: 'Enable 10% Annual Step-up on Corpus SIP',
      description: `Automate a 10% annual increment on your ${formatINR(monthlyCorpusInvestment)}/mo SIP to beat inflation and accelerate corpus growth.`,
      priority: 'MEDIUM',
    });
  }

  priorityActions.push({
    title: 'Maximize NPS Tier-I for Tax + Corpus',
    description: 'Invest ₹50,000/year in NPS Tier-I for additional Section 80CCD(1B) tax deduction while building retirement corpus with equity allocation.',
    priority: 'MEDIUM',
  });

  priorityActions.push({
    title: 'Review Asset Allocation Annually',
    description: `As you approach retirement, gradually shift from ${Math.round(allocation.equity * 100)}% equity to a more conservative debt-heavy split (30:60:10).`,
    priority: 'LOW',
  });

  const executiveSummary =
    aiSummary && aiSummary.length > 50 && aiSummary.length < 600
      ? aiSummary.replace(/\*/g, '')
      : `Your retirement corpus readiness is rated ${healthScore}/100. With ${formatINR(currentCorpus)} accumulated and ${formatINR(monthlyCorpusInvestment)}/mo SIP at ${expectedReturn}% CAGR, your 20-year projected corpus is ${formatINR(projectedAt20y)}. ${yearsToTarget <= yearsToRetirement ? `You are on track to reach your ${formatINR(targetAmount)} target within ${yearsToTarget} years.` : `At current rate, you need ${yearsToTarget} years — ${yearsToTarget - yearsToRetirement} more than planned. Consider increasing your SIP or enabling step-up.`}`;

  const report: CorpusCheckReport = {
    healthScore,
    status,
    executiveSummary,
    financialMetrics: {
      accumulatedCorpus: currentCorpus,
      monthlyInvestment: monthlyCorpusInvestment,
      targetAmount,
      projectedCorpusAt20y: projectedAt20y,
      monthlyPassiveIncome4Pct: monthlyPassive4Pct,
      requiredMonthlySIP: Math.max(0, requiredSIP),
      sipDeficitOrSurplus: sipDeficit,
      yearsToTargetAtCurrentRate: yearsToTarget,
      savingsRate,
    },
    assetAllocation: {
      current: {
        equityPct: Math.round(allocation.equity * 100),
        debtPct: Math.round(allocation.debt * 100),
        goldPct: Math.round(allocation.gold * 100),
      },
      recommended: {
        equityPct: userAge < 40 ? 60 : userAge < 50 ? 50 : 35,
        debtPct: userAge < 40 ? 30 : userAge < 50 ? 40 : 55,
        goldPct: 10,
      },
      expectedCagr: expectedReturn,
    },
    projections,
    stepUpImpact: {
      stepUpPct: 10,
      extraCorpusGenerated: extraCorpusFromStepUp,
      yearsSaved: Math.min(5, Math.round(extraCorpusFromStepUp / (monthlyCorpusInvestment * 12 || 1))),
      description: `A 10% annual Step-Up on your ${formatINR(monthlyCorpusInvestment)}/mo SIP generates an additional ${formatINR(extraCorpusFromStepUp)} over 20 years, potentially saving 2-3 years of retirement timeline.`,
    },
    recommendations,
    priorityActions,
    checkedAt: new Date().toISOString(),
  };

  // 7. Persist to market_data
  await db.marketData.upsert({
    where: { type_code: { type: 'CORPUS_CHECK', code: userId } },
    create: {
      type: 'CORPUS_CHECK',
      code: userId,
      name: 'AI Wealth Corpus Advisor Report',
      data: JSON.stringify(report),
    },
    update: { data: JSON.stringify(report) },
  });

  // 8. Cache in Redis
  try {
    await redis.setex(CacheKey.corpusCheck(userId), 604800, JSON.stringify(report));
  } catch {}

  return ok({
    report,
    remaining: limitRemaining,
    limit,
    resetAt: resetAtTimestamp,
    plan: userPlan,
  });
}
