import { z } from 'zod';
import { requireUserId, fail, ok, validateJson } from '@/lib/api/responses';
import { db } from '@/lib/db';
import { AdminModule, AdminAction, requireAdminPermission } from '@/lib/admin/permissions';
import { sanitizePriorityOrder, saveAdminInsuranceDeal, type InsuranceDeal } from '@/lib/market/insurance-deals';

const createRequestSchema = z.object({
  dealRefId: z.string().optional(),
  category: z.enum(['TERM', 'HEALTH', 'CRITICAL_ILLNESS', 'MOTOR']),
  provider: z.string().min(1, 'Provider is required'),
  planName: z.string().min(1, 'Plan name is required'),
  coverAmount: z.number().positive(),
  annualPremium: z.number().positive(),
  originalPremium: z.number().positive().optional(),
  discountText: z.string().optional(),
  discountPercent: z.number().min(0).max(100).optional(),
  claimSettlementRatio: z.number().min(0).max(100),
  solvencyRatio: z.number().positive(),
  features: z.array(z.string()).default([]),
  bestFor: z.string().min(1),
  rating: z.number().min(1).max(5),
  networkHospitals: z.number().optional(),
  sourceUrl: z.string().optional(),
  affiliateCommission: z.string().optional(),
  priorityOrder: z.number().optional(),
  isSponsored: z.boolean().optional(),
  notes: z.string().optional(),
  directPublish: z.boolean().optional(),
});

export async function GET(request: Request) {
  const adminCheck = await requireAdminPermission(AdminModule.INSURANCE, AdminAction.VIEW);
  if ('error' in adminCheck) return adminCheck.error;

  const { searchParams } = new URL(request.url);
  const statusParam = searchParams.get('status')?.toUpperCase();
  const categoryParam = searchParams.get('category')?.toUpperCase();

  const whereClause: any = {};
  if (statusParam && statusParam !== 'ALL') {
    whereClause.status = statusParam;
  }
  if (categoryParam && categoryParam !== 'ALL') {
    whereClause.category = categoryParam;
  }

  const requests = await db.insuranceDealRequest.findMany({
    where: whereClause,
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  const parsed = requests.map((req) => {
    let features: string[] = [];
    try {
      features = JSON.parse(req.features);
    } catch {
      features = [];
    }
    return {
      ...req,
      features,
    };
  });

  return ok(parsed);
}

export async function POST(request: Request) {
  // Check permission: UPLOAD_SINGLE or ADD or EDIT
  let adminCheck = await requireAdminPermission(AdminModule.INSURANCE, AdminAction.UPLOAD_SINGLE);
  if ('error' in adminCheck) {
    adminCheck = await requireAdminPermission(AdminModule.INSURANCE, AdminAction.ADD);
    if ('error' in adminCheck) {
      adminCheck = await requireAdminPermission(AdminModule.INSURANCE, AdminAction.EDIT);
      if ('error' in adminCheck) return adminCheck.error;
    }
  }

  try {
    const body = await validateJson(request, createRequestSchema);

    // Sanitize priority order: Sponsored 1-100, standard 101+
    const isSponsored = !!body.isSponsored;
    const priority = sanitizePriorityOrder(body.priorityOrder, isSponsored);

    // If user has APPROVE permission and selected direct publish
    const canApprove = adminCheck.isMaster;
    if (body.directPublish && canApprove) {
      const savedDeal = await saveAdminInsuranceDeal({
        category: body.category,
        provider: body.provider,
        planName: body.planName,
        coverAmount: body.coverAmount,
        annualPremium: body.annualPremium,
        originalPremium: body.originalPremium,
        discountText: body.discountText,
        discountPercent: body.discountPercent,
        claimSettlementRatio: body.claimSettlementRatio,
        solvencyRatio: body.solvencyRatio,
        features: body.features,
        bestFor: body.bestFor,
        rating: body.rating,
        networkHospitals: body.networkHospitals,
        sourceUrl: body.sourceUrl,
        affiliateCommission: body.affiliateCommission,
        priorityOrder: priority,
        isSponsored,
        isActive: true,
        approvedBy: adminCheck.userId,
        approvedByEmail: adminCheck.email,
        approvedAt: new Date().toISOString(),
      });

      // Also record the request as APPROVED
      const dealRequest = await db.insuranceDealRequest.create({
        data: {
          category: body.category,
          provider: body.provider,
          planName: body.planName,
          coverAmount: body.coverAmount,
          annualPremium: body.annualPremium,
          originalPremium: body.originalPremium,
          discountText: body.discountText,
          discountPercent: body.discountPercent,
          claimSettlementRatio: body.claimSettlementRatio,
          solvencyRatio: body.solvencyRatio,
          features: JSON.stringify(body.features || []),
          bestFor: body.bestFor,
          rating: body.rating,
          networkHospitals: body.networkHospitals,
          sourceUrl: body.sourceUrl,
          affiliateCommission: body.affiliateCommission,
          priorityOrder: priority,
          isSponsored,
          status: 'APPROVED',
          uploadedBy: adminCheck.userId,
          uploadedByEmail: adminCheck.email,
          reviewedBy: adminCheck.email,
          reviewedAt: new Date(),
          notes: body.notes || 'Directly published by authorized administrator',
        },
      });

      return ok(
        { request: dealRequest, deal: savedDeal },
        'Deal approved and published immediately'
      );
    }

    // Default flow: Enqueue in Request Board for approval
    const dealRequest = await db.insuranceDealRequest.create({
      data: {
        dealRefId: body.dealRefId,
        category: body.category,
        provider: body.provider,
        planName: body.planName,
        coverAmount: body.coverAmount,
        annualPremium: body.annualPremium,
        originalPremium: body.originalPremium,
        discountText: body.discountText,
        discountPercent: body.discountPercent,
        claimSettlementRatio: body.claimSettlementRatio,
        solvencyRatio: body.solvencyRatio,
        features: JSON.stringify(body.features || []),
        bestFor: body.bestFor,
        rating: body.rating,
        networkHospitals: body.networkHospitals,
        sourceUrl: body.sourceUrl,
        affiliateCommission: body.affiliateCommission,
        priorityOrder: priority,
        isSponsored,
        status: 'PENDING',
        uploadedBy: adminCheck.userId,
        uploadedByEmail: adminCheck.email,
        notes: body.notes,
      },
    });

    return ok(dealRequest, 'Insurance deal submitted to request board for approval');
  } catch (error) {
    return fail(error, 400);
  }
}
