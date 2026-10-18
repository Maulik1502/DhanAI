import { generateSecret, generateURI, verifySync } from 'otplib';
import QRCode from 'qrcode';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

/**
 * Generates a new Base32 TOTP secret.
 */
export function generateTotpSecret(): string {
  return generateSecret();
}

/**
 * Builds the otpauth:// URI for Google Authenticator.
 */
export function generateTotpKeyUri(email: string, secret: string): string {
  return generateURI({
    issuer: 'DhanAI Admin',
    label: email,
    secret,
  });
}

/**
 * Generates a Data URL (base64 image) for the QR code.
 */
export async function generateQrCodeDataUrl(otpauthUri: string): Promise<string> {
  return QRCode.toDataURL(otpauthUri, {
    width: 260,
    margin: 2,
    color: {
      dark: '#0f172a', // slate-900
      light: '#ffffff',
    },
  });
}

/**
 * Verifies a 6-digit TOTP token against the secret.
 */
export function verifyTotpToken(token: string, secret: string): boolean {
  try {
    const result = verifySync({
      token: token.trim(),
      secret,
      epochTolerance: 30, // +/- 30 seconds drift tolerance
    });
    return result.valid;
  } catch (error) {
    console.error('[MFA] TOTP verification error:', error);
    return false;
  }
}

/**
 * Generates a secure random 6-digit numeric OTP.
 */
export function generateNumericOtp(digits = 6): string {
  const min = Math.pow(10, digits - 1);
  const max = Math.pow(10, digits) - 1;
  const num = crypto.randomInt(min, max + 1);
  return num.toString();
}

/**
 * Hashes an OTP with bcrypt.
 */
export async function hashOtp(otp: string): Promise<string> {
  return bcrypt.hash(otp, 10);
}

/**
 * Verifies an OTP against a bcrypt hash.
 */
export async function verifyOtpHash(otp: string, hash: string): Promise<boolean> {
  return bcrypt.compare(otp, hash);
}

/**
 * Standard admin identity and role verification.
 */
export async function verifyAdminAuth() {
  const { db } = await import('@/lib/db');
  const { fail, requireUserId } = await import('@/lib/api/responses');
  const { isAdminEmail } = await import('@/lib/config/admin');
  const { isDemoUser } = await import('@/lib/demo-data');

  const auth = await requireUserId();
  if ('error' in auth) return { error: auth.error };

  // 1. Block demo / preview accounts
  if (isDemoUser(auth.userId)) {
    return { error: fail('Access Denied: Demo users cannot access the Admin Panel.', 403) };
  }

  // 2. Fetch user from database to verify email & access
  const dbUser = await db.user.findUnique({
    where: { id: auth.userId },
    select: { id: true, email: true, name: true, isAdminPanelUser: true },
  }).catch(() => null);

  const emailToCheck = dbUser?.email || (auth.user as any)?.email;
  const { isMasterAdmin } = await import('@/lib/config/master-admin');
  const { canAccessAdminPanel } = await import('@/lib/admin/permissions');

  const isMaster = isMasterAdmin(emailToCheck);
  const hasAccess = isMaster || (await canAccessAdminPanel({
    id: auth.userId,
    email: emailToCheck,
    isAdminPanelUser: dbUser?.isAdminPanelUser,
  })) || isAdminEmail(emailToCheck);

  if (!hasAccess) {
    return { error: fail('Access Denied: This account is not authorized for administrative access.', 403) };
  }

  // Ensure production tables are created automatically
  const { ensureDatabaseSchema } = await import('@/lib/db');
  await ensureDatabaseSchema();

  return {
    userId: dbUser?.id || auth.userId,
    email: emailToCheck as string,
    name: dbUser?.name || (auth.user as any)?.name || 'Admin',
    isMaster,
    user: dbUser || auth.user,
  };
}
