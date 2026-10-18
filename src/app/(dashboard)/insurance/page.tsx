import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { InsuranceProtectionView } from '@/components/insurance/insurance-view';
import { getBestInsuranceDeals } from '@/lib/market/insurance-deals';
import { recommendInsuranceCoverage, toMonthly } from '@/lib/calculators';

export default async function InsurancePage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const [insurance, incomes, expenses, deals] = await Promise.all([
    db.insurance
      .findMany({ where: { userId: user.id }, orderBy: [{ priority: 'asc' }, { createdAt: 'desc' }] })
      .catch(() => []),
    db.income.findMany({ where: { userId: user.id, isActive: true } }).catch(() => []),
    db.expense.findMany({ where: { userId: user.id, isActive: true } }).catch(() => []),
    getBestInsuranceDeals(),
  ]);

  // Sizing metrics from real database inputs
  const annualIncome = incomes.reduce(
    (sum, item) => sum + toMonthly(item.amount, item.frequency) * 12,
    0
  );
  const annualExpenses = expenses.reduce(
    (sum, item) => sum + toMonthly(item.amount, item.frequency) * 12,
    0
  );
  const totalEmi = expenses
    .filter((e) => e.isEMI)
    .reduce((sum, item) => sum + toMonthly(item.amount, item.frequency), 0);

  // Home loan or debt burden estimate
  const outstandingLoans = totalEmi * 60; // 5-year rough debt estimate

  const dependentsCount =
    (user.dependents || 0) +
    (user.childrenCount || 0) +
    (user.spouseDependent ? 1 : 0) +
    (user.parentsDependent ? 1 : 0);

  const recommendation = recommendInsuranceCoverage({
    annualIncome: annualIncome || 1200000, // baseline fallback if 0 income
    annualExpenses: annualExpenses || 600000,
    totalOutstandingLoans: outstandingLoans,
    dependentsCount,
    hasParentsDependent: user.parentsDependent,
  });

  return (
    <InsuranceProtectionView
      insurance={insurance}
      insuranceDeals={deals}
      recommendation={recommendation}
      metrics={{
        annualIncome,
        annualExpenses,
        totalEmi,
        dependentsCount,
      }}
    />
  );
}
