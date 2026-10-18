import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { fail, ok } from '@/lib/api/responses';
import { verifyAdminAuth, verifyTotpToken } from '@/lib/admin/mfa';
import { setAdminSessionCookie } from '@/lib/admin/session';
import { isMasterAdmin } from '@/lib/config/master-admin';

export async function POST(req: NextRequest) {
  const adminAuth = await verifyAdminAuth();
  if ('error' in adminAuth) return adminAuth.error;

  const { userId, email } = adminAuth;

  let body: any = {};
  try {
    body = await req.json();
  } catch {
    return fail('Invalid JSON request body.', 400);
  }

  const { token } = body;
  if (!token || typeof token !== 'string' || token.trim().length !== 6) {
    return fail('Please provide a 6-digit code from Google Authenticator.', 400);
  }

  const cleanToken = token.trim();

  // 1. Fetch MFA record
  const mfaRecord = await db.adminMfaRecord.findUnique({
    where: { userId },
  }).catch(() => null);

  if (!mfaRecord || !mfaRecord.totpSecret) {
    return fail('Dual-Factor Authentication has not been initialized for this account. Please set up Authenticator first.', 400);
  }

  const ipAddress =
    req.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    req.headers.get('x-real-ip') ||
    '127.0.0.1';

  // 2. Verify TOTP token
  const isValid = verifyTotpToken(cleanToken, mfaRecord.totpSecret);
  if (!isValid) {
    await db.auditLog.create({
      data: {
        userId,
        action: 'ADMIN_MFA_FAILED',
        entity: 'AdminMfaRecord',
        ipAddress,
        metadata: JSON.stringify({ email, timestamp: new Date().toISOString() }),
      },
    }).catch(() => null);

    return fail('Invalid Authenticator code. Please make sure your phone time is synced and try again.', 401);
  }

  // 3. Mark setup as done & record lastUsedAt
  const now = new Date();
  await db.adminMfaRecord.update({
    where: { userId },
    data: {
      isSetupDone: true,
      lastUsedAt: now,
    },
  }).catch(() => null);

  // 4. Record audit success
  await db.auditLog.create({
    data: {
      userId,
      action: 'ADMIN_MFA_SUCCESS',
      entity: 'AdminMfaRecord',
      ipAddress,
      metadata: JSON.stringify({ email, timestamp: now.toISOString() }),
    },
  }).catch(() => null);

  // 5. Build success response & set cryptographic Admin Session Cookie
  const response = ok({
    verified: true,
    redirectUrl: '/admin/dashboard',
  }, 'Dual-Factor Authentication verified successfully.');

  setAdminSessionCookie(response, {
    userId,
    email,
    isMaster: isMasterAdmin(email),
  });

  return response;
}
