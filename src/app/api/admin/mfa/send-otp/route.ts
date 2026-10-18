import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { fail, ok } from '@/lib/api/responses';
import {
  generateNumericOtp,
  hashOtp,
  verifyAdminAuth,
} from '@/lib/admin/mfa';
import { sendAdminOtpEmail } from '@/lib/email/send-admin-otp';
import { checkRateLimit } from '@/lib/redis';

export async function POST(req: NextRequest) {
  const adminAuth = await verifyAdminAuth();
  if ('error' in adminAuth) return adminAuth.error;

  const { userId, email, name } = adminAuth;

  let body: any = {};
  try {
    body = await req.json().catch(() => ({}));
  } catch {}

  const reason = body?.reason === 'RESET' ? 'RESET' : 'SETUP';

  const ipAddress =
    req.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    req.headers.get('x-real-ip') ||
    '127.0.0.1';

  // 1. Rate limiting & Lockout: Maximum 5 resends per 10 minutes (600 seconds)
  const rateLimit = await checkRateLimit(userId, 'admin_otp_resend', 5, 600);
  if (!rateLimit.allowed) {
    const secondsRemaining = Math.max(1, Math.ceil((rateLimit.resetAt - Date.now()) / 1000));
    const minutesRemaining = Math.ceil(secondsRemaining / 60);

    // Log rate limit lockout event in DB
    await db.auditLog.create({
      data: {
        userId,
        action: 'ADMIN_MFA_OTP_RATE_LIMITED',
        entity: 'AdminOtpChallenge',
        ipAddress,
        metadata: JSON.stringify({
          email,
          reason,
          maxAttempts: 5,
          secondsRemaining,
          lockedUntil: new Date(rateLimit.resetAt).toISOString(),
          timestamp: new Date().toISOString(),
        }),
      },
    }).catch(() => null);

    return fail(
      `Resend limit reached (5 attempts). Locked for 10 minutes. Please try again in ${minutesRemaining} min (${secondsRemaining}s).`,
      429
    );
  }

  // 2. Generate 6-digit OTP and bcrypt hash
  const rawOtp = generateNumericOtp(6);
  const otpHash = await hashOtp(rawOtp);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  // 3. Upsert AdminOtpChallenge
  const challenge = await db.adminOtpChallenge.upsert({
    where: { userId },
    update: {
      email,
      otpHash,
      expiresAt,
      attempts: 0,
      createdAt: new Date(),
    },
    create: {
      userId,
      email,
      otpHash,
      expiresAt,
      attempts: 0,
    },
  });

  // 4. Dispatch OTP email
  const sendResult = await sendAdminOtpEmail({
    email,
    name,
    otp: rawOtp,
    reason,
  });

  if (!sendResult.success && !sendResult.simulated) {
    // Log dispatch failure in DB
    await db.auditLog.create({
      data: {
        userId,
        action: 'ADMIN_MFA_OTP_DISPATCH_FAILED',
        entity: 'AdminOtpChallenge',
        entityId: challenge.id,
        ipAddress,
        metadata: JSON.stringify({
          email,
          reason,
          error: sendResult.error,
          timestamp: new Date().toISOString(),
        }),
      },
    }).catch(() => null);

    return fail(sendResult.error || 'Failed to dispatch verification email. Please check network.', 500);
  }

  // 5. Store successful OTP send activity in DB AuditLog
  await db.auditLog.create({
    data: {
      userId,
      action: reason === 'RESET' ? 'ADMIN_MFA_RESET_OTP_SENT' : 'ADMIN_MFA_SETUP_OTP_SENT',
      entity: 'AdminOtpChallenge',
      entityId: challenge.id,
      ipAddress,
      metadata: JSON.stringify({
        email,
        recipientName: name,
        reason,
        status: sendResult.simulated ? 'SIMULATED' : 'DELIVERED',
        deliveryId: sendResult.deliveryId || null,
        remainingAttempts: rateLimit.remaining,
        expiresAt: expiresAt.toISOString(),
        timestamp: new Date().toISOString(),
      }),
    },
  }).catch(() => null);

  const isDev = process.env.NODE_ENV !== 'production';

  return ok({
    sent: true,
    email,
    reason,
    remainingAttempts: rateLimit.remaining,
    expiresInMinutes: 10,
    devOtp: isDev ? rawOtp : undefined,
  }, `A 6-digit verification code has been dispatched to ${email}.`);
}
