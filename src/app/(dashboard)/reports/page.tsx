import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { CaReportsView } from '@/components/reports/ca-reports-view';

export const dynamic = 'force-dynamic';

export default async function ReportsPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const [
    incomes,
    expenses,
    investments,
    insurances,
    taxProfile,
    bankAccounts,
    emergencyFund,
    corpus,
    goals,
  ] = await Promise.all([
    db.income.findMany({ where: { userId: user.id, isActive: true } }).catch(() => []),
    db.expense.findMany({ where: { userId: user.id, isActive: true } }).catch(() => []),
    db.investment.findMany({ where: { userId: user.id, status: 'ACTIVE' } }).catch(() => []),
    db.insurance.findMany({ where: { userId: user.id, status: 'ACTIVE' } }).catch(() => []),
    db.taxProfile.findUnique({ where: { userId: user.id } }).catch(() => null),
    db.bankAccount.findMany({ where: { userId: user.id, isActive: true } }).catch(() => []),
    db.emergencyFund.findUnique({ where: { userId: user.id } }).catch(() => null),
    db.corpus.findUnique({ where: { userId: user.id } }).catch(() => null),
    db.goal.findMany({ where: { userId: user.id, status: 'ACTIVE' } }).catch(() => []),
  ]);

  return (
    <CaReportsView
      user={user}
      incomes={incomes}
      expenses={expenses}
      investments={investments}
      insurances={insurances}
      taxProfile={taxProfile}
      bankAccounts={bankAccounts}
      emergencyFund={emergencyFund}
      corpus={corpus}
      goals={goals}
    />
  );
}


