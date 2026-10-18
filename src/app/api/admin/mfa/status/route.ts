import { db } from '@/lib/db';
import { ok } from '@/lib/api/responses';
import { verifyAdminAuth } from '@/lib/admin/mfa';

export async function GET() {
  const adminAuth = await verifyAdminAuth();
  if ('error' in adminAuth) return adminAuth.error;

  const { userId, email } = adminAuth;

  const mfaRecord = await db.adminMfaRecord.findUnique({
    where: { userId },
  }).catch(() => null);

  return ok({
    isMfaSetup: !!mfaRecord?.isSetupDone,
    lastUsedAt: mfaRecord?.lastUsedAt || null,
    createdAt: mfaRecord?.createdAt || null,
    email,
  });
}
