export interface DemoUser {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  plan: 'FREE' | 'PRO' | 'ELITE';
  onboarded: boolean;
  riskLevel: 'CONSERVATIVE' | 'MODERATE' | 'AGGRESSIVE';
  taxRegime: 'OLD' | 'NEW';
  occupation: string;
  age: number;
  dependents: number;
  earningMembers: number;
  cityType: 'METRO' | 'TIER_1' | 'TIER_2' | 'OTHER';
  monthlyIncomeRange: string;
  primaryGoal: string;
  gender: string;
  maritalStatus: string;
  hasActiveLoans: boolean;
  createdAt: string;
}

export const demoUser: DemoUser = {
  id: 'demo-alexander-wright',
  name: 'Alexander Wright',
  email: 'alexander.wright@dhanai.com',
  avatar: null,
  plan: 'PRO',
  onboarded: true,
  riskLevel: 'MODERATE',
  taxRegime: 'NEW',
  occupation: 'Principal Cloud Systems Architect',
  age: 34,
  dependents: 2,
  earningMembers: 1,
  cityType: 'METRO',
  monthlyIncomeRange: '1.5L - 2.5L',
  primaryGoal: 'Retirement Corpus & Child Education Fund',
  gender: 'MALE',
  maritalStatus: 'MARRIED',
  hasActiveLoans: true,
  createdAt: '2024-01-15T10:00:00.000Z',
};
