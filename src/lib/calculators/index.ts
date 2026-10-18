import type { RiskLevel } from '@/types';

export function sipFutureValue(monthly: number, annualPct: number, months: number): number {
  const r = annualPct / 100 / 12;
  if (r === 0) return monthly * months;
  return monthly * (((Math.pow(1 + r, months) - 1) / r) * (1 + r));
}

export function sipRequired(target: number, annualPct: number, months: number): number {
  const r = annualPct / 100 / 12;
  if (r === 0) return target / months;
  return target / (((Math.pow(1 + r, months) - 1) / r) * (1 + r));
}

export function lumpsumFV(principal: number, annualPct: number, years: number): number {
  return principal * Math.pow(1 + annualPct / 100, years);
}

export function getGoalInstrument(months: number, risk: RiskLevel) {
  if (months < 12)  return { instrument: 'Liquid Mutual Fund / RD', expectedReturn: 6.5 };
  if (months < 36)  return { instrument: 'Short Term Debt Mutual Fund', expectedReturn: 7.5 };
  if (months < 60)  return { instrument: 'Hybrid Mutual Fund', expectedReturn: 10 };
  if (months < 120) return { instrument: risk === 'AGGRESSIVE' ? 'Multi Cap Fund' : 'Large Cap Index Fund', expectedReturn: risk === 'AGGRESSIVE' ? 13 : 11 };
  return { instrument: risk === 'CONSERVATIVE' ? 'Large Cap Index Fund' : 'Mid Cap / ELSS Fund', expectedReturn: risk === 'CONSERVATIVE' ? 11 : 14 };
}

export function taxNewRegime(grossIncome: number) {
  const taxableIncome = Math.max(0, grossIncome - 75000);
  let tax = taxableIncome <= 700000 ? 0 : calcNewSlabs(taxableIncome);
  const surcharge = grossIncome > 20000000 ? tax * 0.25 : grossIncome > 10000000 ? tax * 0.15 : grossIncome > 5000000 ? tax * 0.10 : 0;
  const cess = (tax + surcharge) * 0.04;
  const totalTax = tax + surcharge + cess;
  return { taxableIncome, taxBeforeCess: tax, surcharge, cess, totalTax, effectiveRate: grossIncome > 0 ? (totalTax / grossIncome) * 100 : 0, monthlyTax: totalTax / 12 };
}

function calcNewSlabs(income: number): number {
  let tax = 0;
  const slabs: [number, number][] = [
    [1500000, 0.30],
    [1200000, 0.20],
    [1000000, 0.15],
    [700000,  0.10],
    [300000,  0.05],
  ];
  for (const [limit, rate] of slabs) {
    if (income > limit) {
      tax += (income - limit) * rate;
      income = limit;
    }
  }
  return tax;
}

export function taxOldRegime(grossIncome: number, deductions: { section80C?: number; section80D?: number; npsAdditional?: number; hra?: number; homeLoanInterest?: number }) {
  const totalDed = 50000 + Math.min(deductions.section80C || 0, 150000) + Math.min(deductions.section80D || 0, 50000) + Math.min(deductions.npsAdditional || 0, 50000) + (deductions.hra || 0) + Math.min(deductions.homeLoanInterest || 0, 200000);
  const taxableIncome = Math.max(0, grossIncome - totalDed);
  let tax = taxableIncome <= 500000 ? 0 : calcOldSlabs(taxableIncome);
  const surcharge = grossIncome > 20000000 ? tax * 0.25 : grossIncome > 10000000 ? tax * 0.15 : grossIncome > 5000000 ? tax * 0.10 : 0;
  const cess = (tax + surcharge) * 0.04;
  const totalTax = tax + surcharge + cess;
  return { taxableIncome, taxBeforeCess: tax, surcharge, cess, totalTax, effectiveRate: grossIncome > 0 ? (totalTax / grossIncome) * 100 : 0, monthlyTax: totalTax / 12 };
}

function calcOldSlabs(income: number): number {
  let tax = 0;
  if (income > 1000000) { tax += (income - 1000000) * 0.30; income = 1000000; }
  if (income > 500000)  { tax += (income - 500000)  * 0.20; income = 500000; }
  if (income > 250000)  { tax += (income - 250000)  * 0.05; }
  return tax;
}

export function compareTaxRegimes(grossIncome: number, deductions: Parameters<typeof taxOldRegime>[1]) {
  const newR = taxNewRegime(grossIncome);
  const oldR = taxOldRegime(grossIncome, deductions);
  return { recommended: newR.totalTax <= oldR.totalTax ? 'NEW' : 'OLD', newTax: newR.totalTax, oldTax: oldR.totalTax, savings: Math.abs(newR.totalTax - oldR.totalTax), newResult: newR, oldResult: oldR };
}

export function calcEmergencyFund(monthlyExpenses: number, occupation = 'SALARY') {
  const months = ['FREELANCE', 'BUSINESS'].includes(occupation) ? 9 : 6;
  return { target: monthlyExpenses * months, minimum: monthlyExpenses * 3, months, monthlyAlloc: Math.ceil((monthlyExpenses * months) / 12) };
}

