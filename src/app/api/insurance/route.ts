import { z } from 'zod';
import type { Prisma, InsuranceType } from '@prisma/client';
import { db } from '@/lib/db';
import { fail, ok, requireUserId, requireWritableUserId, validateJson } from '@/lib/api/responses';

const postSchema = z.object({
  id: z.string().optional(),
  type: z.enum(['TERM', 'HEALTH', 'MOTOR', 'HOME', 'LOAN_PROTECTION', 'CRITICAL_ILLNESS']).optional(),
  provider: z.string().optional(),
  policyNo: z.string().optional(),
  premium: z.number().nonnegative().optional(),
  coverAmount: z.number().nonnegative().optional(),
  status: z.enum(['SUGGESTED', 'ACTIVE', 'LAPSED']).optional(),
  reason: z.string().optional(),
});

const patchSchema = postSchema.extend({
  nextDueDate: z.string().optional(),
});

export async function GET() {
  const auth = await requireUserId();
  if ('error' in auth) return auth.error;
  return ok(
    await db.insurance.findMany({
      where: { userId: auth.userId },
      orderBy: [{ priority: 'asc' }, { createdAt: 'desc' }],
    })
  );
}

export async function POST(request: Request) {
  const auth = await requireWritableUserId();
  if ('error' in auth) return auth.error;
  try {
    const body = await validateJson(request, postSchema);

    // If ID is provided, activate existing suggestion
    if (body.id) {
      const insurance = await db.insurance.findFirst({
        where: { id: body.id, userId: auth.userId },
      });
      if (!insurance) return fail('Insurance suggestion not found', 404);

      const updated = await db.insurance.update({
        where: { id: body.id },
        data: {
          status: body.status || 'ACTIVE',
          provider: body.provider,
          policyNo: body.policyNo,
          premium: body.premium ?? insurance.premium,
        },
      });

      if (body.status === 'ACTIVE' || !body.status) {
        await db.expense.create({
          data: {
            userId: auth.userId,
            category: 'INSURANCE',
            name: `${insurance.type.replaceAll('_', ' ')} premium (${body.provider || 'Policy'})`,
            amount: body.premium ?? insurance.premium,
            frequency: 'YEARLY',
            isActive: true,
          },
        }).catch(() => {});
      }

      return ok(updated, 'Insurance updated');
    }

    // Otherwise create new insurance policy directly
    const newPolicy = await db.insurance.create({
      data: {
        userId: auth.userId,
        type: (body.type || 'TERM') as InsuranceType,
        provider: body.provider || 'Direct Policy',
        policyNo: body.policyNo,
        coverAmount: body.coverAmount || 10000000,
        premium: body.premium || 12000,
        priority: 'CRITICAL',
        status: (body.status || 'ACTIVE') as any,
        reason: body.reason || 'Active user insurance policy',
      },
    });

    if (newPolicy.status === 'ACTIVE') {
      await db.expense.create({
        data: {
          userId: auth.userId,
          category: 'INSURANCE',
          name: `${newPolicy.type.replaceAll('_', ' ')} premium (${newPolicy.provider})`,
          amount: newPolicy.premium,
          frequency: 'YEARLY',
          isActive: true,
        },
      }).catch(() => {});
    }

    return ok(newPolicy, 'Insurance added');
  } catch (error) {
    return fail(error, 400);
  }
}

export async function PATCH(request: Request) {
  return POST(request);
}

export async function DELETE(request: Request) {
  const auth = await requireWritableUserId();
  if ('error' in auth) return auth.error;
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return fail('Insurance id required', 400);

    await db.insurance.deleteMany({
      where: { id, userId: auth.userId },
    });
    return ok({ id }, 'Insurance deleted');
  } catch (error) {
    return fail(error, 400);
  }
}
