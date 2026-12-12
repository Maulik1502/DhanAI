import { getCurrentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { db } from '@/lib/db';
import { canAccessAdminPanel } from '@/lib/admin/permissions';
import { getAdminSessionFromCookies } from '@/lib/admin/session';

import { isMasterAdmin } from '@/lib/config/master-admin';
import { AdminLayoutFrame } from '@/components/admin/admin-layout-frame';
import { ensurePlatformDefaultsSeeded } from '@/lib/admin/seed-platform';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }

  // 1. Verify administrative access rights (Master Admin or Active Delegated Admin)
  const hasAccess = await canAccessAdminPanel({
    id: user.id,
    email: user.email,
    isAdminPanelUser: (user as any).isAdminPanelUser,
  });

  if (!hasAccess) {
    redirect('/dashboard');
  }

  // 2. ZERO-EXCEPTION MANDATORY DUAL AUTH:
  // Without Dual Auth enabled, NO USER can access Admin Panel (even Master Admin)
  const mfaRecord = await db.adminMfaRecord.findUnique({
    where: { userId: user.id },
  }).catch(() => null);

  if (!mfaRecord || !mfaRecord.isSetupDone) {
    redirect('/profile?mfa_setup_required=true');
  }

  // 3. SEPARATE ELEVATED ADMIN SESSION:
  // Must possess a valid, cryptographically signed, unexpired 'dhanai_admin_session' token
  const cookieStore = await cookies();
  const adminSession = getAdminSessionFromCookies(cookieStore);

  if (!adminSession || adminSession.userId !== user.id) {
    redirect('/profile?mfa_required=true');
  }

  // 4. Ensure platform tasks, AI feature configs & operational baseline are seeded
  await ensurePlatformDefaultsSeeded().catch(() => {});

  const isMaster = isMasterAdmin(user.email);

  return (
    <AdminLayoutFrame userEmail={user.email || undefined} isMaster={isMaster}>
      {children}
    </AdminLayoutFrame>
  );
}
