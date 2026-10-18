import { db } from '@/lib/db';
import { toMonthly } from '@/lib/calculators';

export type SiFrequency = 'MONTHLY' | 'QUARTERLY' | 'YEARLY';

export type StandingInstruction = {
  id: string;
  userId: string;
  type: 'INCOME' | 'EXPENSE' | 'INVESTMENT';
  name: string;
  category: string; // IncomeType, ExpenseCategory, or InvestmentType
  amount: number;
  frequency: SiFrequency;
  dueDay: number; // 1-31
  isActive: boolean;
  bankAccountId?: string | null;
  bankAccount?: {
    id: string;
    bankName: string;
    accountAlias: string;
    accountType: string;
    balance: number;
    lastFourDigits?: string | null;
  } | null;
  note?: string | null;
  isEMI?: boolean;
  emiMonthsLeft?: number | null;
  investmentId?: string | null;
  goalId?: string | null;
};

export type SiConfirmationRecord = {
  id: string;
  siId: string;
  type: 'INCOME' | 'EXPENSE' | 'INVESTMENT';
  cycleKey: string; // e.g. "2026-05"
  name: string;
  category: string;
  scheduledAmount: number;
  actualAmount: number;
  status: 'CONFIRMED' | 'SKIPPED';
  dueDay: number;
  dueDate: string;
  confirmedAt: string;
  bankAccountId?: string | null;
  bankName?: string | null;
  note?: string | null;
  investmentId?: string | null;
};

export type PendingConfirmation = {
  siId: string;
  type: 'INCOME' | 'EXPENSE' | 'INVESTMENT';
  cycleKey: string;
  name: string;
  category: string;
  amount: number;
  dueDay: number;
  dueDate: string;
  daysDiff: number; // 0 = today, negative = past due, positive = due in N days
  isOverdue: boolean;
  bankAccountId?: string | null;
  bankAccount?: {
    id: string;
    bankName: string;
    accountAlias: string;
    balance: number;
    lastFourDigits?: string | null;
  } | null;
  investmentId?: string | null;
  goalId?: string | null;
};

export type UpcomingSiAlert = {
  siId: string;
  name: string;
  category: string;
  amount: number;
  dueDay: number;
  dueDate: string;
  daysUntilDue: number;
  bankAccountId?: string | null;
  bankAccount?: {
    id: string;
    bankName: string;
    accountAlias: string;
    balance: number;
    lastFourDigits?: string | null;
  } | null;
  healthStatus: 'SUFFICIENT' | 'SHORTFALL' | 'NO_BANK_LINKED';
  shortfallAmount: number; // 0 if sufficient
};

export type MoneyIntelligence = {
  totalLiquidBalance: number;
  next7DaysOutflows: number;
  next30DaysOutflows: number;
  safeToSpendBuffer: number;
  accountsSummary: Array<{
    id: string;
    bankName: string;
    accountAlias: string;
    balance: number;
    upcomingCommitted7d: number;
    status: 'HEALTHY' | 'AT_RISK';
    shortfall: number;
  }>;
  actionableInsights: string[];
};

export type SiSettings = {
  reminderDays: number; // default 7, choices: 1, 3, 7, 14
};

// ── Storage Keys for PostgreSQL market_data ─────────────────────────
const SI_CONFIRMATIONS_TYPE = 'SI_CONFIRMATIONS';
const SI_SETTINGS_TYPE = 'SI_SETTINGS';

/**
 * Parses or extracts the day of the month (1-31) from an expense's note or metadata.
 * Defaults to 1st of the month if not specified.
 */
export function extractDueDay(dueDayField: number | null | undefined, note?: string | null): number {
  if (dueDayField && dueDayField >= 1 && dueDayField <= 31) return dueDayField;
  if (note) {
    const match = note.match(/dueDay:(\d{1,2})/i) || note.match(/debitDay:(\d{1,2})/i) || note.match(/sipDay:(\d{1,2})/i);
    if (match) {
      const parsed = parseInt(match[1], 10);
      if (parsed >= 1 && parsed <= 31) return parsed;
    }
  }
  return 1; // standard default (1st of month)
}

/**
 * Parses SIP configuration metadata from investment note or JSON
 */
