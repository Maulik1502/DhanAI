import { UserPlan } from '@prisma/client';
import { deductCredits, getUserCreditInfo } from './engine';
import { CreditGateResult } from './types';

/**
 * AI Service Gate Middleware:
 * Verifies credit availability and atomically deducts credits before the AI model is invoked.
 * Returns { allowed: true, balance, cost } or { allowed: false, balance, cost, reason, nextTopUpDate }.
 */
export async function checkAndDeductCredits(
  userId: string,
  userPlan: UserPlan,
  useCaseKey: string
): Promise<CreditGateResult> {
  return await deductCredits(userId, useCaseKey, userPlan);
}

/**
 * Non-mutating balance check for UI preview badges or tooltips.
 */
export async function checkCreditBalance(
  userId: string,
  userPlan: UserPlan
) {
  return await getUserCreditInfo(userId, userPlan);
}
