import { getCurrentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { getBestEmergencyDeals } from '@/lib/market/emergency-deals';
import { AdminEmergencyManager } from '@/components/admin/admin-emergency-manager';

export default async function AdminEmergencyPage() {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) {
    redirect('/dashboard');
  }

  // Fetch all deals including inactive ones for admin inspection
  const deals = await getBestEmergencyDeals(undefined, true);

  return (
    <div className='pb-8'>
      <AdminEmergencyManager initialDeals={deals} />
    </div>
  );
}
