import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { calcEmergencyFund, toMonthly } from '@/lib/calculators';
import { redirect } from 'next/navigation';
import { EmergencyView } from '@/components/emergency/emergency-view';
import { getBestEmergencyDeals } from '@/lib/market/emergency-deals';

export default async function EmergencyPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const [expenses, fund, deals] = await Promise.all([
    db.expense.findMany({ where: { userId: user.id, isActive: true } }).catch(() => []),
    db.emergencyFund.findUnique({ where: { userId: user.id } }).catch(() => null),
    getBestEmergencyDeals().catch(() => []),
  ]);

  const monthlyExpenses = expenses.reduce((sum, item) => sum + toMonthly(item.amount, item.frequency), 0);
  const recommendation = calcEmergencyFund(monthlyExpenses, user.occupation || 'SALARY');

  return (
    <EmergencyView
      initialFund={fund}
      recommendation={recommendation}
      monthlyExpenses={monthlyExpenses}
      deals={deals}
    />
  );
}
