import { compareTaxRegimes, formatINR, toMonthly } from '@/lib/calculators';
import { queryMultiAI } from '@/lib/ai/multi-provider';

type FinanceSnapshot = {
  incomes?: Array<{ amount: number; frequency: string; tdsDeducted?: number; name?: string }>;
  expenses?: Array<{ amount: number; frequency: string; isEMI?: boolean; category?: string }>;
  goals?: Array<{ name: string; targetAmount: number; currentAmount: number; monthlySIP: number }>;
  investments?: Array<{ type: string; name: string; amount: number }>;
  insurances?: Array<{ type: string; premium: number; provider?: string | null }>;
  taxProfile?: {
    regime?: string;
    grossIncome?: number;
    taxLiability?: number;
    deductions80C?: number;
    deductions80D?: number;
    npsAdditional?: number;
    hraDeduction?: number;
    homeLoanInterest?: number;
  } | null;
  user?: { name?: string | null; riskLevel?: string; occupation?: string | null; taxRegime?: string } | null;
};

export const DHANAI_SYSTEM_PROMPT = `You are DhanAI, an India-first AI personal finance copilot and educational planning assistant. Follow this priority order: emergency fund, insurance, debt/EMI stability, tax optimisation, goals, investments, corpus.
Always be mathematically precise, cite exact rupee amounts, and use the user's active Tax Regime (New Section 115BAC vs Old Regime) with Budget 2024 revised slabs and Section 87A rebate rules. Be practical, rupee-denominated, and never promise guaranteed market returns.
REGULATORY & COMPLIANCE GUARDRAILS:
1. You provide educational scenario simulations and algorithmic calculations, NOT SEBI-registered individualized investment advice.
2. Never provide speculative stock tips or buy/sell calls on specific equities or derivatives.
3. Remind users when appropriate that investments are subject to market risks and they should consult a licensed SEBI RIA for personal investment mandates.`;

export function summarizeFinances(snapshot: FinanceSnapshot) {
  const monthlyIncome = (snapshot.incomes ?? []).reduce((sum, item) => sum + toMonthly(item.amount, item.frequency), 0);
  const monthlyExpenses = (snapshot.expenses ?? []).reduce((sum, item) => sum + toMonthly(item.amount, item.frequency), 0);
  const emi = (snapshot.expenses ?? []).filter((item) => item.isEMI).reduce((sum, item) => sum + toMonthly(item.amount, item.frequency), 0);
  const surplus = monthlyIncome - monthlyExpenses;
  const savingsRate = monthlyIncome > 0 ? Math.round((surplus / monthlyIncome) * 100) : 0;

  return { monthlyIncome, monthlyExpenses, emi, surplus, savingsRate };
}

export function buildFinancialAdvice(snapshot: FinanceSnapshot) {
  const summary = summarizeFinances(snapshot);
  if (summary.monthlyIncome <= 0) {
    return 'Start by adding income and fixed expenses. Once your monthly cashflow is visible, DhanAI can prioritise emergency fund, insurance, tax and goal SIPs.';
  }

  const steps = [
    summary.surplus < 0
      ? `Your monthly cashflow is negative by ${formatINR(Math.abs(summary.surplus))}. Pause new investments and reduce variable spends first.`
      : `You have an estimated monthly surplus of ${formatINR(summary.surplus)} with a ${summary.savingsRate}% savings rate.`,
    summary.emi > summary.monthlyIncome * 0.35
      ? 'EMIs are above the safe 35% income band. Consider prepayment or restructuring before increasing market exposure.'
      : 'EMI load looks manageable against income.',
    'Build or maintain 6 months of essential expenses before aggressive investing.',
    'Review term and health insurance before goal-linked SIP allocation.',
  ];

  return steps.join(' ');
}

export function buildTaxSuggestion(grossIncome: number, deductions: Record<string, number>) {
  const comparison = compareTaxRegimes(grossIncome, {
    section80C: deductions.deductions80C,
    section80D: deductions.deductions80D,
    npsAdditional: deductions.npsAdditional,
    hra: deductions.hraDeduction,
    homeLoanInterest: deductions.homeLoanInterest,
  });

  return {
    comparison,
    suggestion: `Based on current inputs, the ${comparison.recommended} regime looks better by ${formatINR(comparison.savings)}. Recheck after adding HRA, 80C, 80D and NPS details.`,
  };
}

