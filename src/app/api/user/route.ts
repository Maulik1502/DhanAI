import { db } from '@/lib/db';
import { fail, ok, readJson, requireUserId, requireWritableUserId } from '@/lib/api/responses';

import { isDemoUser, getDemoData } from '@/lib/demo-data';

export async function GET() {
  const auth = await requireUserId();
  if ('error' in auth) return auth.error;

  if (isDemoUser(auth.userId)) {
    return ok(getDemoData().user);
  }

  const user = await db.user.findUnique({ where: { id: auth.userId } });
  return ok(user);
}

export async function PATCH(request: Request) {
  const auth = await requireWritableUserId();
  if ('error' in auth) return auth.error;

  try {
    const body = await readJson<Record<string, unknown>>(request);
    
    let dobDate: Date | undefined = undefined;
    let computedAge: number | undefined = undefined;

    if (typeof body.dateOfBirth === 'string' && body.dateOfBirth.trim()) {
      const parsed = new Date(body.dateOfBirth);
      if (!isNaN(parsed.getTime())) {
        dobDate = parsed;
        const diffMs = Date.now() - parsed.getTime();
        const ageDate = new Date(diffMs);
        computedAge = Math.abs(ageDate.getUTCFullYear() - 1970);
      }
    } else if (typeof body.age === 'number') {
      computedAge = body.age;
    }

    const user = await db.user.update({
      where: { id: auth.userId },
      data: {
        name: typeof body.name === 'string' ? body.name : undefined,
        occupation: typeof body.occupation === 'string' ? body.occupation : undefined,
        dateOfBirth: dobDate,
        age: computedAge,
        dependents: typeof body.dependents === 'number' ? body.dependents : undefined,
        dependentDetails: typeof body.dependentDetails === 'string' ? body.dependentDetails : undefined,
        earningMembers: typeof body.earningMembers === 'number' ? body.earningMembers : undefined,
        cityType: typeof body.cityType === 'string' ? body.cityType : undefined,
        hasActiveLoans: typeof body.hasActiveLoans === 'boolean' ? body.hasActiveLoans : undefined,
        primaryGoal: typeof body.primaryGoal === 'string' ? body.primaryGoal : undefined,
        gender: typeof body.gender === 'string' ? body.gender : undefined,
        spouseDependent: typeof body.spouseDependent === 'boolean' ? body.spouseDependent : undefined,
        parentsDependent: typeof body.parentsDependent === 'boolean' ? body.parentsDependent : undefined,
        childrenCount: typeof body.childrenCount === 'number' ? body.childrenCount : undefined,
        siblingCount: typeof body.siblingCount === 'number' ? body.siblingCount : undefined,
        monthlyIncomeRange: typeof body.monthlyIncomeRange === 'string' ? body.monthlyIncomeRange : undefined,
        maritalStatus: typeof body.maritalStatus === 'string' ? body.maritalStatus : undefined,
        riskLevel: typeof body.riskLevel === 'string' ? (body.riskLevel as never) : undefined,
        taxRegime: typeof body.taxRegime === 'string' ? (body.taxRegime as never) : undefined,
        onboarded: typeof body.onboarded === 'boolean' ? body.onboarded : undefined,
      },
    });
    return ok(user, 'Profile updated');
  } catch (error) {
    return fail(error);
  }
}

/**
 * DELETE /api/user — DPDP Act 2023 Right to Erasure / Account Deletion
 * Permanently deletes user account and cascades deletion across all financial records.
 */
export async function DELETE() {
  const auth = await requireWritableUserId();
  if ('error' in auth) return auth.error;

  try {
    // Invalidate Redis cache
    const { invalidateUser } = await import('@/lib/redis');
    await invalidateUser(auth.userId).catch(() => {});

    // Delete user (Prisma onDelete: Cascade purges all linked records)
    await db.user.delete({
      where: { id: auth.userId },
    });

    return ok({ deleted: true }, 'Account and all associated financial records permanently erased');
  } catch (error: any) {
    console.error('[UserDelete] Error erasing user account:', error);
    return fail(error.message || 'Failed to erase user account', 500);
  }
}
