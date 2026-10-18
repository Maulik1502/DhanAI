import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { IncomeView } from '@/components/finances/income-view';

export default async function IncomePage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const incomes = await db.income
    .findMany({ where: { userId: user.id, isActive: true }, orderBy: { createdAt: 'desc' } })
    .catch(() => []);

  return <IncomeView initialIncomes={incomes} />;
}