export function parseSipMetadata(note?: string | null): {
  isSIP: boolean;
  sipAmount: number;
  sipDay: number;
  bankAccountId?: string | null;
} | null {
  if (!note) return null;
  try {
    if (note.startsWith('{') && note.endsWith('}')) {
      const parsed = JSON.parse(note);
      if (parsed.isSIP || parsed.sipAmount) {
        return {
          isSIP: parsed.isSIP !== false,
          sipAmount: Number(parsed.sipAmount) || 0,
          sipDay: Number(parsed.sipDay) || 1,
          bankAccountId: parsed.bankAccountId || null,
        };
      }
    }
  } catch {}

  const isSIPExplicitFalse = /isSIP:(false|no|0)/i.test(note);
  if (isSIPExplicitFalse) return null;

  const isSIPMatch = /isSIP:(true|yes|1)/i.test(note);
  const amountMatch = note.match(/sipAmount:(\d+(?:\.\d+)?)/i);
  const dayMatch = note.match(/sipDay:(\d{1,2})/i) || note.match(/dueDay:(\d{1,2})/i);
  const bankMatch = note.match(/bankAccountId:([a-zA-Z0-9_-]+)/i);

  if (isSIPMatch || amountMatch) {
    return {
      isSIP: true,
      sipAmount: amountMatch ? parseFloat(amountMatch[1]) : 0,
      sipDay: dayMatch ? parseInt(dayMatch[1], 10) : 1,
      bankAccountId: bankMatch ? bankMatch[1] : null,
    };
  }
  return null;
}

/**
 * Returns current month's cycle key e.g. "2026-05"
 */
export function getCycleKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

/**
 * Fetches user SI settings with default 7 days
 */
export async function getSiSettings(userId: string): Promise<SiSettings> {
  try {
    const row = await db.marketData.findUnique({
      where: { type_code: { type: SI_SETTINGS_TYPE, code: userId } },
    });
    if (row && row.data) {
      const parsed = JSON.parse(row.data);
      return { reminderDays: parsed.reminderDays || 7 };
    }
  } catch {}
  return { reminderDays: 7 };
}

/**
 * Saves user SI settings
 */
export async function saveSiSettings(userId: string, settings: SiSettings): Promise<SiSettings> {
  const cleanSettings = {
    reminderDays: [1, 3, 7, 14].includes(settings.reminderDays) ? settings.reminderDays : 7,
  };
  await db.marketData.upsert({
    where: { type_code: { type: SI_SETTINGS_TYPE, code: userId } },
    create: {
      type: SI_SETTINGS_TYPE,
      code: userId,
      name: `SI Settings for ${userId}`,
      data: JSON.stringify(cleanSettings),
    },
    update: {
      data: JSON.stringify(cleanSettings),
      updatedAt: new Date(),
    },
  });
  return cleanSettings;
}

/**
 * Fetches all confirmed/skipped SI occurrences for a user
 */
export async function getSiConfirmations(userId: string): Promise<Record<string, SiConfirmationRecord>> {
  try {
    const row = await db.marketData.findUnique({
      where: { type_code: { type: SI_CONFIRMATIONS_TYPE, code: userId } },
    });
    if (row && row.data) {
      return JSON.parse(row.data) as Record<string, SiConfirmationRecord>;
    }
  } catch {}
  return {};
}

/**
 * Persists confirmation record for a cycle
 */
export async function saveSiConfirmation(
  userId: string,
  record: SiConfirmationRecord
): Promise<Record<string, SiConfirmationRecord>> {
  const existing = await getSiConfirmations(userId);
  const compositeKey = `${record.siId}:${record.cycleKey}`;
  existing[compositeKey] = record;

  await db.marketData.upsert({
    where: { type_code: { type: SI_CONFIRMATIONS_TYPE, code: userId } },
    create: {
      type: SI_CONFIRMATIONS_TYPE,
      code: userId,
      name: `SI Confirmations for ${userId}`,
      data: JSON.stringify(existing),
    },
    update: {
      data: JSON.stringify(existing),
      updatedAt: new Date(),
    },
  });

  return existing;
}

/**
 * Fetches all active & paused Standing Instructions (Income & Expense with frequency !== 'ONE_TIME')
 */
