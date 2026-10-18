import { getCurrentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { getBestInsuranceDeals } from '@/lib/market/insurance-deals';
import { AdminInsuranceManager } from '@/components/admin/admin-insurance-manager';
import { canAccessAdminPanel, getUserAdminPermissions } from '@/lib/admin/permissions';

export const metadata = {
  title: 'Insurance Deals Management | Admin | DhanAI',
  description: 'Manage approved insurance deals, review pending submissions, and import partner policies',
};

export default async function AdminInsurancePage() {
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

  // Fetch approved deals safely with fallbacks
  const deals = (await getBestInsuranceDeals(undefined, true).catch(() => [])) || [];

  // Fetch pending requests for the request board
  const requests = await db.insuranceDealRequest
    .findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    })
    .catch(() => []);

  const parsedRequests = requests.map((req) => {
    let features: string[] = [];
    try {
      features = JSON.parse(req.features);
    } catch {
      features = [];
    }
    return {
      ...req,
      features,
      createdAt: req.createdAt.toISOString(),
      updatedAt: req.updatedAt.toISOString(),
      reviewedAt: req.reviewedAt ? req.reviewedAt.toISOString() : null,
    };
  });

  // Fetch user permissions for granular action gates
  const userPermissions = await getUserAdminPermissions(user.id, user.email);

  return (
    <div className='pb-8'>
      <AdminInsuranceManager
        initialDeals={deals}
        initialRequests={parsedRequests as any}
        userPermissions={userPermissions}
      />
    </div>
  );
}
