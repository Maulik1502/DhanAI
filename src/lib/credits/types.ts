import { UserPlan, CreditTxnType, BonusTargetType } from '@prisma/client';

export type CreditGateResult =
  | { allowed: true; balance: number; cost: number; plan: UserPlan }
  | { allowed: false; balance: number; cost: number; plan: UserPlan; reason: string; nextTopUpDate?: string };

export type CreditBalanceInfo = {
  balance: number;
  maxBalance: number;
  plan: UserPlan;
  lifetimeEarned: number;
  lifetimeUsed: number;
  lastMonthlyTopUp: Date | null;
  hasOverride: boolean;
};

export type PlanCreditConfig = {
  plan: UserPlan;
  signupBonus: number;
  monthlyTopup: number;
  maxBalance: number;
  isActive: boolean;
};

export type UseCaseConfig = {
  key: string;
  label: string;
  creditCost: number;
  description?: string | null;
  isActive: boolean;
};

export { UserPlan, CreditTxnType, BonusTargetType };
