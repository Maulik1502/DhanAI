import { db } from '@/lib/db';

type AlertInput = {
  userId: string;
  type:
    | 'GOAL_COMPLETED'
    | 'GOAL_AT_RISK'
    | 'GOAL_SIP_DUE'
    | 'TAX_SAVING_LIMIT'
    | 'ADVANCE_TAX_DUE'
    | 'FINANCIAL_YEAR_END'
    | 'REBALANCE_NEEDED'
    | 'EMERGENCY_MILESTONE'
    | 'EMERGENCY_FUNDED'
    | 'INSURANCE_PREMIUM_DUE'
    | 'INSURANCE_SUGGESTED'
    | 'CORPUS_MILESTONE'
    | 'EMI_COMPLETED';
  title: string;
  message: string;
  data?: Record<string, unknown>;
  cooldownDays?: number;
};

export async function createAlertIfNotExists(input: AlertInput) {
  // Prevent duplicate alerts of the same type/title within cooldown period (default 30 days)
  const cooldown = input.cooldownDays ?? 30;
  const since = new Date(Date.now() - cooldown * 24 * 60 * 60 * 1000);

  const existing = await db.alert.findFirst({
    where: {
      userId: input.userId,
      type: input.type,
      title: input.title,
      createdAt: { gte: since },
    },
  });
  if (existing) return existing;

  return db.alert.create({
    data: {
      userId: input.userId,
      type: input.type,
      title: input.title,
      message: input.message,
      data: JSON.stringify({ deepLink: '/', ...(input.data || {}) }),
    },
  });
}

export const createAlert = createAlertIfNotExists;

export async function cleanupDuplicateAlerts(userId: string) {
  try {
    const allAlerts = await db.alert.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    const seen = new Set<string>();
    const duplicateIds: string[] = [];

    for (const a of allAlerts) {
      const key = `${a.type}:${a.title.trim()}`;
      if (seen.has(key)) {
        duplicateIds.push(a.id);
      } else {
        seen.add(key);
      }
    }

    if (duplicateIds.length > 0) {
      await db.alert.deleteMany({
        where: { id: { in: duplicateIds } },
      });
    }
  } catch {}
}

export async function generateUserAlerts(userId: string) {
  // First, clean up any existing duplicate alerts in DB
  await cleanupDuplicateAlerts(userId);
  const [emergencyFund, taxProfile, goals, corpus, insurances] = await Promise.all([
    db.emergencyFund.findUnique({ where: { userId } }).catch(() => null),
    db.taxProfile.findUnique({ where: { userId } }).catch(() => null),
    db.goal.findMany({ where: { userId, status: 'ACTIVE' }, take: 3 }).catch(() => []),
    db.corpus.findUnique({ where: { userId } }).catch(() => null),
    db.insurance.findMany({ where: { userId, status: 'ACTIVE' } }).catch(() => []),
  ]);

  const created = [];

  // 1. Emergency Fund alerts
  if (emergencyFund && emergencyFund.targetAmount > 0) {
    if (emergencyFund.currentAmount >= emergencyFund.targetAmount) {
      created.push(
        await createAlertIfNotExists({
          userId,
          type: 'EMERGENCY_FUNDED',
          title: 'Emergency Fund Goal Fully Achieved',
          message: 'Your emergency buffer is 100% funded. Keep this capital safe in liquid or overnight instruments.',
          data: { deepLink: '/emergency' },
        })
      );
    } else if (emergencyFund.currentAmount >= emergencyFund.targetAmount * 0.5) {
      created.push(
        await createAlertIfNotExists({
          userId,
          type: 'EMERGENCY_MILESTONE',
          title: 'Emergency Fund Crosses 50% Milestone',
          message: 'Steady progress: you have secured over half of your 6-month safety buffer.',
          data: { deepLink: '/emergency' },
        })
      );
    }
  }

  // 2. Tax 80C Limit alert
  if (taxProfile && taxProfile.remainingLimit80C !== undefined && taxProfile.remainingLimit80C < 30000 && taxProfile.remainingLimit80C > 0) {
    created.push(
      await createAlertIfNotExists({
        userId,
        type: 'TAX_SAVING_LIMIT',
        title: 'Section 80C Limit Nearly Exhausted',
        message: `Only ₹${Math.round(taxProfile.remainingLimit80C).toLocaleString('en-IN')} remaining in your 80C quota. Avoid locking excess capital solely for deductions.`,
        data: { deepLink: '/tax' },
      })
    );
  }

  // 3. Goal SIP Due alert
  for (const goal of goals) {
    if (goal.monthlySIP && goal.monthlySIP > 0) {
      created.push(
        await createAlertIfNotExists({
          userId,
          type: 'GOAL_SIP_DUE',
          title: `SIP Scheduled: ${goal.name}`,
          message: `Monthly allocation of ₹${Math.round(goal.monthlySIP).toLocaleString('en-IN')} in ${goal.instrument || 'Mutual Funds'} is scheduled.`,
          data: { deepLink: '/goals' },
        })
      );
      break; // One active SIP alert at a time to prevent alert fatigue
    }
  }

  // 4. Corpus Growth Milestone
  if (corpus && corpus.monthlyInvestment > 0) {
    created.push(
      await createAlertIfNotExists({
        userId,
        type: 'CORPUS_MILESTONE',
        title: 'Retirement Corpus Plan on Track',
        message: `Your monthly ₹${Math.round(corpus.monthlyInvestment).toLocaleString('en-IN')} discipline is compounding towards your ₹${Math.round(corpus.targetAmount / 100000)} Lakh retirement goal.`,
        data: { deepLink: '/corpus' },
      })
    );
  }

  // 5. Insurance Gap Detection
  if (insurances.length === 0) {
    created.push(
      await createAlertIfNotExists({
        userId,
        type: 'INSURANCE_SUGGESTED',
        title: 'Protection Safety Gap Detected',
        message: 'No active term or health insurance policies linked. Review your coverage to protect against unexpected liabilities.',
        data: { deepLink: '/insurance' },
      })
    );
  }

  return created;
}
