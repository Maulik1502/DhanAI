export interface DemoTaxProfile {
  id: string;
  financialYear: string;
  regime: 'OLD' | 'NEW';
  grossIncome: number;
  taxableIncome: number;
  taxLiability: number;
  deductions80C: number;
  deductions80D: number;
  npsAdditional: number;
  hraDeduction: number;
  homeLoanInterest: number;
  otherDeductions: number;
  taxSaved: number;
  remainingLimit80C: number;
  recommendedRegime: 'OLD' | 'NEW';
  regimeComparison: {
    oldRegimeTax: number;
    newRegimeTax: number;
    difference: number;
    recommendationReason: string;
  };
}

export const demoTaxProfile: DemoTaxProfile = {
  id: 'tax-alexander-2025-26',
  financialYear: '2025-26',
  regime: 'NEW', // currently set to NEW, but AI points out OLD is better!
  grossIncome: 1824000,
  taxableIncome: 1749000,
  taxLiability: 247000,
  deductions80C: 138000,
  deductions80D: 25000,
  npsAdditional: 50000,
  hraDeduction: 120000,
  homeLoanInterest: 200000,
  otherDeductions: 50000, // Standard deduction
  taxSaved: 49500,
  remainingLimit80C: 12000,
  recommendedRegime: 'OLD',
  regimeComparison: {
    oldRegimeTax: 197500,
    newRegimeTax: 247000,
    difference: 49500,
    recommendationReason:
      'Because of your ₹2,00,000 Home Loan Interest (Section 24b), ₹1.38L 80C investments, and ₹50K NPS contribution, the OLD tax regime saves you ₹49,500 compared to the NEW regime this financial year.',
  },
};
