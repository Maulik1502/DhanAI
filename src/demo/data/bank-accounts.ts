export interface DemoBankAccount {
  id: string;
  bankName: string;
  accountType: 'SALARY' | 'SAVINGS' | 'CURRENT';
  accountAlias: string;
  lastFourDigits: string;
  openingBalance: number;
  currentBalance: number;
  balance: number;
  monthlyCredits: number;
  monthlyDebits: number;
  interestRate: number;
  isActive: boolean;
  note: string;
}

export const demoBankAccounts: DemoBankAccount[] = [
  {
    id: 'bank-1',
    bankName: 'Barclays Premier',
    accountType: 'SALARY',
    accountAlias: 'Premier Executive Current Account',
    lastFourDigits: '4192',
    openingBalance: 245000,
    currentBalance: 285400,
    balance: 285400,
    monthlyCredits: 152000,
    monthlyDebits: 80500,
    interestRate: 3.25,
    isActive: true,
    note: 'Executive payroll credit, primary mortgage direct debits & credit line',
  },
  {
    id: 'bank-2',
    bankName: 'HSBC Global Wealth',
    accountType: 'SAVINGS',
    accountAlias: 'HSBC Premier Investment Sweep',
    lastFourDigits: '9021',
    openingBalance: 110000,
    currentBalance: 124600,
    balance: 124600,
    monthlyCredits: 22000,
    monthlyDebits: 15000,
    interestRate: 4.1,
    isActive: true,
    note: 'Automated direct debits for Vanguard index funds & equity trading',
  },
  {
    id: 'bank-3',
    bankName: 'Standard Chartered Private Bank',
    accountType: 'SAVINGS',
    accountAlias: 'Offshore Reserve & Liquid Treasury',
    lastFourDigits: '8310',
    openingBalance: 30000,
    currentBalance: 35000,
    balance: 35000,
    monthlyCredits: 15000,
    monthlyDebits: 0,
    interestRate: 3.8,
    isActive: true,
    note: 'Emergency liquidity pool and global travel reserves',
  },
];
