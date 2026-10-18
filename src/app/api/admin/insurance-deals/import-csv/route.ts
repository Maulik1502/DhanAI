import { z } from 'zod';
import { requireUserId, fail, ok, validateJson } from '@/lib/api/responses';
import { db } from '@/lib/db';
import { AdminModule, AdminAction, requireAdminPermission } from '@/lib/admin/permissions';
import { sanitizePriorityOrder } from '@/lib/market/insurance-deals';

const csvRowSchema = z.object({
  category: z.string().min(1),
  provider: z.string().min(1),
  planName: z.string().min(1),
  coverAmount: z.coerce.number(),
  annualPremium: z.coerce.number(),
  originalPremium: z.coerce.number().optional(),
  discountText: z.string().optional(),
  discountPercent: z.coerce.number().optional(),
  claimSettlementRatio: z.coerce.number(),
  solvencyRatio: z.coerce.number(),
  features: z.union([z.array(z.string()), z.string()]).transform((v) => {
    if (Array.isArray(v)) return v;
    if (typeof v === 'string') {
      return v
        .split(/[;|]/)
        .map((s) => s.trim())
        .filter(Boolean);
    }
    return [];
  }),
  bestFor: z.string().optional(),
  rating: z.coerce.number().default(4.5),
  networkHospitals: z.coerce.number().optional(),
  sourceUrl: z.string().optional(),
  affiliateCommission: z.string().optional(),
  isSponsored: z.union([z.boolean(), z.string()]).optional().transform((v) => {
    if (typeof v === 'boolean') return v;
    if (typeof v === 'string') return v.toLowerCase() === 'true' || v === '1';
    return false;
  }),
});

const bulkImportSchema = z.object({
  batchName: z.string().optional(),
  rows: z.array(csvRowSchema).min(1, 'At least 1 row is required'),
});

export async function POST(request: Request) {
  const adminCheck = await requireAdminPermission(AdminModule.INSURANCE, AdminAction.UPLOAD_CSV);
  if ('error' in adminCheck) return adminCheck.error;

  try {
    const body = await validateJson(request, bulkImportSchema);
    const csvBatchId = `batch-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    const createdRequests = [];
    let standardCounter = 1;
    let sponsoredCounter = 1;

    for (const row of body.rows) {
      const isSponsored = !!row.isSponsored;
      const priorityOrder = isSponsored
        ? sanitizePriorityOrder(undefined, true, sponsoredCounter++)
        : sanitizePriorityOrder(undefined, false, standardCounter++);

      const req = await db.insuranceDealRequest.create({
        data: {
          category: row.category.toUpperCase(),
          provider: row.provider.trim(),
          planName: row.planName.trim(),
          coverAmount: row.coverAmount,
          annualPremium: row.annualPremium,
          originalPremium: row.originalPremium,
          discountText: row.discountText?.trim() || undefined,
          discountPercent: row.discountPercent,
          claimSettlementRatio: row.claimSettlementRatio,
          solvencyRatio: row.solvencyRatio,
          features: JSON.stringify(row.features),
          bestFor: (row.bestFor && row.bestFor.trim()) || 'Reliable market coverage',
          rating: typeof row.rating === 'number' ? row.rating : 4.5,
          networkHospitals: row.networkHospitals,
          sourceUrl: row.sourceUrl?.trim() || undefined,
          affiliateCommission: row.affiliateCommission?.trim() || undefined,
          priorityOrder,
          isSponsored,
          status: 'PENDING',
          uploadedBy: adminCheck.userId,
          uploadedByEmail: adminCheck.email,
          csvBatchId,
          notes: body.batchName ? `Batch: ${body.batchName}` : 'Bulk CSV Upload',
        },
      });

      createdRequests.push(req);
    }

    return ok(
      {
        csvBatchId,
        count: createdRequests.length,
        status: 'PENDING',
      },
      `Successfully queued ${createdRequests.length} insurance deals to Request Board for approval.`
    );
  } catch (error) {
    return fail(error, 400);
  }
}
