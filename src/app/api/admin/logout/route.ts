import { NextResponse } from 'next/server';
import { clearAdminSessionCookie } from '@/lib/admin/session';
import { ok } from '@/lib/api/responses';

export async function POST() {
  const response = ok({ loggedOut: true }, 'Admin session terminated successfully.');
  clearAdminSessionCookie(response);
  return response;
}
