import { z } from 'zod';
import { requireUserId, fail, ok, validateJson } from '@/lib/api/responses';
import { db } from '@/lib/db';
import { AdminModule, AdminAction, requireAdminPermission } from '@/lib/admin/permissions';
import {
  saveAdminInsuranceDeal,
  sanitizePriorityOrder,
  type InsuranceDeal,
} from '@/lib/market/insurance-deals';

const decisionSchema = z.object({
  action: z.enum(['APPROVE', 'REJECT']),
  rejectionReason: z.string().optional(),
  priorityOrder: z.number().optional(),
  isSponsored: z.boolean().optional(),
  autoUpdateAllowed: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  props: { params: Promise<{ id: string }> }
) {
  const { id } = await props.params;
  const adminCheck = await requireAdminPermission(AdminModule.INSURANCE, AdminAction.APPROVE);
  if ('error' in adminCheck) return adminCheck.error;

  try {
    const body = await validateJson(request, decisionSchema);

    const dealRequest = await db.insuranceDealRequest.findUnique({
      where: { id },
    });

    if (!dealRequest) {
      return fail('Insurance deal request not found', 404);
    }

    if (body.action === 'REJECT') {
      const updated = await db.insuranceDealRequest.update({
        where: { id },
        data: {
          status: 'REJECTED',
          rejectionReason: body.rejectionReason || 'Rejected by administrator',
          reviewedBy: adminCheck.email,
          reviewedAt: new Date(),
        },
      });

      return ok(updated, 'Insurance deal request rejected');
    }

    // APPROVE ACTION
    let features: string[] = [];
    try {
      features = JSON.parse(dealRequest.features);
    } catch {
      features = [];
    }

    const isSponsored = body.isSponsored ?? dealRequest.isSponsored;
    const priorityOrder = sanitizePriorityOrder(
      body.priorityOrder ?? dealRequest.priorityOrder,
      isSponsored
    );

    // Save to official approved InsuranceDeal table
    const approvedDeal = await saveAdminInsuranceDeal({
      id: dealRequest.dealRefId || undefined,
      category: dealRequest.category as any,
      provider: dealRequest.provider,
      planName: dealRequest.planName,
      coverAmount: dealRequest.coverAmount,
      annualPremium: dealRequest.annualPremium,
      originalPremium: dealRequest.originalPremium ?? undefined,
      discountText: dealRequest.discountText ?? undefined,
      discountPercent: dealRequest.discountPercent ?? undefined,
      claimSettlementRatio: dealRequest.claimSettlementRatio,
      solvencyRatio: dealRequest.solvencyRatio,
      features,
      bestFor: dealRequest.bestFor,
      rating: dealRequest.rating,
      networkHospitals: dealRequest.networkHospitals ?? undefined,
      sourceUrl: dealRequest.sourceUrl ?? undefined,
      affiliateCommission: dealRequest.affiliateCommission ?? undefined,
      priorityOrder,
      isSponsored,
      isActive: true,
      autoUpdateAllowed: body.autoUpdateAllowed ?? false,
      approvedBy: adminCheck.userId,
      approvedByEmail: adminCheck.email,
      approvedAt: new Date().toISOString(),
      sourceRequestId: dealRequest.id,
    });

    // Mark request as APPROVED
    const updatedRequest = await db.insuranceDealRequest.update({
      where: { id },
      data: {
        status: 'APPROVED',
        priorityOrder,
        isSponsored,
        reviewedBy: adminCheck.email,
        reviewedAt: new Date(),
      },
    });

    return ok(
      { request: updatedRequest, deal: approvedDeal },
      'Insurance deal approved and published to consumer feed'
    );
  } catch (error) {
    return fail(error, 400);
  }
}
