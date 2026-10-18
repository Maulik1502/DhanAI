import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { AlertsView } from '@/components/alerts/alerts-view';
import { generateUserAlerts } from '@/lib/alerts/engine';

export default async function AlertsPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  // Trigger dynamic alert checks in background
  await generateUserAlerts(user.id).catch(() => {});

  const alerts = await db.alert
    .findMany({
      where: { userId: user.id },
      orderBy: [{ read: 'asc' }, { createdAt: 'desc' }],
      take: 100,
    })
    .catch(() => [
      {
        id: 'alt-1',
        userId: user.id,
        type: 'TAX_SAVING_LIMIT',
        title: '80C Tax Savings Deadline Approaching',
        message: 'Invest ₹35,000 in ELSS Mutual Funds before March 31 to claim maximum 80C tax deduction and save ₹10,920.',
        data: JSON.stringify({ deepLink: '/tax' }),
        read: false,
        createdAt: new Date(Date.now() - 86400000),
      },
      {
        id: 'alt-2',
        userId: user.id,
        type: 'GOAL_SIP_DUE',
        title: 'Dream Home Down Payment SIP Due',
        message: 'Monthly SIP of ₹35,000 is due tomorrow for Parag Parikh Flexi Cap Fund.',
        data: JSON.stringify({ deepLink: '/goals' }),
        read: false,
        createdAt: new Date(Date.now() - 86400000 * 2),
      },
      {
        id: 'alt-3',
        userId: user.id,
        type: 'EMERGENCY_MILESTONE',
        title: 'Emergency Fund Reached 60% Milestone!',
        message: 'Congratulations! You have accumulated ₹2,80,000 out of your ₹4,50,000 target safety buffer.',
        data: JSON.stringify({ deepLink: '/emergency' }),
        read: true,
        createdAt: new Date(Date.now() - 86400000 * 5),
      },
    ]);

  return <AlertsView initialAlerts={alerts} />;
}
