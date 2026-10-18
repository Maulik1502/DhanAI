import { db } from '@/lib/db';
import { ok, requireUserId, validateJson } from '@/lib/api/responses';
import { z } from 'zod';

const reportSchema = z.object({
  type: z.enum([
    'tax-statement',
    'annual-tax',
    'monthly-summary',
    'portfolio-performance',
    'net-worth-tracker',
    'goal-progress',
  ]),
  financialYear: z.string().optional(),
  format: z.enum(['PDF', 'JSON', 'PREVIEW']).optional().default('PREVIEW'),
});

export async function POST(request: Request) {
  const auth = await requireUserId();
  if ('error' in auth) return auth.error;
  const body = await validateJson(request, reportSchema);
  const payload = {
    type: body.type,
    financialYear: body.financialYear || '2025-26',
    format: body.format,
    generatedAt: new Date().toISOString(),
    deepLink: '/reports',
  };
  await db.auditLog.create({
    data: {
      userId: auth.userId,
      action: 'report_generated',
      entity: 'Report',
      metadata: JSON.stringify(payload),
    },
  });
  return ok(payload, 'Report generated successfully');
}
