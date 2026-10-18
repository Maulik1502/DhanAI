import { db } from '@/lib/db';
import { UserPlan, CreditTxnType, BonusTargetType, AlertType } from '@prisma/client';
import { getPlanCreditConfig, getUseCaseCost } from './config';
import { CreditBalanceInfo, CreditGateResult } from './types';
import { runBatchMonthlyTopUpAndAlerts } from './batch-worker';

/**
 * Calculates the effective max balance for a user, taking any UserCreditOverride into account.
 */
export async function getEffectiveMaxBalance(userId: string, plan: UserPlan): Promise<{ maxBalance: number; hasOverride: boolean }> {
  try {
    const override = await db.userCreditOverride.findUnique({
      where: { userId },
      select: { maxBalance: true },
    });

    if (override && override.maxBalance !== null && override.maxBalance > 0) {
      return { maxBalance: override.maxBalance, hasOverride: true };
    }
  } catch {}

  const planCfg = await getPlanCreditConfig(plan);
  return { maxBalance: planCfg.maxBalance, hasOverride: false };
}

/**
 * Returns comprehensive credit balance info for a user.
 */
export async function getUserCreditInfo(userId: string, userPlan?: UserPlan): Promise<CreditBalanceInfo> {
  // If plan not supplied, query it
  let plan = userPlan;
  if (!plan) {
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { plan: true },
    });
    plan = user?.plan || UserPlan.FREE;
  }

  const { maxBalance, hasOverride } = await getEffectiveMaxBalance(userId, plan);

  let credit = await db.userCredit.findUnique({
    where: { userId },
  });

  if (!credit) {
    // Lazy grant signup bonus if user existed prior to credit system rollout
    await grantSignupBonus(userId, plan);
    credit = await db.userCredit.findUnique({ where: { userId } });
  } else {
    // Just-in-Time Monthly Top-up check for active users (2ms check)
    const now = new Date();
    const lastTopUp = credit.lastMonthlyTopUp ? new Date(credit.lastMonthlyTopUp) : null;
    const isNewMonth = !lastTopUp || (now.getFullYear() > lastTopUp.getFullYear() || now.getMonth() > lastTopUp.getMonth());
    if (isNewMonth) {
      await applyMonthlyTopUp(userId, plan);
      credit = await db.userCredit.findUnique({ where: { userId } });
    }
  }

  return {
    balance: credit?.balance ?? 0,
    maxBalance,
    plan,
    lifetimeEarned: credit?.lifetimeEarned ?? 0,
    lifetimeUsed: credit?.lifetimeUsed ?? 0,
    lastMonthlyTopUp: credit?.lastMonthlyTopUp ?? null,
    hasOverride,
  };
}

/**
 * Grants initial signup bonus credits to a user (Idempotent).
 */
export async function grantSignupBonus(
  userId: string,
  userPlan?: UserPlan
): Promise<{ success: boolean; balance: number }> {
  try {
    // Check if record already exists
    const existing = await db.userCredit.findUnique({
      where: { userId },
      select: { balance: true },
    });

    if (existing) {
      return { success: true, balance: existing.balance };
    }

    let plan = userPlan;
    if (!plan) {
      const u = await db.user.findUnique({ where: { id: userId }, select: { plan: true } });
      plan = u?.plan || UserPlan.FREE;
    }

    const planCfg = await getPlanCreditConfig(plan);
    const initialAmount = Math.min(planCfg.signupBonus, planCfg.maxBalance);

    const record = await db.$transaction(async (tx) => {
      const created = await tx.userCredit.create({
        data: {
          userId,
          balance: initialAmount,
          lifetimeEarned: initialAmount,
          lifetimeUsed: 0,
        },
      });

      await tx.creditTransaction.create({
        data: {
          userId,
          type: CreditTxnType.SIGNUP_BONUS,
          amount: initialAmount,
          balanceAfter: initialAmount,
          description: `Welcome bonus for ${plan} tier investor`,
        },
      });

      return created;
    });

    return { success: true, balance: record.balance };
  } catch (err: any) {
    console.error(`[CreditEngine] Error granting signup bonus for ${userId}:`, err);
    return { success: false, balance: 0 };
  }
}

