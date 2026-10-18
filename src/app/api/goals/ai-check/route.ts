import { requireUserId, fail, ok } from '@/lib/api/responses';
import { db } from '@/lib/db';
import { redis, CacheKey, checkRateLimit, getRateLimitStatus } from '@/lib/redis';
import { queryMultiAI } from '@/lib/ai/multi-provider';
import { formatINR, toMonthly } from '@/lib/calculators';
import type { RiskLevel } from '@/types';

export type GoalCheckReport = {
  healthScore: number; // 0 - 100
  status: 'ON_TRACK' | 'SIP_SURPLUS_AVAILABLE' | 'SIP_DEFICIT_WARNING' | 'NEEDS_REBALANCING';
  executiveSummary: string;
  financialSummary: {
    monthlyIncome: number;
    monthlyExpenses: number;
    monthlySurplus: number;
    totalCommittedSIP: number;
    surplusRemaining: number;
    sipCommitmentPct: number;
  };
  goalsAnalysis: Array<{
    id: string;
    name: string;
    emoji: string;
    targetAmount: number;
    currentAmount: number;
    monthlySIP: number;
    monthsLeft: number;
    instrument: string;
    progressPct: number;
    feasibility: 'FEASIBLE' | 'AGGRESSIVE' | 'EXTEND_TIMELINE' | 'COMPLETED';
    suggestedAction: string;
  }>;
  stepUpStrategy: {
    recommendedAnnualStepUpPct: number;
    yearsSavedEstimate: number;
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

// Check monthly rate limit status
async function getMonthlyLimitStatus(userId: string, plan: 'FREE' | 'PRO' | 'ELITE') {
  const limit = plan === 'FREE' ? 2 : 999;
  return getRateLimitStatus(userId, 'goal_ai_check_monthly', limit, 30 * 86400);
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

  // 1. Try Redis cache
  try {
    const cached = await redis.get<GoalCheckReport>(CacheKey.goalCheck(userId));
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
      where: { type_code: { type: 'GOAL_CHECK', code: userId } },
    });

    if (row && row.data) {
      const report = JSON.parse(row.data) as GoalCheckReport;
      try {
        await redis.setex(CacheKey.goalCheck(userId), 604800, JSON.stringify(report));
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
    },
  }).catch(() => null);

  const userId = auth.userId;
  const userPlan = (user?.plan || (auth.user as any)?.plan || 'FREE') as 'FREE' | 'PRO' | 'ELITE';
  const userRisk = (user?.riskLevel || 'MODERATE') as RiskLevel;

  // 1. Rate Limiting Check (2 checks/month for FREE accounts, unlimited for PRO/ELITE)
  const limit = userPlan === 'FREE' ? 2 : 999;
  let limitRemaining = 999;
  let resetAtTimestamp = 0;

  if (userPlan === 'FREE') {
    const limitRes = await checkRateLimit(
      userId,
      'goal_ai_check_monthly',
      limit,
      30 * 86400
    );

    if (!limitRes.allowed) {
      const daysLeft = Math.max(1, Math.ceil((limitRes.resetAt - Date.now()) / (1000 * 60 * 60 * 24)));
      return Response.json(
        {
          success: false,
          error: 'Free plan monthly limit reached',
          message: `Free accounts are allowed 2 AI Goal SIP checks per month. You have used both checks for this 30-day window. Resets in ${daysLeft} days. Upgrade to Pro for unlimited checks.`,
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

  // 2. Fetch Goals, Incomes, and Expenses
  const [goals, incomes, expenses] = await Promise.all([
    db.goal.findMany({
      where: { userId, status: { not: 'CANCELLED' } },
      orderBy: { deadline: 'asc' },
    }),
    db.income.findMany({ where: { userId, isActive: true } }),
    db.expense.findMany({ where: { userId, isActive: true } }),
  ]);

  const hasUserGoals = goals.length > 0;

  // 3. Compute Financial Capacities
  const monthlyIncome = incomes.reduce((s, i) => s + toMonthly(i.amount, i.frequency), 0) || 100000;
  const monthlyExpenses = expenses.reduce((s, e) => s + toMonthly(e.amount, e.frequency), 0) || 50000;
  const monthlySurplus = Math.max(0, monthlyIncome - monthlyExpenses);

  // If user has no goals yet, generate an intelligent starter financial roadmap
  const effectiveGoals = hasUserGoals ? goals : [
    {
      id: 'starter-emergency',
      name: 'Emergency Safety Reserve (Recommended)',
      emoji: '🛡️',
      targetAmount: Math.max(180000, monthlyExpenses * 6),
      currentAmount: 0,
      deadline: new Date(Date.now() + 18 * 30 * 86400 * 1000),
      monthlySIP: Math.max(2500, Math.round((monthlyExpenses * 6 / 18) / 500) * 500),
      instrument: 'Liquid / Arbitrage Fund',
    },
    {
      id: 'starter-wealth',
      name: '5-Year Wealth Accelerator (Recommended)',
      emoji: '🚀',
      targetAmount: Math.max(1000000, Math.round((monthlySurplus * 45) / 10000) * 10000),
      currentAmount: 0,
      deadline: new Date(Date.now() + 60 * 30 * 86400 * 1000),
      monthlySIP: Math.max(3000, Math.round((monthlySurplus * 0.45) / 500) * 500),
      instrument: 'Nifty 50 Index & Flexi-Cap Fund',
    },
  ];

  const totalCommittedSIP = effectiveGoals.reduce((s, g) => s + (g.monthlySIP || 0), 0);
  const surplusRemaining = monthlySurplus - totalCommittedSIP;
  const sipCommitmentPct = monthlySurplus > 0 ? Math.round((totalCommittedSIP / monthlySurplus) * 100) : 100;

  // 4. Detailed Goals Feasibility Analysis
  const goalsAnalysis: GoalCheckReport['goalsAnalysis'] = effectiveGoals.map((g) => {
    const deadline = new Date(g.deadline);
    const monthsLeft = Math.max(1, Math.ceil((deadline.getTime() - Date.now()) / (1000 * 60 * 60 * 24 * 30)));
    const progressPct = g.targetAmount > 0 ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100)) : 0;

    let feasibility: 'FEASIBLE' | 'AGGRESSIVE' | 'EXTEND_TIMELINE' | 'COMPLETED' = 'FEASIBLE';
    let suggestedAction = hasUserGoals
      ? `Maintain ₹${(g.monthlySIP || 0).toLocaleString('en-IN')}/mo discipline in ${g.instrument}.`
      : `Recommended starter roadmap: Allocate ₹${(g.monthlySIP || 0).toLocaleString('en-IN')}/mo to establish this baseline.`;

    if (progressPct >= 100) {
      feasibility = 'COMPLETED';
      suggestedAction = 'Target corpus achieved! Consider locking into safer liquid/arbitrage funds.';
    } else if (g.monthlySIP > monthlySurplus && monthlySurplus > 0) {
      feasibility = 'EXTEND_TIMELINE';
      const viableMonths = Math.ceil(monthsLeft * (g.monthlySIP / (monthlySurplus * 0.7)));
      suggestedAction = `SIP exceeds safe cashflow. Extend timeline by ~${viableMonths - monthsLeft} months to keep SIP under ₹${Math.round(monthlySurplus * 0.7).toLocaleString('en-IN')}.`;
    } else if (g.monthlySIP > monthlySurplus * 0.6) {
      feasibility = 'AGGRESSIVE';
      suggestedAction = 'High cashflow commitment (>60% of monthly surplus). Consider a 10% annual step-up SIP instead.';
    }

    return {
      id: g.id,
      name: g.name,
      emoji: g.emoji || '🎯',
      targetAmount: g.targetAmount,
      currentAmount: g.currentAmount,
      monthlySIP: g.monthlySIP || 0,
      monthsLeft,
      instrument: g.instrument || 'Mutual Funds',
      progressPct,
      feasibility,
      suggestedAction,
    };
  });

  // 5. Overall Health Score Calculation
  let healthScore = hasUserGoals ? 90 : 75;
  if (totalCommittedSIP > monthlySurplus && monthlySurplus > 0) {
    healthScore -= 30; // SIP deficit
  } else if (sipCommitmentPct > 80) {
    healthScore -= 15; // Tight cashflow
  } else if (sipCommitmentPct < 30 && hasUserGoals) {
    healthScore -= 5; // Under-investing surplus
  }

  const hasTimelineExtNeeded = goalsAnalysis.some((g) => g.feasibility === 'EXTEND_TIMELINE');
  if (hasTimelineExtNeeded) healthScore -= 15;

  healthScore = Math.max(30, Math.min(98, healthScore));

  let status: GoalCheckReport['status'] = 'ON_TRACK';
  if (!hasUserGoals) status = 'SIP_SURPLUS_AVAILABLE';
  else if (totalCommittedSIP > monthlySurplus && monthlySurplus > 0) status = 'SIP_DEFICIT_WARNING';
  else if (surplusRemaining > 15000) status = 'SIP_SURPLUS_AVAILABLE';
  else if (hasTimelineExtNeeded) status = 'NEEDS_REBALANCING';

  // 6. AI Diagnosis
  const prompt = `Analyze this Indian investor's financial goals and SIP roadmap:
- Risk Profile: ${userRisk}, Age: ${user?.age || 30}
- Monthly Income: Rs. ${Math.round(monthlyIncome).toLocaleString('en-IN')}
- Monthly Living Expenses: Rs. ${Math.round(monthlyExpenses).toLocaleString('en-IN')}
- Monthly Investable Surplus: Rs. ${Math.round(monthlySurplus).toLocaleString('en-IN')}
- Total Active Goals Count: ${hasUserGoals ? goals.length : '0 (Evaluating Starter Baseline)'}
- Total Monthly SIP Committed: Rs. ${Math.round(totalCommittedSIP).toLocaleString('en-IN')} (${sipCommitmentPct}% of surplus)
- Unallocated Monthly Surplus: Rs. ${Math.round(surplusRemaining).toLocaleString('en-IN')}
Goals:
${effectiveGoals
  .map(
    (g, idx) =>
      `${idx + 1}. ${g.name}: Target Rs. ${Math.round(g.targetAmount).toLocaleString('en-IN')}, Saved: Rs. ${Math.round(g.currentAmount).toLocaleString('en-IN')}, Monthly SIP: Rs. ${Math.round(g.monthlySIP || 0).toLocaleString('en-IN')}, Instrument: ${g.instrument}`
  )
  .join('\n')}

Provide:
1. Executive strategy diagnosis (2-3 sentences)
2. 3 actionable optimization recommendations (including 10% annual Step-up SIP impact)
3. 2 priority next actions in rupee terms.`;

  let aiSummary = '';
  try {
    const aiRes = await queryMultiAI({
      prompt,
      systemPrompt:
        'You are DhanAI Senior Goal Planning & SIP Optimization Strategist. Be concise, mathematically accurate in Indian Rupees, and focus on practical SIP stepping and asset-liability matching.',
      userKey: userId,
    });
    aiSummary = aiRes.response;
  } catch {}

  const recommendations: string[] = [
    `Annual 10% Step-Up SIP Advantage: Increasing SIP contributions by 10% each year reduces total time required to achieve your targets by an estimated 2 to 3 years.`,
    surplusRemaining > 5000
      ? `Unallocated Surplus Opportunity: You have ${formatINR(surplusRemaining)}/month uncommitted surplus. Channeling this into your top priority goal will fast-track completion.`
      : `High SIP Utilization: ${sipCommitmentPct}% of your monthly cash surplus is actively dedicated to SIPs. Ensure your emergency fund has 6 months of expenses before increasing commitments.`,
    `Duration-Based Asset Allocation: For goals due within 3 years, keep capital in Short-Duration or Arbitrage Funds. For goals > 5 years, keep compounding in Flexi-Cap / Nifty 50 Index funds.`,
  ];

  const priorityActions: GoalCheckReport['priorityActions'] = [];
  if (totalCommittedSIP > monthlySurplus && monthlySurplus > 0) {
    priorityActions.push({
      title: 'Rebalance SIPs to Prevent Cashflow Deficit',
      description: `Total committed SIPs (${formatINR(totalCommittedSIP)}) exceed your monthly surplus (${formatINR(monthlySurplus)}). Extend goal horizons to reduce monthly strain.`,
      priority: 'HIGH',
    });
  } else if (surplusRemaining > 10000) {
    priorityActions.push({
      title: `Deploy ${formatINR(Math.round(surplusRemaining * 0.7))}/mo Surplus into High-Priority Goal`,
      description: `Accelerate your fastest approaching goal by deploying surplus cashflow into automatic monthly SIPs.`,
      priority: 'HIGH',
    });
  }

  priorityActions.push({
    title: 'Enable 10% Annual Step-up on Equity SIPs',
    description: 'Automate a 10% annual step-up with your mutual fund folio to match annual salary increments and beat inflation.',
    priority: 'MEDIUM',
  });

  priorityActions.push({
    title: 'Review Goal Target Dates Every 6 Months',
    description: 'Ensure asset allocation shifts gradually from equity to debt as each goal reaches within 18 months of its target date.',
    priority: 'LOW',
  });

  const executiveSummary =
    aiSummary && aiSummary.length > 50 && aiSummary.length < 500
      ? aiSummary.replace(/\*/g, '')
      : `Your goal roadmap health is rated ${healthScore}/100 across ${goals.length} active goal(s). You have committed ${formatINR(totalCommittedSIP)} in monthly SIPs (${sipCommitmentPct}% of your ${formatINR(monthlySurplus)} surplus). ${surplusRemaining > 0 ? `A healthy cash cushion of ${formatINR(surplusRemaining)}/mo remains.` : 'Monthly cashflow is tight and requires rebalancing.'}`;

  const report: GoalCheckReport = {
    healthScore,
    status,
    executiveSummary,
    financialSummary: {
      monthlyIncome,
      monthlyExpenses,
      monthlySurplus,
      totalCommittedSIP,
      surplusRemaining,
      sipCommitmentPct,
    },
    goalsAnalysis,
    stepUpStrategy: {
      recommendedAnnualStepUpPct: 10,
      yearsSavedEstimate: 2.5,
      description: 'A 10% annual Step-Up SIP accelerates target achievement by approximately 2.5 years while compounding inflation-beating returns.',
    },
    recommendations,
    priorityActions,
    checkedAt: new Date().toISOString(),
  };

  // 7. Save to Database (market_data table under type: 'GOAL_CHECK', code: userId)
  await db.marketData.upsert({
    where: { type_code: { type: 'GOAL_CHECK', code: userId } },
    create: {
      type: 'GOAL_CHECK',
      code: userId,
      name: 'AI Goal SIP Advisor Report',
      data: JSON.stringify(report),
    },
    update: {
      data: JSON.stringify(report),
    },
  });

  // 8. Cache in Redis
  try {
    await redis.setex(CacheKey.goalCheck(userId), 604800, JSON.stringify(report));
  } catch {}

  return ok({
    report,
    remaining: limitRemaining,
    limit,
    resetAt: resetAtTimestamp,
    plan: userPlan,
  });
}
