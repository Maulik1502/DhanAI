import { db } from '@/lib/db';
import { AlertType, CreditTxnType, UserPlan } from '@prisma/client';
import { getPlanCreditConfig } from './config';

export interface BatchTopUpResult {
  success: boolean;
  totalUsers: number;
  toppedUpCount: number;
  alreadyCurrentCount: number;
  alertsCreated: number;
  batchCount: number;
  durationMs: number;
  isDryRun: boolean;
  error?: string;
}

export interface BatchTopUpOptions {
  batchSize?: number;
  dryRun?: boolean;
  delayBetweenBatchesMs?: number;
}

/**
 * High-performance chunked batch worker that eliminates the 5.5-hour sequential top-up bottleneck.
 * Features:
 * 1. Constant memory footprint: Uses cursor-based pagination (take: batchSize).
 * 2. High throughput: Uses set-based transactions and db.alert.createMany().
 * 3. Idempotent: Skips users whose lastMonthlyTopUp is already within the current month.
 * 4. Paced execution: 10ms pause between chunks to protect PostgreSQL connection pool.
 */
export async function runBatchMonthlyTopUpAndAlerts(
  options: BatchTopUpOptions = {}
): Promise<BatchTopUpResult> {
  const { batchSize = 500, dryRun = false, delayBetweenBatchesMs = 10 } = options;
  const startTime = Date.now();

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthName = now.toLocaleString('default', { month: 'long', year: 'numeric' });

  // Preload plan configs to avoid repetitive queries inside the loop
  const [freeCfg, proCfg, eliteCfg] = await Promise.all([
    getPlanCreditConfig(UserPlan.FREE),
    getPlanCreditConfig(UserPlan.PRO),
    getPlanCreditConfig(UserPlan.ELITE),
  ]);

  const planConfigs: Record<UserPlan, { monthlyTopup: number; maxBalance: number; signupBonus: number }> = {
    [UserPlan.FREE]: freeCfg,
    [UserPlan.PRO]: proCfg,
    [UserPlan.ELITE]: eliteCfg,
  };

  let totalUsers = 0;
  let toppedUpCount = 0;
  let alreadyCurrentCount = 0;
  let alertsCreated = 0;
  let batchCount = 0;
  let cursor: string | undefined = undefined;

  try {
    while (true) {
      // 1. Fetch chunk using cursor pagination
      const users: Array<{
        id: string;
        plan: UserPlan;
        creditBalance: {
          id: string;
          balance: number;
          lastMonthlyTopUp: Date | null;
        } | null;
        creditOverride: {
          maxBalance: number | null;
        } | null;
      }> = await db.user.findMany({
        take: batchSize,
        ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
        orderBy: { id: 'asc' },
        select: {
          id: true,
          plan: true,
          creditBalance: {
            select: { id: true, balance: true, lastMonthlyTopUp: true },
          },
          creditOverride: {
            select: { maxBalance: true },
          },
        },
      });

      if (users.length === 0) {
        break; // All users processed
      }

      batchCount++;
      totalUsers += users.length;
      cursor = users[users.length - 1].id;

      // 2. Identify eligible users in this chunk
      const eligibleUsers: Array<{
        userId: string;
        creditId?: string;
        currentBalance: number;
        newBalance: number;
        actualAdded: number;
      }> = [];

      for (const user of users) {
        const credit = user.creditBalance;
        const lastTopUp = credit?.lastMonthlyTopUp ? new Date(credit.lastMonthlyTopUp) : null;

        // Check if already topped up in the current calendar month
        if (lastTopUp && lastTopUp >= startOfMonth) {
          alreadyCurrentCount++;
          continue;
        }

        const cfg = planConfigs[user.plan] || freeCfg;
        const maxBalance =
          user.creditOverride?.maxBalance !== null &&
          user.creditOverride?.maxBalance !== undefined &&
          user.creditOverride.maxBalance > 0
            ? user.creditOverride.maxBalance
            : cfg.maxBalance;

        const currentBalance = credit?.balance ?? 0;
        const targetBalance = Math.min(maxBalance, currentBalance + cfg.monthlyTopup);
        const actualAdded = Math.max(0, targetBalance - currentBalance);

        if (actualAdded > 0 || !credit) {
          eligibleUsers.push({
            userId: user.id,
            creditId: credit?.id,
            currentBalance,
            newBalance: actualAdded > 0 ? targetBalance : cfg.signupBonus,
            actualAdded: actualAdded > 0 ? actualAdded : cfg.signupBonus,
          });
        } else {
          // Balance was already at cap, but mark as updated for this month
          eligibleUsers.push({
            userId: user.id,
            creditId: credit?.id,
            currentBalance,
            newBalance: currentBalance,
            actualAdded: 0,
          });
        }
      }

      // 3. Execute updates if not a dry-run
      if (!dryRun && eligibleUsers.length > 0) {
        // Update user credits
        await db.$transaction(async (tx) => {
          for (const item of eligibleUsers) {
            if (item.creditId) {
              await tx.userCredit.update({
                where: { userId: item.userId },
                data: {
                  balance: item.newBalance,
                  lifetimeEarned: { increment: item.actualAdded },
                  lastMonthlyTopUp: now,
                },
              });

              if (item.actualAdded > 0) {
                await tx.creditTransaction.create({
                  data: {
                    userId: item.userId,
                    type: CreditTxnType.MONTHLY_TOPUP,
                    amount: item.actualAdded,
                    balanceAfter: item.newBalance,
                    description: `Monthly allowance top-up for ${monthName}`,
                  },
                });
              }
            } else {
              // Lazy initialize missing record
              await tx.userCredit.create({
                data: {
                  userId: item.userId,
                  balance: item.newBalance,
                  lifetimeEarned: item.newBalance,
                  lifetimeUsed: 0,
                  lastMonthlyTopUp: now,
                },
              });

              await tx.creditTransaction.create({
                data: {
                  userId: item.userId,
                  type: CreditTxnType.SIGNUP_BONUS,
                  amount: item.newBalance,
                  balanceAfter: item.newBalance,
                  description: `Welcome bonus & monthly allowance for ${monthName}`,
                },
              });
            }
          }
        });

        // 4. Bulk insert in-app notifications
        const alertsData = eligibleUsers
          .filter((item) => item.actualAdded > 0)
          .map((item) => ({
            userId: item.userId,
            type: AlertType.CREDIT_MONTHLY_TOPUP,
            title: '🪙 Monthly AI Credits Refreshed!',
            message: `Your monthly allowance of ${item.actualAdded} AI credits has been added to your wallet (Current balance: ${item.newBalance}). Use them for portfolio insights, tax planning, or insurance audits!`,
            read: false,
          }));

        if (alertsData.length > 0) {
          const alertResult = await db.alert.createMany({
            data: alertsData,
            skipDuplicates: true,
          });
          alertsCreated += alertResult.count;
        }
      }

      toppedUpCount += eligibleUsers.filter((u) => u.actualAdded > 0).length;

      // 5. Pacing yield to prevent connection pool exhaustion
      if (delayBetweenBatchesMs > 0 && users.length === batchSize) {
        await new Promise((resolve) => setTimeout(resolve, delayBetweenBatchesMs));
      }
    }

    return {
      success: true,
      totalUsers,
      toppedUpCount,
      alreadyCurrentCount,
      alertsCreated: dryRun ? toppedUpCount : alertsCreated,
      batchCount,
      durationMs: Date.now() - startTime,
      isDryRun: dryRun,
    };
  } catch (err: any) {
    console.error('[BatchTopUpWorker] Error running monthly batch top-up:', err);
    return {
      success: false,
      totalUsers,
      toppedUpCount,
      alreadyCurrentCount,
      alertsCreated,
      batchCount,
      durationMs: Date.now() - startTime,
      isDryRun: dryRun,
      error: err.message,
    };
  }
}