/**
 * Applies recurring monthly top-up to a user's balance, stacking up to their max allowed cap.
 * Idempotent: Can only be applied once per calendar month.
 */
export async function applyMonthlyTopUp(
  userId: string,
  userPlan?: UserPlan
): Promise<{ applied: boolean; added: number; newBalance: number; reason?: string }> {
  try {
    let plan = userPlan;
    if (!plan) {
      const u = await db.user.findUnique({ where: { id: userId }, select: { plan: true } });
      plan = u?.plan || UserPlan.FREE;
    }

    const { maxBalance } = await getEffectiveMaxBalance(userId, plan);
    const planCfg = await getPlanCreditConfig(plan);

    const credit = await db.userCredit.findUnique({ where: { userId } });
    if (!credit) {
      // First initialize with signup bonus
      await grantSignupBonus(userId, plan);
      return { applied: true, added: 0, newBalance: planCfg.signupBonus };
    }

    const now = new Date();
    if (credit.lastMonthlyTopUp) {
      const last = new Date(credit.lastMonthlyTopUp);
      if (last.getFullYear() === now.getFullYear() && last.getMonth() === now.getMonth()) {
        return { applied: false, added: 0, newBalance: credit.balance, reason: 'Already topped up this month' };
      }
    }

    // Stacking: balance + monthlyTopup capped at maxBalance
    const targetBalance = Math.min(maxBalance, credit.balance + planCfg.monthlyTopup);
    const actualAdded = Math.max(0, targetBalance - credit.balance);

    if (actualAdded === 0) {
      // Already at or above max cap
      await db.userCredit.update({
        where: { userId },
        data: { lastMonthlyTopUp: now },
      });
      return { applied: false, added: 0, newBalance: credit.balance, reason: 'Balance already at maximum cap' };
    }

    const updated = await db.$transaction(async (tx) => {
      const uc = await tx.userCredit.update({
        where: { userId },
        data: {
          balance: targetBalance,
          lifetimeEarned: { increment: actualAdded },
          lastMonthlyTopUp: now,
        },
      });

      await tx.creditTransaction.create({
        data: {
          userId,
          type: CreditTxnType.MONTHLY_TOPUP,
          amount: actualAdded,
          balanceAfter: targetBalance,
          description: `Monthly allowance top-up for ${now.toLocaleString('default', { month: 'long', year: 'numeric' })}`,
        },
      });

      return uc;
    });

    // Create in-app monthly top-up notification
    db.alert.create({
      data: {
        userId,
        type: AlertType.CREDIT_MONTHLY_TOPUP,
        title: '🪙 Monthly AI Credits Refreshed!',
        message: `Your monthly allowance of ${actualAdded} AI credits has been added to your wallet (Current balance: ${updated.balance}). Use them for portfolio insights, tax planning, or insurance audits!`,
        read: false,
      },
    }).catch(() => {});

    return { applied: true, added: actualAdded, newBalance: updated.balance };
  } catch (err: any) {
    console.error(`[CreditEngine] Error applying monthly top-up for ${userId}:`, err);
    return { applied: false, added: 0, newBalance: 0, reason: err.message };
  }
}

/**
 * Deducts credit cost atomically for an AI use case.
 * Hard-blocks if balance is insufficient.
 */
