import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { fail, ok } from '@/lib/api/responses';
import { verifyAdminAuth, verifyOtpHash } from '@/lib/admin/mfa';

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

  const { otp } = body;
  if (!otp || typeof otp !== 'string' || otp.trim().length !== 6) {
    return fail('Please provide the 6-digit reset confirmation code sent to your email.', 400);
  }

  const cleanOtp = otp.trim();

  // 1. Fetch challenge
  const challenge = await db.adminOtpChallenge.findUnique({
    where: { userId },
  }).catch(() => null);

  if (!challenge) {
    return fail('No reset challenge found. Please request a new reset code.', 400);
  }

  // 2. Check expiration
  if (new Date() > challenge.expiresAt) {
    await db.adminOtpChallenge.delete({ where: { userId } }).catch(() => null);
    return fail('Reset confirmation code has expired. Please request a new code.', 400);
  }

  // 3. Check attempts
  if (challenge.attempts >= 5) {
    await db.adminOtpChallenge.delete({ where: { userId } }).catch(() => null);
    return fail('Too many failed attempts. For security, please request a new reset code.', 429);
  }

  // 4. Verify OTP against bcrypt hash
  const isValid = await verifyOtpHash(cleanOtp, challenge.otpHash);
  if (!isValid) {
    const updatedAttempts = challenge.attempts + 1;
    await db.adminOtpChallenge.update({
      where: { userId },
      data: { attempts: updatedAttempts },
    }).catch(() => null);

    const remaining = Math.max(0, 5 - updatedAttempts);
    return fail(`Invalid reset code. ${remaining} attempts remaining.`, 401);
  }

  // 5. Delete existing AdminMfaRecord to wipe credentials
  await db.adminMfaRecord.deleteMany({
    where: { userId },
  }).catch(() => null);

  // 6. Delete challenge
  await db.adminOtpChallenge.delete({
    where: { userId },
  }).catch(() => null);

  // 7. Audit log
  await db.auditLog.create({
    data: {
      userId,
      action: 'ADMIN_MFA_RESET',
      entity: 'AdminMfaRecord',
      metadata: JSON.stringify({ email, timestamp: new Date().toISOString() }),
    },
  }).catch(() => null);

  // 8. Return response & clear cookie
  const response = ok({
    reset: true,
  }, 'Dual-Factor Authentication has been reset. You can now set up Google Authenticator again.');

  response.cookies.delete('admin_mfa_verified');

  return response;
}
