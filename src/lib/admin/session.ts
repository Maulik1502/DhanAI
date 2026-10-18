import crypto from 'crypto';
import { ReadonlyRequestCookies } from 'next/dist/server/web/spec-extension/adapters/request-cookies';
import { NextResponse } from 'next/server';

export const ADMIN_SESSION_COOKIE_NAME = 'dhanai_admin_session';
export const ADMIN_SESSION_MAX_AGE_SECONDS = 2 * 60 * 60; // 2 hours

export interface AdminSessionPayload {
  userId: string;
  email: string;
  role: 'ADMIN_ELEVATED';
  isMaster: boolean;
  iat: number;
  exp: number;
}

function getSecretKey(): string {
  const secret = process.env.NEXTAUTH_SECRET || process.env.CRON_SECRET || 'dhanai-fallback-admin-secret-key-32chars';
  return secret;
}

/**
 * Creates an HMAC-SHA256 signature for the given payload string.
 */
function createSignature(data: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(data).digest('base64url');
}

/**
 * Signs and packages an AdminSessionPayload into a tamper-proof token string.
 * Format: <base64urlPayload>.<signature>
 */
export function signAdminSessionToken(payload: AdminSessionPayload): string {
  const secret = getSecretKey();
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = createSignature(encodedPayload, secret);
  return `${encodedPayload}.${signature}`;
}

/**
 * Verifies and decodes an AdminSessionToken string.
 * Returns null if token is invalid, tampered with, or expired.
 */
export function verifyAdminSessionToken(token: string | null | undefined): AdminSessionPayload | null {
  if (!token || typeof token !== 'string') return null;

  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encodedPayload, signature] = parts;
  const secret = getSecretKey();
  const expectedSignature = createSignature(encodedPayload, secret);

  // Timing safe comparison to prevent timing attacks
  try {
    const signatureBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expectedSignature);
    if (signatureBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(signatureBuffer, expectedBuffer)) {
      return null;
    }

    const payloadJson = Buffer.from(encodedPayload, 'base64url').toString('utf-8');
    const payload = JSON.parse(payloadJson) as AdminSessionPayload;

    if (!payload.userId || !payload.exp || payload.role !== 'ADMIN_ELEVATED') {
      return null;
    }

    // Check expiration
    const nowSeconds = Math.floor(Date.now() / 1000);
    if (payload.exp < nowSeconds) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

/**
 * Extracts and verifies the admin session from server cookies.
 */
export function getAdminSessionFromCookies(cookieStore: {
  get: (name: string) => { value: string } | undefined;
}): AdminSessionPayload | null {
  const cookie = cookieStore.get(ADMIN_SESSION_COOKIE_NAME);
  if (!cookie?.value) return null;
  return verifyAdminSessionToken(cookie.value);
}

/**
 * Attaches the elevated admin session cookie to a NextResponse.
 */
export function setAdminSessionCookie(
  response: NextResponse,
  payload: Omit<AdminSessionPayload, 'iat' | 'exp' | 'role'>
): void {
  const now = Math.floor(Date.now() / 1000);
  const fullPayload: AdminSessionPayload = {
    ...payload,
    role: 'ADMIN_ELEVATED',
    iat: now,
    exp: now + ADMIN_SESSION_MAX_AGE_SECONDS,
  };

  const token = signAdminSessionToken(fullPayload);

  response.cookies.set({
    name: ADMIN_SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: ADMIN_SESSION_MAX_AGE_SECONDS,
  });

  // Also maintain backward-compatible mfa cookie with same expiration
  response.cookies.set({
    name: 'admin_mfa_verified',
    value: `${payload.userId}:${Date.now()}`,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: ADMIN_SESSION_MAX_AGE_SECONDS,
  });
}

/**
 * Clears the elevated admin session cookie.
 */
export function clearAdminSessionCookie(response: NextResponse): void {
  response.cookies.set({
    name: ADMIN_SESSION_COOKIE_NAME,
    value: '',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: 0,
  });

  response.cookies.set({
    name: 'admin_mfa_verified',
    value: '',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: 0,
  });
}
