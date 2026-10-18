import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { TaxView } from '@/components/tax/tax-view';

export default async function TaxPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const [incomes, expenses, investments, insurances, taxProfile] = await Promise.all([
    db.income.findMany({ where: { userId: user.id, isActive: true } }).catch(() => []),
    db.expense.findMany({ where: { userId: user.id, isActive: true } }).catch(() => []),
    db.investment.findMany({ where: { userId: user.id, status: 'ACTIVE' } }).catch(() => []),
    db.insurance.findMany({ where: { userId: user.id, status: 'ACTIVE' } }).catch(() => []),
    db.taxProfile.findUnique({ where: { userId: user.id } }).catch(() => null),
  ]);

  return (
    <TaxView
      incomes={incomes}
      expenses={expenses}
      investments={investments}
      insurances={insurances}
      taxProfile={taxProfile}
      user={user}
    />
  );
}