export async function getStandingInstructions(userId: string): Promise<StandingInstruction[]> {
  const [incomes, expenses, investments, goals, bankAccounts] = await Promise.all([
    db.income.findMany({
      where: { userId, frequency: { not: 'ONE_TIME' } },
      include: { bankAccount: true },
      orderBy: { creditDay: 'asc' },
    }),
    db.expense.findMany({
      where: { userId, frequency: { not: 'ONE_TIME' } },
      include: { bankAccount: true },
      orderBy: { createdAt: 'desc' },
    }),
    db.investment.findMany({
      where: { userId, status: { not: 'SOLD' } },
      orderBy: { createdAt: 'desc' },
    }),
    db.goal.findMany({
      where: { userId, status: 'ACTIVE', monthlySIP: { gt: 0 } },
      orderBy: { createdAt: 'desc' },
    }),
    db.bankAccount.findMany({
      where: { userId, isActive: true },
      include: {
        incomes: { where: { isActive: true } },
        expenses: { where: { isActive: true } },
      },
    }),
  ]);

  // Compute live balances for bank accounts
  const bankBalanceMap = new Map<string, number>();
  for (const acc of bankAccounts) {
    const monthlyCredits = acc.incomes.reduce(
      (s, i) => s + toMonthly(i.amount - (i.tdsDeducted ?? 0), i.frequency),
      0
    );
    const monthlyDebits = acc.expenses.reduce(
      (s, e) => s + toMonthly(e.amount, e.frequency),
      0
    );
    bankBalanceMap.set(acc.id, acc.openingBalance + monthlyCredits - monthlyDebits);
  }

  const result: StandingInstruction[] = [];

  // Map Income SIs
  for (const inc of incomes) {
    const bAcc = inc.bankAccount;
    const liveBalance = bAcc ? (bankBalanceMap.get(bAcc.id) ?? bAcc.openingBalance) : 0;

    result.push({
      id: inc.id,
      userId: inc.userId,
      type: 'INCOME',
      name: inc.name,
      category: inc.type,
      amount: inc.amount,
      frequency: inc.frequency as SiFrequency,
      dueDay: inc.creditDay || 1,
      isActive: inc.isActive,
      bankAccountId: inc.bankAccountId,
      bankAccount: bAcc
        ? {
            id: bAcc.id,
            bankName: bAcc.bankName,
            accountAlias: bAcc.accountAlias,
            accountType: bAcc.accountType,
            balance: liveBalance,
            lastFourDigits: bAcc.lastFourDigits,
          }
        : null,
      note: inc.note,
    });
  }

  // Map Expense SIs
  for (const exp of expenses) {
    const bAcc = exp.bankAccount;
    const liveBalance = bAcc ? (bankBalanceMap.get(bAcc.id) ?? bAcc.openingBalance) : 0;
    const dueDay = extractDueDay(null, exp.note);

    result.push({
      id: exp.id,
      userId: exp.userId,
      type: 'EXPENSE',
      name: exp.name,
      category: exp.category,
      amount: exp.amount,
      frequency: exp.frequency as SiFrequency,
      dueDay,
      isActive: exp.isActive,
      bankAccountId: exp.bankAccountId,
      bankAccount: bAcc
        ? {
            id: bAcc.id,
            bankName: bAcc.bankName,
            accountAlias: bAcc.accountAlias,
            accountType: bAcc.accountType,
            balance: liveBalance,
            lastFourDigits: bAcc.lastFourDigits,
          }
        : null,
      note: exp.note,
      isEMI: exp.isEMI,
      emiMonthsLeft: exp.emiMonthsLeft,
    });
  }

  // Map Investment SIP SIs
  for (const inv of investments) {
    const sip = parseSipMetadata(inv.note);
    if (sip && sip.isSIP && sip.sipAmount > 0) {
      const bAcc = sip.bankAccountId
        ? bankAccounts.find((b) => b.id === sip.bankAccountId) || null
        : null;
      const liveBalance = bAcc ? (bankBalanceMap.get(bAcc.id) ?? bAcc.openingBalance) : 0;

      result.push({
        id: inv.id,
        userId: inv.userId,
        type: 'INVESTMENT',
        name: inv.name,
        category: inv.type,
        amount: sip.sipAmount,
        frequency: 'MONTHLY',
        dueDay: sip.sipDay || 1,
        isActive: true,
        bankAccountId: sip.bankAccountId || null,
        bankAccount: bAcc
          ? {
              id: bAcc.id,
              bankName: bAcc.bankName,
              accountAlias: bAcc.accountAlias,
              accountType: bAcc.accountType,
              balance: liveBalance,
              lastFourDigits: bAcc.lastFourDigits,
            }
          : null,
        note: inv.note,
        investmentId: inv.id,
        goalId: inv.goalId,
      });
    }
  }

  // Map Goal SIPs (if not already mapped by a linked investment)
  for (const g of goals) {
    const alreadyMapped = result.some(
      (r) => r.type === 'INVESTMENT' && (r.goalId === g.id || r.name.toLowerCase().includes(g.name.toLowerCase()))
    );
    if (!alreadyMapped) {
      const dueDay = extractDueDay(null, g.note);
      // Link to first available bank account if any
      const bAcc = bankAccounts[0] || null;
      const liveBalance = bAcc ? (bankBalanceMap.get(bAcc.id) ?? bAcc.openingBalance) : 0;

      result.push({
        id: `goal-${g.id}`,
        userId: g.userId,
        type: 'INVESTMENT',
        name: `SIP: ${g.name}`,
        category: 'MUTUAL_FUND',
        amount: g.monthlySIP,
        frequency: 'MONTHLY',
        dueDay,
        isActive: true,
        bankAccountId: bAcc?.id || null,
        bankAccount: bAcc
          ? {
              id: bAcc.id,
              bankName: bAcc.bankName,
              accountAlias: bAcc.accountAlias,
              accountType: bAcc.accountType,
              balance: liveBalance,
              lastFourDigits: bAcc.lastFourDigits,
            }
          : null,
        note: g.note,
        goalId: g.id,
      });
    }
  }

  return result;
}