/**
 * Universal Multi-AI Query Dispatcher
 * Calls Gemini, ChatGPT, Claude, Local AI, or Offline Rule Engine depending on API availability and caching.
 */
export async function getAIAdvisorResponse(
  userQuery: string,
  snapshot: FinanceSnapshot,
  userId: string = 'default_user'
): Promise<{ response: string; providerUsed: string; cached: boolean }> {
  const contextSummary = summarizeFinances(snapshot);

  // Exact annual gross & TDS
  const annualGross = (snapshot.incomes ?? []).reduce(
    (sum, item) => sum + toMonthly(item.amount, item.frequency) * 12,
    0
  );
  const annualTds = (snapshot.incomes ?? []).reduce(
    (sum, item) => sum + toMonthly(item.tdsDeducted || 0, item.frequency) * 12,
    0
  );

  // Auto-calculated deductions from portfolio
  const elssTotal = (snapshot.investments ?? [])
    .filter((i) => i.type === 'ELSS' || i.type === 'PPF')
    .reduce((s, i) => s + (i.amount || 0), 0);
  const termTotal = (snapshot.insurances ?? [])
    .filter((i) => i.type === 'TERM')
    .reduce((s, i) => s + (i.premium || 0), 0);
  const healthTotal = (snapshot.insurances ?? [])
    .filter((i) => i.type === 'HEALTH')
    .reduce((s, i) => s + (i.premium || 0), 0);
  const npsTotal = (snapshot.investments ?? [])
    .filter((i) => i.type === 'NPS')
    .reduce((s, i) => s + (i.amount || 0), 0);

  const sec80C = Math.min(150000, snapshot.taxProfile?.deductions80C || (elssTotal + termTotal));
  const sec80D = Math.min(25000, snapshot.taxProfile?.deductions80D || healthTotal);
  const npsAdd = Math.min(50000, snapshot.taxProfile?.npsAdditional || npsTotal);
  const hra = snapshot.taxProfile?.hraDeduction || 0;
  const homeLoanInt = snapshot.taxProfile?.homeLoanInterest || 0;

  const comparison = compareTaxRegimes(annualGross, {
    section80C: sec80C,
    section80D: sec80D,
    npsAdditional: npsAdd,
    hra,
    homeLoanInterest: homeLoanInt,
  });

  const activeRegime = (snapshot.taxProfile?.regime || snapshot.user?.taxRegime || 'NEW') as 'NEW' | 'OLD';
  const activeTax = activeRegime === 'NEW' ? comparison.newTax : comparison.oldTax;
  const netDue = activeTax - annualTds;

  const prompt = `User Query: ${userQuery}

Financial & Tax Context:
- Monthly Income: ${formatINR(contextSummary.monthlyIncome)} (Annual Gross: ${formatINR(annualGross)})
- Monthly Expenses: ${formatINR(contextSummary.monthlyExpenses)}, Surplus: ${formatINR(contextSummary.surplus)}
- Pre-paid TDS Credit (Form 26AS): ${formatINR(annualTds)}
- Active Selected Tax Regime: ${activeRegime} Regime
- New Regime Tax (Sec 115BAC): ${formatINR(comparison.newTax)} (Taxable: ${formatINR(comparison.newResult.taxableIncome)}, Std Deduction: ₹75,000)
- Old Regime Tax: ${formatINR(comparison.oldTax)} (Taxable: ${formatINR(comparison.oldResult.taxableIncome)}, Deductions: ${formatINR(50000 + sec80C + sec80D + npsAdd + hra + homeLoanInt)})
- AI Optimal Regime: ${comparison.recommended} Regime (Savings: ${formatINR(comparison.savings)})
- Net Balance under ${activeRegime}: ${netDue < 0 ? `Expected Refund of ${formatINR(Math.abs(netDue))}` : `Tax Payable of ${formatINR(netDue)}`}`;

  return await queryMultiAI({
    prompt,
    systemPrompt: DHANAI_SYSTEM_PROMPT,
    userKey: userId,
  });
}
