import { getCurrentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { getInsuranceCopilotConfig } from '@/lib/insurance/copilot-config';
import { AdminInsuranceCopilotManager } from '@/components/admin/admin-insurance-copilot-manager';
import { canAccessAdminPanel } from '@/lib/admin/permissions';

export const metadata = {
  title: 'Protection Co-Pilot Configuration | Admin | DhanAI',
  description: 'Configure insurance AI co-pilot check quotas and system prompt template',
};

export default async function AdminInsuranceConfigPage() {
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

  const copilotConfig = await getInsuranceCopilotConfig().catch(() => null);

  return (
    <div className='pb-8'>
      <AdminInsuranceCopilotManager
        initialConfig={copilotConfig as any}
      />
    </div>
  );
}