export async function deductCredits(
  userId: string,
  useCaseKey: string,
  userPlan?: UserPlan
): Promise<CreditGateResult> {
  let plan = userPlan;
  if (!plan) {
    const u = await db.user.findUnique({ where: { id: userId }, select: { plan: true } });
    plan = u?.plan || UserPlan.FREE;
  }

  const { cost, isActive } = await getUseCaseCost(useCaseKey);

  // If the feature is free (cost = 0) or deactivated from admin panel, bypass credit gate
  if (!isActive || cost <= 0) {
    const info = await getUserCreditInfo(userId, plan);
    return { allowed: true, balance: info.balance, cost: 0, plan };
  }

  // Calculate next top-up date (1st of next month)
  const now = new Date();
  const nextTopUp = new Date(now.getFullYear(), now.getMonth() + 1, 1).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  try {
    const result = await db.$transaction(async (tx) => {
      let uc = await tx.userCredit.findUnique({ where: { userId } });
      if (!uc) {
        // Auto-seed signup bonus if new user
        const planCfg = await getPlanCreditConfig(plan!);
        const initial = Math.min(planCfg.signupBonus, planCfg.maxBalance);
        uc = await tx.userCredit.create({
          data: {
            userId,
            balance: initial,
            lifetimeEarned: initial,
            lifetimeUsed: 0,
          },
        });
        await tx.creditTransaction.create({
          data: {
            userId,
            type: CreditTxnType.SIGNUP_BONUS,
            amount: initial,
            balanceAfter: initial,
            description: `Welcome bonus for ${plan} tier investor`,
          },
        });
      }

      if (uc.balance < cost) {
        return {
          allowed: false as const,
          balance: uc.balance,
          cost,
          plan: plan!,
          reason: `Insufficient credits. This action requires ${cost} credit(s), but your current balance is ${uc.balance}. Credits refresh on ${nextTopUp}.`,
          nextTopUpDate: nextTopUp,
        };
      }

      const newBalance = uc.balance - cost;
      const updated = await tx.userCredit.update({
        where: { userId },
        data: {
          balance: newBalance,
          lifetimeUsed: { increment: cost },
        },
      });

      await tx.creditTransaction.create({
        data: {
          userId,
          type: CreditTxnType.AI_USAGE,
          amount: -cost,
          balanceAfter: newBalance,
          useCaseKey,
          description: `AI feature invocation: ${useCaseKey}`,
        },
      });

      return {
        allowed: true as const,
        balance: updated.balance,
        cost,
        plan: plan!,
      };
    });

    return result;
  } catch (err: any) {
    console.error(`[CreditEngine] Error deducting credits for ${userId}:`, err);
    return {
      allowed: false,
      balance: 0,
      cost,
      plan,
      reason: 'Credit deduction transaction failed. Please retry.',
      nextTopUpDate: nextTopUp,
    };
  }
}

/**
 * Manually adjusts a user's credit balance (Admin action).
 */
export async function adjustBalance(
  userId: string,
  amount: number,
  reason: string,
  adminId: string,
  adminEmail: string
): Promise<{ success: boolean; newBalance: number; error?: string }> {
  try {
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { plan: true },
    });
    const plan = user?.plan || UserPlan.FREE;
    const { maxBalance } = await getEffectiveMaxBalance(userId, plan);

    let uc = await db.userCredit.findUnique({ where: { userId } });
    if (!uc) {
      await grantSignupBonus(userId, plan);
      uc = await db.userCredit.findUnique({ where: { userId } });
    }

    const currentBalance = uc?.balance ?? 0;
    // Calculate new clamped balance
    let newBalance = currentBalance + amount;
    if (newBalance < 0) newBalance = 0;
    if (amount > 0 && newBalance > maxBalance) {
      newBalance = maxBalance;
    }

    const actualDiff = newBalance - currentBalance;

    await db.$transaction(async (tx) => {
      await tx.userCredit.update({
        where: { userId },
        data: {
          balance: newBalance,
          ...(actualDiff > 0
            ? { lifetimeEarned: { increment: actualDiff } }
            : { lifetimeUsed: { increment: Math.abs(actualDiff) } }),
        },
      });

      await tx.creditTransaction.create({
        data: {
          userId,
          type: CreditTxnType.ADMIN_ADJUSTMENT,
          amount: actualDiff,
          balanceAfter: newBalance,
          grantedBy: adminId,
          description: `Admin manual adjustment by ${adminEmail}: ${reason}`,
        },
      });
    });

    return { success: true, newBalance };
  } catch (err: any) {
    console.error('[CreditEngine] Adjust balance error:', err);
    return { success: false, newBalance: 0, error: err.message };
  }
}