/**
 * Computes pending confirmations for the current cycle.
 * Any active SI whose scheduled day has arrived (or is within the past 30 days) and
 * has NOT been confirmed or skipped for the current cycle is pending.
 */
export async function getPendingConfirmations(userId: string): Promise<PendingConfirmation[]> {
  const [instructions, confirmations] = await Promise.all([
    getStandingInstructions(userId),
    getSiConfirmations(userId),
  ]);

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const todayDate = now.getDate();
  const currentCycleKey = getCycleKey(now);

  const pending: PendingConfirmation[] = [];

  for (const si of instructions) {
    if (!si.isActive) continue; // ignore paused SIs

    const compositeKey = `${si.id}:${currentCycleKey}`;
    // If already confirmed or skipped for this cycle, omit
    if (confirmations[compositeKey]) continue;

    // Check scheduled date in current month
    const maxDaysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const targetDay = Math.min(si.dueDay, maxDaysInMonth);
    const dueDate = new Date(currentYear, currentMonth, targetDay);

    const diffDays = targetDay - todayDate; // 0 = today, < 0 = overdue, > 0 = upcoming

    // If it's today or past due, it's eligible for user verification
    if (diffDays <= 0) {
      pending.push({
        siId: si.id,
        type: si.type,
        cycleKey: currentCycleKey,
        name: si.name,
        category: si.category,
        amount: si.amount,
        dueDay: targetDay,
        dueDate: dueDate.toISOString(),
        daysDiff: diffDays,
        isOverdue: diffDays < 0,
        bankAccountId: si.bankAccountId,
        bankAccount: si.bankAccount,
      });
    }
  }

  // Sort: overdue first, then today's
  return pending.sort((a, b) => a.daysDiff - b.daysDiff);
}

/**
 * Computes upcoming expense SIs due within N days (default 7) and validates
 * linked bank account balances to highlight shortfalls.
 */
