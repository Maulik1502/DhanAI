import { db } from '@/lib/db';
import { ok } from '@/lib/api/responses';
import { verifyAdminAuth } from '@/lib/admin/mfa';

export async function POST() {
  const adminAuth = await verifyAdminAuth();
  if ('error' in adminAuth) return adminAuth.error;

  const { userId, email } = adminAuth;

  // Check if AdminMfaRecord exists
  const mfaRecord = await db.adminMfaRecord.findUnique({
    where: { userId },
  }).catch(() => null);

  if (!mfaRecord || !mfaRecord.isSetupDone) {
    return ok({
      step: 'SETUP_REQUIRED',
      email,
      isSetupDone: false,
    }, 'First-time MFA setup required. OTP verification needed.');
  }

  return ok({
    step: 'TOTP_REQUIRED',
    email,
    isSetupDone: true,
    lastUsedAt: mfaRecord.lastUsedAt,
  }, 'Dual-Factor Authenticator code required.');
}
