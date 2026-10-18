import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { GoalsView } from '@/components/goals/goals-view';
import type { RiskLevel } from '@/types';

export default async function GoalsPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const goals = await db.goal
    .findMany({
      where: { userId: user.id },
      orderBy: { deadline: 'asc' },
    })
    .catch(() => []);

  return (
    <GoalsView
      initialGoals={goals}
      userRiskLevel={(user.riskLevel as RiskLevel) || 'MODERATE'}
    />
  );
}