export async function getUpcomingSiAlerts(
  userId: string,
  customWindowDays?: number
): Promise<{ alerts: UpcomingSiAlert[]; reminderDays: number }> {
  const [instructions, confirmations, settings] = await Promise.all([
    getStandingInstructions(userId),
    getSiConfirmations(userId),
    getSiSettings(userId),
  ]);

  const windowDays = customWindowDays || settings.reminderDays || 7;
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const todayDate = now.getDate();
  const currentCycleKey = getCycleKey(now);

  const upcoming: UpcomingSiAlert[] = [];

  for (const si of instructions) {
    // Both expense SIs and investment SIPs generate advance outflow alerts
    if ((si.type !== 'EXPENSE' && si.type !== 'INVESTMENT') || !si.isActive) continue;

    const compositeKey = `${si.id}:${currentCycleKey}`;
    // If already confirmed or skipped for this month, skip alert
    if (confirmations[compositeKey]) continue;

    const maxDaysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const targetDay = Math.min(si.dueDay, maxDaysInMonth);
    const daysUntilDue = targetDay - todayDate;

    // Check if within window (e.g. 1 to windowDays)
    if (daysUntilDue >= 0 && daysUntilDue <= windowDays) {
      const dueDate = new Date(currentYear, currentMonth, targetDay);
      const bAcc = si.bankAccount;

      let healthStatus: UpcomingSiAlert['healthStatus'] = 'NO_BANK_LINKED';
      let shortfallAmount = 0;

      if (bAcc) {
        if (bAcc.balance >= si.amount) {
          healthStatus = 'SUFFICIENT';
        } else {
          healthStatus = 'SHORTFALL';
          shortfallAmount = Math.round(si.amount - bAcc.balance);
        }
      }

      upcoming.push({
        siId: si.id,
        name: si.name,
        category: si.category,
        amount: si.amount,
        dueDay: targetDay,
        dueDate: dueDate.toISOString(),
        daysUntilDue,
        bankAccountId: si.bankAccountId,
        bankAccount: bAcc,
        healthStatus,
        shortfallAmount,
      });
    }
  }

  // Sort upcoming by closest due date
  upcoming.sort((a, b) => a.daysUntilDue - b.daysUntilDue);

  return { alerts: upcoming, reminderDays: windowDays };
}

/**
 * Computes Money Intelligence cashflow radar:
 * - Liquid bank balance
 * - Next 7-day and 30-day committed SIs
 * - Safe-to-Spend surplus
 * - Account-level health
 */
export async function getMoneyIntelligence(userId: string): Promise<MoneyIntelligence> {
  const [instructions, bankAccounts, { alerts: upcoming7d }] = await Promise.all([
    getStandingInstructions(userId),
    db.bankAccount.findMany({
      where: { userId, isActive: true },
      include: {
        incomes: { where: { isActive: true } },
        expenses: { where: { isActive: true } },
      },
    }),
    getUpcomingSiAlerts(userId, 7),
  ]);

  // Compute live balances
  const accountsWithBalance = bankAccounts.map((acc) => {
    const monthlyCredits = acc.incomes.reduce(
      (s, i) => s + toMonthly(i.amount - (i.tdsDeducted ?? 0), i.frequency),
      0
    );
    const monthlyDebits = acc.expenses.reduce(
      (s, e) => s + toMonthly(e.amount, e.frequency),
      0
    );
    const balance = acc.openingBalance + monthlyCredits - monthlyDebits;
    return { ...acc, balance };
  });

  const totalLiquidBalance = accountsWithBalance.reduce((s, a) => s + a.balance, 0);

  // Active monthly expense SIs and investment SIPs
  const next30DaysOutflows = instructions
    .filter((si) => (si.type === 'EXPENSE' || si.type === 'INVESTMENT') && si.isActive)
    .reduce((s, si) => s + toMonthly(si.amount, si.frequency), 0);

  const next7DaysOutflows = upcoming7d.reduce((s, a) => s + a.amount, 0);

  const safeToSpendBuffer = Math.max(0, totalLiquidBalance - next30DaysOutflows);

  // Account-level upcoming debit summary
  const accountCommitted7d = new Map<string, number>();
  for (const item of upcoming7d) {
    if (item.bankAccountId) {
      accountCommitted7d.set(
        item.bankAccountId,
        (accountCommitted7d.get(item.bankAccountId) || 0) + item.amount
      );
    }
  }

  const accountsSummary = accountsWithBalance.map((acc) => {
    const upcomingCommitted7d = accountCommitted7d.get(acc.id) || 0;
    const shortfall = Math.max(0, upcomingCommitted7d - acc.balance);
    const status: 'HEALTHY' | 'AT_RISK' = shortfall > 0 ? 'AT_RISK' : 'HEALTHY';
    return {
      id: acc.id,
      bankName: acc.bankName,
      accountAlias: acc.accountAlias,
      balance: acc.balance,
      upcomingCommitted7d,
      status,
      shortfall,
    };
  });

  // Actionable Insights
  const actionableInsights: string[] = [];

  const atRiskAccounts = accountsSummary.filter((a) => a.status === 'AT_RISK');
  if (atRiskAccounts.length > 0) {
    for (const atRisk of atRiskAccounts) {
      const surplusAccount = accountsSummary.find(
        (a) => a.id !== atRisk.id && a.balance - a.upcomingCommitted7d > atRisk.shortfall
      );
      if (surplusAccount) {
        actionableInsights.push(
          `Shortfall Alert: ${atRisk.bankName} (${atRisk.accountAlias}) has a shortfall of ₹${atRisk.shortfall.toLocaleString('en-IN')} for upcoming SIs. Rebalance from ${surplusAccount.bankName} (Available: ₹${Math.round(surplusAccount.balance - surplusAccount.upcomingCommitted7d).toLocaleString('en-IN')}) to avoid bounce penalties.`
        );
      } else {
        actionableInsights.push(
          `Action Required: Deposit at least ₹${atRisk.shortfall.toLocaleString('en-IN')} into ${atRisk.bankName} (${atRisk.accountAlias}) to fund upcoming scheduled debits.`
        );
      }
    }
  } else if (next7DaysOutflows > 0) {
    actionableInsights.push(
      `All bank accounts are healthy. ₹${next7DaysOutflows.toLocaleString('en-IN')} in standing debits over the next 7 days are fully funded.`
    );
  }

  if (safeToSpendBuffer > 25000) {
    actionableInsights.push(
      `You have ₹${Math.round(safeToSpendBuffer).toLocaleString('en-IN')} in free liquid cash after reserving for all 30-day SIs. Consider deploying surplus into Liquid Mutual Funds or High-Yield FDs earning 7%+ p.a.`
    );
  }

  return {
    totalLiquidBalance,
    next7DaysOutflows,
    next30DaysOutflows,
    safeToSpendBuffer,
    accountsSummary,
    actionableInsights,
  };
}