/**
 * Applies a CreditBonusGrant to an individual user or all members of a group.
 */
export async function applyBonusGrant(grantId: string): Promise<{ success: boolean; recipientCount: number; error?: string }> {
  try {
    const grant = await db.creditBonusGrant.findUnique({
      where: { id: grantId },
    });

    if (!grant) {
      return { success: false, recipientCount: 0, error: 'Grant record not found' };
    }

    if (grant.appliedAt) {
      return { success: false, recipientCount: 0, error: 'Grant has already been applied' };
    }

    let targetUserIds: string[] = [];

    if (grant.targetType === BonusTargetType.USER && grant.targetUserId) {
      targetUserIds = [grant.targetUserId];
    } else if (grant.targetType === BonusTargetType.GROUP && grant.targetGroupId) {
      const members = await db.creditGroupMember.findMany({
        where: { groupId: grant.targetGroupId },
        select: { userId: true },
      });
      targetUserIds = members.map((m) => m.userId);
    }

    if (targetUserIds.length === 0) {
      return { success: false, recipientCount: 0, error: 'No recipients found for this bonus grant' };
    }

    let appliedCount = 0;
    for (const userId of targetUserIds) {
      try {
        const u = await db.user.findUnique({ where: { id: userId }, select: { plan: true } });
        const plan = u?.plan || UserPlan.FREE;
        const { maxBalance } = await getEffectiveMaxBalance(userId, plan);

        let uc = await db.userCredit.findUnique({ where: { userId } });
        if (!uc) {
          await grantSignupBonus(userId, plan);
          uc = await db.userCredit.findUnique({ where: { userId } });
        }

        const current = uc?.balance ?? 0;
        const newBalance = Math.min(maxBalance, current + grant.amount);
        const actualAdded = newBalance - current;

        if (actualAdded > 0) {
          await db.$transaction(async (tx) => {
            await tx.userCredit.update({
              where: { userId },
              data: {
                balance: newBalance,
                lifetimeEarned: { increment: actualAdded },
              },
            });

            await tx.creditTransaction.create({
              data: {
                userId,
                type: CreditTxnType.BONUS_GRANT,
                amount: actualAdded,
                balanceAfter: newBalance,
                grantedBy: grant.grantedBy,
                groupId: grant.targetGroupId,
                refId: grant.id,
                description: `Bonus grant (${grant.reason}) by ${grant.grantedByEmail}`,
              },
            });
          });
        }
        appliedCount++;
      } catch (userErr) {
        console.error(`[CreditEngine] Error applying bonus grant to user ${userId}:`, userErr);
      }
    }

    await db.creditBonusGrant.update({
      where: { id: grantId },
      data: { appliedAt: new Date() },
    });

    return { success: true, recipientCount: appliedCount };
  } catch (err: any) {
    console.error('[CreditEngine] Error applying bonus grant:', err);
    return { success: false, recipientCount: 0, error: err.message };
  }
}

/**
 * Iterates through all registered users and applies monthly credit top-up.
 * Called on the 1st day of each month by the cron job.
 */
export async function runMonthlyTopUpForAll(): Promise<{ totalUsers: number; toppedUpCount: number }> {
  try {
    const res = await runBatchMonthlyTopUpAndAlerts({ batchSize: 500 });
    return {
      totalUsers: res.totalUsers,
      toppedUpCount: res.toppedUpCount,
    };
  } catch (err: any) {
    console.error('[CreditEngine] Monthly top-up batch error:', err);
    return { totalUsers: 0, toppedUpCount: 0 };
  }
}
