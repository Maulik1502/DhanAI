import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { fail, ok } from '@/lib/api/responses';
import {
  generateQrCodeDataUrl,
  generateTotpKeyUri,
  generateTotpSecret,
  verifyAdminAuth,
  verifyOtpHash,
} from '@/lib/admin/mfa';

export async function POST(req: NextRequest) {
  const adminAuth = await verifyAdminAuth();
  if ('error' in adminAuth) return adminAuth.error;

  const { userId, email } = adminAuth;

  let body: any = {};
  try {
    body = await req.json();
  } catch {
    return fail('Invalid JSON body.', 400);
  }

  const { otp } = body;
  if (!otp || typeof otp !== 'string' || otp.trim().length !== 6) {
    return fail('Please provide a valid 6-digit verification code.', 400);
  }

  const cleanOtp = otp.trim();

  // 1. Fetch challenge
  const challenge = await db.adminOtpChallenge.findUnique({
    where: { userId },
  }).catch(() => null);

  if (!challenge) {
    return fail('No verification challenge found. Please request a new code.', 400);
  }

  // 2. Check expiration
  if (new Date() > challenge.expiresAt) {
    await db.adminOtpChallenge.delete({ where: { userId } }).catch(() => null);
    return fail('Verification code has expired. Please request a new code.', 400);
  }

  // 3. Check attempt limit
  if (challenge.attempts >= 5) {
    await db.adminOtpChallenge.delete({ where: { userId } }).catch(() => null);
    return fail('Too many failed attempts. For security, please request a new verification code.', 429);
  }

  const ipAddress =
    req.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    req.headers.get('x-real-ip') ||
    '127.0.0.1';

  // 4. Verify OTP against bcrypt hash
  const isValid = await verifyOtpHash(cleanOtp, challenge.otpHash);
  if (!isValid) {
    const updatedAttempts = challenge.attempts + 1;
    await db.adminOtpChallenge.update({
      where: { userId },
      data: { attempts: updatedAttempts },
    }).catch(() => null);

    const remaining = Math.max(0, 5 - updatedAttempts);

    // Record failed OTP attempt audit log
    await db.auditLog.create({
      data: {
        userId,
        action: 'ADMIN_MFA_OTP_VERIFY_FAILED',
        entity: 'AdminOtpChallenge',
        ipAddress,
        metadata: JSON.stringify({
          email,
          attempt: updatedAttempts,
          remainingAttempts: remaining,
          timestamp: new Date().toISOString(),
        }),
      },
    }).catch(() => null);

    return fail(`Invalid verification code. ${remaining} attempts remaining.`, 401);
  }

  // 5. OTP is verified! Generate new TOTP secret & QR code
  const totpSecret = generateTotpSecret();
  const keyUri = generateTotpKeyUri(email, totpSecret);
  const qrCodeDataUrl = await generateQrCodeDataUrl(keyUri);

  // 6. Upsert AdminMfaRecord (isSetupDone remains false until first TOTP code confirmed)
  await db.adminMfaRecord.upsert({
    where: { userId },
    update: {
      email,
      totpSecret,
      isSetupDone: false,
    },
    create: {
      userId,
      email,
      totpSecret,
      isSetupDone: false,
    },
  });

  // 7. Cleanup challenge record
  await db.adminOtpChallenge.delete({ where: { userId } }).catch(() => null);

  // 8. Log successful OTP verification audit
  await db.auditLog.create({
    data: {
      userId,
      action: 'ADMIN_MFA_OTP_VERIFIED',
      entity: 'AdminMfaRecord',
      ipAddress,
      metadata: JSON.stringify({
        email,
        status: 'SUCCESS',
        timestamp: new Date().toISOString(),
      }),
    },
  }).catch(() => null);

  return ok({
    verified: true,
    qrCodeDataUrl,
    manualSecret: totpSecret,
    accountName: email,
    issuer: 'DhanAI Admin',
  }, 'OTP verified. Please scan the QR code with Google Authenticator and confirm the 6-digit code.');
}