/**
 * Confirms an SI occurrence:
 * 1. Persists confirmation in market_data
 * 2. If bank account is specified, updates the bank account balance accordingly
 */
export async function confirmSiOccurrence(
  userId: string,
  params: {
    siId: string;
    type: 'INCOME' | 'EXPENSE' | 'INVESTMENT';
    actualAmount?: number;
    bankAccountId?: string | null;
    cycleKey?: string;
    note?: string | null;
  }
): Promise<{ success: boolean; confirmation: SiConfirmationRecord }> {
  const instructions = await getStandingInstructions(userId);
  const si = instructions.find((i) => i.id === params.siId);
  if (!si) {
    throw new Error('Standing instruction not found');
  }

  const cycleKey = params.cycleKey || getCycleKey();
  const actualAmount = typeof params.actualAmount === 'number' && params.actualAmount > 0
    ? params.actualAmount
    : si.amount;

  const targetBankAccountId = params.bankAccountId !== undefined ? params.bankAccountId : si.bankAccountId;
  let targetBankName = si.bankAccount?.bankName || null;

  if (targetBankAccountId && targetBankAccountId !== si.bankAccountId) {
    const acc = await db.bankAccount.findUnique({
      where: { id: targetBankAccountId },
      select: { bankName: true },
    });
    if (acc) targetBankName = acc.bankName;
  }

  const now = new Date();
  const confirmation: SiConfirmationRecord = {
    id: `conf-${si.id}-${cycleKey}`,
    siId: si.id,
    type: si.type,
    cycleKey,
    name: si.name,
    category: si.category,
    scheduledAmount: si.amount,
    actualAmount,
    status: 'CONFIRMED',
    dueDay: si.dueDay,
    dueDate: new Date(now.getFullYear(), now.getMonth(), Math.min(si.dueDay, 28)).toISOString(),
    confirmedAt: now.toISOString(),
    bankAccountId: targetBankAccountId,
    bankName: targetBankName,
    note: params.note || null,
    investmentId: si.investmentId || null,
  };

  await saveSiConfirmation(userId, confirmation);

  // If this is an SIP INVESTMENT confirmation:
  if (si.type === 'INVESTMENT') {
    // 1. ADD IN INVESTMENT: Increment invested capital & current value
    const targetInvId = si.investmentId || (!si.id.startsWith('goal-') ? si.id : null);
    if (targetInvId) {
      const inv = await db.investment.findFirst({ where: { id: targetInvId, userId } });
      if (inv) {
        const newInvested = inv.amount + actualAmount;
        const newCurrent = (inv.currentValue ?? inv.amount) + actualAmount;
        let newUnits = inv.units;
        if (inv.buyPrice && inv.buyPrice > 0) {
          const addedUnits = actualAmount / inv.buyPrice;
          newUnits = (inv.units ?? 0) + addedUnits;
        }
        await db.investment.update({
          where: { id: targetInvId },
          data: {
            amount: newInvested,
            currentValue: newCurrent,
            units: newUnits,
            updatedAt: new Date(),
          },
        });
      }
    } else if (si.goalId) {
      // If linked directly from a goal without an investment record yet
      const existingInv = await db.investment.findFirst({ where: { userId, goalId: si.goalId } });
      if (existingInv) {
        await db.investment.update({
          where: { id: existingInv.id },
          data: {
            amount: { increment: actualAmount },
            currentValue: { increment: actualAmount },
            updatedAt: new Date(),
          },
        });
      } else {
        await db.investment.create({
          data: {
            userId,
            type: 'MUTUAL_FUND',
            name: si.name.replace(/^SIP:\s*/i, '').replace(/^Goal SIP:\s*/i, ''),
            amount: actualAmount,
            currentValue: actualAmount,
            startDate: new Date(),
            goalId: si.goalId,
            note: `isSIP:true sipAmount:${si.amount} sipDay:${si.dueDay}`,
          },
        });
      }
    }

    // Also update Goal currentAmount if linked
    const linkedGoalId = si.goalId;
    if (linkedGoalId) {
      await db.goal.updateMany({
        where: { id: linkedGoalId, userId },
        data: {
          currentAmount: { increment: actualAmount },
          updatedAt: new Date(),
        },
      });
    }

    // 2. ADD IN EXPENSE: Record realized outflow in expenses ledger
    await db.expense.create({
      data: {
        userId,
        category: 'OTHER',
        name: `SIP: ${si.name.replace(/^SIP:\s*/i, '').replace(/^Goal SIP:\s*/i, '')}`,
        amount: actualAmount,
        frequency: 'ONE_TIME',
        bankAccountId: targetBankAccountId,
        note: `Confirmed Systematic SIP for ${cycleKey}`,
      },
    });

    // 3. MANAGE BALANCE: Deduct confirmed SIP amount from linked bank account
    if (targetBankAccountId) {
      const bankAcc = await db.bankAccount.findUnique({ where: { id: targetBankAccountId } });
      if (bankAcc) {
        await db.bankAccount.update({
          where: { id: targetBankAccountId },
          data: {
            openingBalance: Math.max(0, bankAcc.openingBalance - actualAmount),
            updatedAt: new Date(),
          },
        });
      }
    }
  } else {
    // Standard INCOME or EXPENSE
    if (targetBankAccountId) {
      const bankAcc = await db.bankAccount.findUnique({ where: { id: targetBankAccountId } });
      if (bankAcc) {
        const delta = si.type === 'INCOME' ? actualAmount : -actualAmount;
        await db.bankAccount.update({
          where: { id: targetBankAccountId },
          data: {
            openingBalance: Math.max(0, bankAcc.openingBalance + delta),
            updatedAt: new Date(),
          },
        });
      }
    }
  }

  return { success: true, confirmation };
}

