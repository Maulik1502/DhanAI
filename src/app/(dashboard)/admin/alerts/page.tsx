import { getCurrentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { canAccessAdminPanel } from '@/lib/admin/permissions';
import { AdminAlertsManager } from '@/components/admin/admin-alerts-manager';
import { ensurePlatformDefaultsSeeded } from '@/lib/admin/seed-platform';

export default async function AdminAlertsPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const hasAccess = await canAccessAdminPanel({
    id: user.id,
    email: user.email,
    isAdminPanelUser: (user as any).isAdminPanelUser,
  });

  if (!hasAccess && !user.isAdmin) {
    redirect('/dashboard');
  }

  await ensurePlatformDefaultsSeeded();

  const [alerts, criticalCount, warningCount, infoCount, totalActive] = await Promise.all([
    db.adminAlert.findMany({
      where: { isDismissed: false },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
    db.adminAlert.count({ where: { isDismissed: false, severity: 'CRITICAL' } }),
    db.adminAlert.count({ where: { isDismissed: false, severity: 'WARNING' } }),
    db.adminAlert.count({ where: { isDismissed: false, severity: 'INFO' } }),
    db.adminAlert.count({ where: { isDismissed: false } }),
  ]);

  return (
    <div className='pb-8'>
      <AdminAlertsManager
        initialAlerts={alerts as any}
        initialCounts={{
          critical: criticalCount,
          warning: warningCount,
          info: infoCount,
          totalActive,
        }}
      />
    </div>
  );
}
