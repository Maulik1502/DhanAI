import { z } from 'zod';
import { requireUserId, fail, ok, validateJson } from '@/lib/api/responses';
import { db } from '@/lib/db';
import { isAdminEmail } from '@/lib/config/admin';
import {
  getBestEmergencyDeals,
  saveAdminEmergencyDeal,
  deleteAdminEmergencyDeal,
  refreshEmergencyDealsInMarket,
  type EmergencyDeal,
} from '@/lib/market/emergency-deals';

import { AdminModule, AdminAction, requireAdminPermission } from '@/lib/admin/permissions';

const dealSchema = z.object({
  id: z.string().min(1),
  category: z.enum(['SAVINGS_ACCOUNT', 'LIQUID_MF', 'SWEEP_FD', 'ARBITRAGE']),
  provider: z.string().min(1),
  instrumentName: z.string().min(1),
  expectedReturn: z.number().positive(),
  instantLiquidity: z.string().min(1),
  lockInPeriod: z.string().min(1),
  minInvestment: z.number().nonnegative(),
  rating: z.number().min(1).max(5),
  features: z.array(z.string()),
  bestFor: z.string().min(1),
  taxImplication: z.string().min(1),
  discountText: z.string().optional(),
  sourceUrl: z.string().optional(),
  affiliateCommission: z.string().optional(),
  priorityOrder: z.number().optional(),
  isSponsored: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export async function GET() {
  const adminCheck = await requireAdminPermission(AdminModule.EMERGENCY, AdminAction.VIEW);
  if ('error' in adminCheck) return adminCheck.error;

  const deals = await getBestEmergencyDeals(undefined, true);
  return ok(deals);
}

export async function POST(request: Request) {
  const adminCheck = await requireAdminPermission(AdminModule.EMERGENCY, AdminAction.ADD);
  if ('error' in adminCheck) return adminCheck.error;

  try {
    const body = await request.json();
    const parsed = dealSchema.safeParse(body);

    if (!parsed.success) {
      return fail('Invalid emergency deal payload: ' + parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', '), 400);
    }

    const saved = await saveAdminEmergencyDeal(parsed.data as EmergencyDeal);
    return ok(saved);
  } catch (err: any) {
    return fail(err.message || 'Failed to save emergency deal', 500);
  }
}

export async function DELETE(request: Request) {
  const adminCheck = await requireAdminPermission(AdminModule.EMERGENCY, AdminAction.DELETE);
  if ('error' in adminCheck) return adminCheck.error;

  const { searchParams } = new URL(request.url);
  const dealId = searchParams.get('id');

  if (!dealId) {
    return fail('Deal ID is required', 400);
  }

  try {
    await deleteAdminEmergencyDeal(dealId);
    return ok({ deleted: true, id: dealId });
  } catch (err: any) {
    return fail(err.message || 'Failed to delete emergency deal', 500);
  }
}

export async function PUT(request: Request) {
  const adminCheck = await requireAdminPermission(AdminModule.EMERGENCY, AdminAction.EDIT);
  if ('error' in adminCheck) return adminCheck.error;

  try {
    const result = await refreshEmergencyDealsInMarket();
    return ok({ refreshed: true, ...result });
  } catch (err: any) {
    return fail(err.message || 'Failed to refresh emergency deals', 500);
  }
}
