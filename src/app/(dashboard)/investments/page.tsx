import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { InvestmentsView } from '@/components/investments/investments-view';

export default async function InvestmentsPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const [investments, goals] = await Promise.all([
    db.investment
      .findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' } })
      .catch(() => []),
    db.goal
      .findMany({ where: { userId: user.id, status: 'ACTIVE' }, select: { id: true, name: true, emoji: true } })
      .catch(() => []),
  ]);

  return (
    <InvestmentsView
      initialInvestments={investments}
      goals={goals}
    />
  );
}
