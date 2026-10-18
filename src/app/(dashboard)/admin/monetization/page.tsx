import { getCurrentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { canAccessAdminPanel, getUserAdminPermissions, AdminModule } from '@/lib/admin/permissions';
import { getAllMonetizationConfigs, getPlatformUserCount } from '@/lib/monetization/config';
import { AdminMonetizationManager } from '@/components/admin/admin-monetization-manager';

export const metadata = {
  title: 'Partner Monetization & Feature Flags | Admin | DhanAI',
  description: 'Manage 100% free consumer tier partner revenue streams, milestone thresholds, and lead tracking',
};

export default async function AdminMonetizationPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }

  const hasAccess = await canAccessAdminPanel({
    id: user.id,
    email: user.email,
    isAdminPanelUser: (user as any).isAdminPanelUser,
  });

  if (!hasAccess && !user.isAdmin) {
    redirect('/dashboard');
  }

  const userPermissions = await getUserAdminPermissions(user.id, user.email);

  if (!userPermissions.isMaster && !userPermissions.permissions[AdminModule.MONETIZATION]?.VIEW) {
    redirect('/admin/dashboard');
  }

  const [configs, totalUsers] = await Promise.all([
    getAllMonetizationConfigs(),
    getPlatformUserCount(),
  ]);

  return (
    <div className='max-w-7xl mx-auto py-6 sm:py-8 px-4 sm:px-6'>
      <AdminMonetizationManager
        initialConfigs={configs}
        platformUserCount={totalUsers}
        userPermissions={userPermissions.permissions[AdminModule.MONETIZATION]}
        isMaster={userPermissions.isMaster}
      />
    </div>
  );
}