/**
 * Skips an SI occurrence for this cycle
 */
export async function skipSiOccurrence(
  userId: string,
  params: { siId: string; cycleKey?: string; note?: string | null }
): Promise<{ success: boolean; confirmation: SiConfirmationRecord }> {
  const instructions = await getStandingInstructions(userId);
  const si = instructions.find((i) => i.id === params.siId);
  if (!si) throw new Error('Standing instruction not found');

  const cycleKey = params.cycleKey || getCycleKey();
  const now = new Date();

  const confirmation: SiConfirmationRecord = {
    id: `skip-${si.id}-${cycleKey}`,
    siId: si.id,
    type: si.type,
    cycleKey,
    name: si.name,
    category: si.category,
    scheduledAmount: si.amount,
    actualAmount: 0,
    status: 'SKIPPED',
    dueDay: si.dueDay,
    dueDate: new Date(now.getFullYear(), now.getMonth(), Math.min(si.dueDay, 28)).toISOString(),
    confirmedAt: now.toISOString(),
    bankAccountId: si.bankAccountId,
    bankName: si.bankAccount?.bankName || null,
    note: params.note || 'Skipped by user',
    investmentId: si.investmentId || null,
  };

  await saveSiConfirmation(userId, confirmation);
  return { success: true, confirmation };
}

