import { z } from 'zod';
import { requireUserId, fail, ok, validateJson } from '@/lib/api/responses';
import { db } from '@/lib/db';
import { isAdminEmail } from '@/lib/config/admin';
import {
  getBestInsuranceDeals,
  saveAdminInsuranceDeal,
  deleteAdminInsuranceDeal,
  refreshInsuranceDealsInMarket,
  type InsuranceDeal,
} from '@/lib/market/insurance-deals';

import { AdminModule, AdminAction, requireAdminPermission } from '@/lib/admin/permissions';

const dealSchema = z.object({
  id: z.string().min(1),
  category: z.enum(['TERM', 'HEALTH', 'CRITICAL_ILLNESS', 'MOTOR']),
  provider: z.string().min(1),
  planName: z.string().min(1),
  coverAmount: z.number().positive(),
  annualPremium: z.number().positive(),
  originalPremium: z.number().positive().optional(),
  discountText: z.string().optional(),
  discountPercent: z.number().min(0).max(100).optional(),
  claimSettlementRatio: z.number().min(0).max(100),
  solvencyRatio: z.number().positive(),
  features: z.array(z.string()),
  bestFor: z.string().min(1),
  rating: z.number().min(1).max(5),
  networkHospitals: z.number().optional(),
  sourceUrl: z.string().optional(),
  affiliateCommission: z.string().optional(),
  priorityOrder: z.number().optional(),
  isSponsored: z.boolean().optional(),
  isActive: z.boolean().optional(),
  autoUpdateAllowed: z.boolean().optional(),
});

export async function GET() {
  const adminCheck = await requireAdminPermission(AdminModule.INSURANCE, AdminAction.VIEW);
  if ('error' in adminCheck) return adminCheck.error;

  const deals = await getBestInsuranceDeals(undefined, true);
  return ok(deals);
}

export async function POST(request: Request) {
  // Check permission: ADD or EDIT or UPLOAD_SINGLE
  let adminCheck = await requireAdminPermission(AdminModule.INSURANCE, AdminAction.ADD);
  if ('error' in adminCheck) {
    adminCheck = await requireAdminPermission(AdminModule.INSURANCE, AdminAction.EDIT);
    if ('error' in adminCheck) {
      adminCheck = await requireAdminPermission(AdminModule.INSURANCE, AdminAction.UPLOAD_SINGLE);
      if ('error' in adminCheck) return adminCheck.error;
    }
  }

  try {
    const body = await validateJson(request, dealSchema);
    const saved = await saveAdminInsuranceDeal({
      ...body,
      approvedBy: adminCheck.userId,
      approvedByEmail: adminCheck.email,
    } as InsuranceDeal);
    return ok(saved, 'Insurance deal updated successfully');
  } catch (error) {
    return fail(error, 400);
  }
}

export async function DELETE(request: Request) {
  const adminCheck = await requireAdminPermission(AdminModule.INSURANCE, AdminAction.DELETE);
  if ('error' in adminCheck) return adminCheck.error;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return fail('Deal id required', 400);

    await deleteAdminInsuranceDeal(id);
    return ok({ id }, 'Insurance deal deleted');
  } catch (error) {
    return fail(error, 400);
  }
}

// Trigger immediate market refresh sync
export async function PUT() {
  const adminCheck = await requireAdminPermission(AdminModule.INSURANCE, AdminAction.EDIT);
  if ('error' in adminCheck) return adminCheck.error;

  const res = await refreshInsuranceDealsInMarket();
  return ok(res, 'Market insurance deals refreshed and synced into Redis & DB');
}
