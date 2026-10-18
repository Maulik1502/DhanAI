import { getCurrentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { canAccessAdminPanel, getUserAdminPermissions, AdminModule } from '@/lib/admin/permissions';
import { getAllPlanConfigs, getAllUseCases } from '@/lib/credits/config';
import { AdminCreditManager } from '@/components/admin/admin-credit-manager';

export const metadata = {
  title: 'Credit System & Quotas | Admin | DhanAI',
  description: 'Manage credit limits, AI quota consumption rates, and bonus allocations',
};

export default async function AdminCreditsPage() {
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

  if (!userPermissions.isMaster && !userPermissions.permissions[AdminModule.CREDIT_SYSTEM]?.VIEW) {
    redirect('/admin/dashboard');
  }

  const [planConfigs, useCases] = await Promise.all([
    getAllPlanConfigs(),
    getAllUseCases(),
  ]);

  return (
    <div className='max-w-7xl mx-auto py-6 sm:py-8 px-4 sm:px-6'>
      <AdminCreditManager
        initialPlanConfigs={planConfigs}
        initialUseCases={useCases}
        userPermissions={userPermissions.permissions[AdminModule.CREDIT_SYSTEM]}
        isMaster={userPermissions.isMaster}
      />
    </div>
  );
}