export function calcCorpusProjections(monthly: number, current: number, annualReturn: number) {
  const years = [5, 10, 15, 20, 30];
  const r: Record<number, number> = {};
  for (const yr of years) r[yr] = sipFutureValue(monthly, annualReturn, yr * 12) + lumpsumFV(current, annualReturn, yr);
  return r as { 5: number; 10: number; 15: number; 20: number; 30: number };
}

export const CORPUS_RETURNS: Record<RiskLevel, { equity: number; debt: number; gold: number; expectedReturn: number }> = {
  CONSERVATIVE: { equity: 0.30, debt: 0.60, gold: 0.10, expectedReturn: 9 },
  MODERATE:     { equity: 0.50, debt: 0.40, gold: 0.10, expectedReturn: 11 },
  AGGRESSIVE:   { equity: 0.70, debt: 0.20, gold: 0.10, expectedReturn: 13 },
};

export function toMonthly(amount: number, frequency: string): number {
  return frequency === 'QUARTERLY' ? amount / 3 : frequency === 'YEARLY' ? amount / 12 : frequency === 'ONE_TIME' ? 0 : amount;
}

export function formatINR(amount: number): string {
  if (Math.abs(amount) >= 10000000) return '₹' + (amount / 10000000).toFixed(2) + ' Cr';
  if (Math.abs(amount) >= 100000) return '₹' + (amount / 100000).toFixed(2) + ' L';
  if (Math.abs(amount) >= 1000) return '₹' + Math.round(amount).toLocaleString('en-IN');
  return '₹' + amount.toLocaleString('en-IN');
}

export function getCurrentFinancialYear(): string {
  const now = new Date();
  const year = now.getFullYear();
  if (now.getMonth() >= 3) {
    const nextYearShort = String(year + 1).slice(-2);
    return `${year}-${nextYearShort}`;
  } else {
    const prevYear = year - 1;
    const currentYearShort = String(year).slice(-2);
    return `${prevYear}-${currentYearShort}`;
  }
}

/**
 * Precision Insurance Protection Sizing based on real Income, Expenses, EMIs and Dependents
 */
export function recommendInsuranceCoverage(params: {
  annualIncome: number;
  annualExpenses: number;
  totalOutstandingLoans?: number;
  dependentsCount?: number;
  hasSpouse?: boolean;
  hasChildren?: boolean;
  hasParentsDependent?: boolean;
  cityTier?: 'TIER_1' | 'TIER_2' | 'TIER_3';
}) {
  const {
    annualIncome,
    annualExpenses,
    totalOutstandingLoans = 0,
    dependentsCount = 0,
    hasParentsDependent = false,
  } = params;

  // 1. Term Life Insurance Sizing:
  // Standard financial planning benchmark: Max(10x to 15x annual income) + outstanding debt - existing assets
  // Minimum protection baseline: ₹1 Crore; upper tier: ₹2 Crore+
  const baseIncomeMultiplier = dependentsCount > 2 ? 20 : dependentsCount > 0 ? 15 : 10;
  const rawTerm = annualIncome * baseIncomeMultiplier + totalOutstandingLoans;
  
  // Round to standard policy slabs: 1 Cr, 1.5 Cr, 2 Cr, 2.5 Cr, 3 Cr...
  let termCover = 10000000; // 1 Cr baseline
  if (rawTerm > 25000000) termCover = 30000000; // 3 Cr
  else if (rawTerm > 18000000) termCover = 20000000; // 2 Cr
  else if (rawTerm > 12500000) termCover = 15000000; // 1.5 Cr
  else termCover = 10000000; // 1 Cr

  // 2. Health Insurance Sizing:
  // Base medical protection: ₹10 Lakhs is current Indian metro benchmark for family floater
  // For larger family / senior parents: ₹15 Lakhs or ₹25 Lakhs
  let healthCover = 1000000; // ₹10 Lakhs standard
  if (hasParentsDependent || dependentsCount >= 3) {
    healthCover = 2500000; // ₹25 Lakhs comprehensive family + parents
  } else if (dependentsCount >= 1) {
    healthCover = 1500000; // ₹15 Lakhs family floater
  }

  // Estimated indicative annual premiums (healthy age 25-35 non-smoker)
  const estimatedTermPremium = Math.round((termCover / 10000000) * 12500);
  const estimatedHealthPremium = Math.round((healthCover / 1000000) * 1600);

  return {
    termCover,
    healthCover,
    estimatedTermPremium,
    estimatedHealthPremium,
    termMultiplierText: `${baseIncomeMultiplier}x Annual Income + Debt Cover`,
    healthRationaleText: healthCover >= 2500000
      ? 'Comprehensive ₹25L cover with Super Top-up / Parents protection'
      : healthCover >= 1500000
      ? 'Family Floater ₹15L medical protection for hospitalisation'
      : 'Baseline ₹10L individual / couple health insurance shield',
  };
}


