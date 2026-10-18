import { getCurrentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { ProfileView } from '@/components/profile/profile-view';
import { db } from '@/lib/db';
import { canAccessAdminPanel } from '@/lib/admin/permissions';
import { isMasterAdmin } from '@/lib/config/master-admin';

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  // Server-side verification: ONLY Master Admin or active Delegated Admins with rights can access admin card
  const canAccessAdmin = await canAccessAdminPanel({
    id: user.id,
    email: user.email,
    isAdminPanelUser: (user as any).isAdminPanelUser,
  });

  const isMaster = isMasterAdmin(user.email);

  // Check whether Dual Auth (MFA) setup is completed in the database
  const mfaRecord = canAccessAdmin
    ? await db.adminMfaRecord
        .findUnique({
          where: { userId: user.id },
          select: { isSetupDone: true, lastUsedAt: true },
        })
        .catch(() => null)
    : null;

  const isMfaSetupDone = !!mfaRecord?.isSetupDone;

  return (
    <ProfileView
      user={user}
      canAccessAdmin={canAccessAdmin}
      isMfaSetupDone={isMfaSetupDone}
      isMasterAdmin={isMaster}
    />
  );
}