/**
 * Toggles an SI between Active and Paused
 */
export async function toggleSiActive(
  userId: string,
  type: 'INCOME' | 'EXPENSE' | 'INVESTMENT',
  id: string,
  isActive: boolean
): Promise<void> {
  if (type === 'INCOME') {
    await db.income.updateMany({
      where: { id, userId },
      data: { isActive, updatedAt: new Date() },
    });
  } else if (type === 'EXPENSE') {
    await db.expense.updateMany({
      where: { id, userId },
      data: { isActive, updatedAt: new Date() },
    });
  } else if (type === 'INVESTMENT') {
    const inv = await db.investment.findFirst({ where: { id, userId } });
    if (inv) {
      let note = inv.note || '';
      if (isActive) {
        note = note.replace(/isSIP:false/i, 'isSIP:true');
        if (!/isSIP:true/i.test(note)) note += ' isSIP:true';
      } else {
        note = note.replace(/isSIP:true/i, 'isSIP:false');
        if (!/isSIP:false/i.test(note)) note += ' isSIP:false';
      }
      await db.investment.update({
        where: { id },
        data: { note, updatedAt: new Date() },
      });
    }
  }
}

/**
 * Updates an existing SI rule (amount, dueDay, bankAccountId, name)
 */
export async function updateSiRule(
  userId: string,
  type: 'INCOME' | 'EXPENSE' | 'INVESTMENT',
  id: string,
  data: {
    name?: string;
    amount?: number;
    dueDay?: number;
    bankAccountId?: string | null;
  }
): Promise<void> {
  if (type === 'INCOME') {
    await db.income.updateMany({
      where: { id, userId },
      data: {
        ...(data.name ? { name: data.name } : {}),
        ...(typeof data.amount === 'number' ? { amount: data.amount } : {}),
        ...(typeof data.dueDay === 'number' ? { creditDay: data.dueDay } : {}),
        ...(data.bankAccountId !== undefined ? { bankAccountId: data.bankAccountId } : {}),
        updatedAt: new Date(),
      },
    });
  } else if (type === 'EXPENSE') {
    let noteUpdate: string | undefined = undefined;
    if (typeof data.dueDay === 'number') {
      const exp = await db.expense.findFirst({ where: { id, userId } });
      const cleanNote = (exp?.note || '').replace(/dueDay:\d+/i, '').trim();
      noteUpdate = cleanNote ? `${cleanNote} dueDay:${data.dueDay}` : `dueDay:${data.dueDay}`;
    }

    await db.expense.updateMany({
      where: { id, userId },
      data: {
        ...(data.name ? { name: data.name } : {}),
        ...(typeof data.amount === 'number' ? { amount: data.amount } : {}),
        ...(noteUpdate !== undefined ? { note: noteUpdate } : {}),
        ...(data.bankAccountId !== undefined ? { bankAccountId: data.bankAccountId } : {}),
        updatedAt: new Date(),
      },
    });
  } else if (type === 'INVESTMENT') {
    const inv = await db.investment.findFirst({ where: { id, userId } });
    if (inv) {
      let note = inv.note || 'isSIP:true';
      if (typeof data.amount === 'number') {
        note = note.replace(/sipAmount:\d+(?:\.\d+)?/i, '').trim();
        note += ` sipAmount:${data.amount}`;
      }
      if (typeof data.dueDay === 'number') {
        note = note.replace(/sipDay:\d+/i, '').replace(/dueDay:\d+/i, '').trim();
        note += ` sipDay:${data.dueDay}`;
      }
      if (data.bankAccountId !== undefined) {
        note = note.replace(/bankAccountId:[a-zA-Z0-9_-]+/i, '').trim();
        if (data.bankAccountId) note += ` bankAccountId:${data.bankAccountId}`;
      }
      await db.investment.update({
        where: { id },
        data: {
          ...(data.name ? { name: data.name } : {}),
          note,
          updatedAt: new Date(),
        },
      });
    }
  }
}
