import { z } from 'zod';
import { db } from '@/lib/db';
import { fail, ok, requireUserId, requireWritableUserId, validateJson } from '@/lib/api/responses';

const typeSchema = z.enum([
  'MUTUAL_FUND',
  'STOCK',
  'FD',
  'BOND',
  'PPF',
  'NPS',
  'SGB',
  'ELSS',
  'RD',
  'OTHER',
]);

const itemSchema = z.object({
  type: typeSchema.default('MUTUAL_FUND'),
  name: z.string().min(1),
  amount: z.number().nonnegative(),
  currentValue: z.number().nonnegative().optional(),
  units: z.number().nonnegative().optional(),
  buyPrice: z.number().nonnegative().optional(),
  schemeCode: z.string().optional(),
  symbol: z.string().optional(),
  startDate: z.string().optional(),
  maturityDate: z.string().optional(),
  goalId: z.string().optional(),
  isCorpus: z.boolean().default(false),
});

const bulkSchema = z.object({
  holdings: z.array(itemSchema).min(1),
});

export async function POST(request: Request) {
  const auth = await requireWritableUserId();
  if ('error' in auth) return auth.error;

  try {
    const body = await validateJson(request, bulkSchema);

    // Create all holdings
    const created = await Promise.all(
      body.holdings.map((h) =>
        db.investment.create({
          data: {
            userId: auth.userId,
            type: (h.type || 'MUTUAL_FUND') as any,
            name: h.name,
            amount: h.amount,
            currentValue: h.currentValue ?? h.amount,
            units: h.units,
            buyPrice: h.buyPrice,
            schemeCode: h.schemeCode,
            symbol: h.symbol,
            startDate: h.startDate ? new Date(h.startDate) : new Date(),
            maturityDate: h.maturityDate ? new Date(h.maturityDate) : undefined,
            goalId: h.goalId,
            isCorpus: h.isCorpus,
          },
        })
      )
    );

    return ok(
      {
        count: created.length,
        investments: created,
      },
      `Successfully imported ${created.length} holding(s) into your portfolio!`,
      201
    );
  } catch (error) {
    return fail(error, 400);
  }
}
