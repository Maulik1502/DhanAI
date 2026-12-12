export interface DemoIncome {
  id: string;
  name: string;
  type: 'SALARY' | 'FREELANCE' | 'BUSINESS' | 'RENTAL' | 'CAPITAL_GAINS' | 'DIVIDEND' | 'OTHER';
  amount: number;
  frequency: 'MONTHLY' | 'ANNUAL';
  tdsDeducted: number;
  tdsSection: string;
  creditDay: number;
  creditMode: string;
  isActive: boolean;
  bankAccount: string;
  note: string;
}

export interface DemoExpense {
  id: string;
  name: string;
  category:
    | 'RENT'
    | 'FOOD'
    | 'TRANSPORT'
    | 'EMI_HOME'
    | 'EMI_CAR'
    | 'EMI_PERSONAL'
    | 'INSURANCE'
    | 'SUBSCRIPTION'
    | 'EDUCATION'
    | 'MEDICAL'
    | 'UTILITIES'
    | 'OTHER';
  amount: number;
  frequency: 'MONTHLY' | 'ANNUAL';
  isEMI: boolean;
  emiMonthsLeft?: number;
  emiStartDate?: string;
  loanType?: string;
  bankName?: string;
  isActive: boolean;
  note?: string;
}

export const demoIncomes: DemoIncome[] = [
  {
    id: 'inc-1',
    name: 'Executive Tech Salary (Cloudflare UK/Global)',
    type: 'SALARY',
    amount: 125000,
    frequency: 'MONTHLY',
    tdsDeducted: 16500,
    tdsSection: '192',
    creditDay: 28,
    creditMode: 'Direct Bank Wire',
    isActive: true,
    bankAccount: 'Barclays Premier (..4192)',
    note: 'Base executive compensation net of pension and tax withholdings',
  },
  {
    id: 'inc-2',
    name: 'Enterprise Architecture Consulting',
    type: 'FREELANCE',
    amount: 15000,
    frequency: 'MONTHLY',
    tdsDeducted: 1500,
    tdsSection: '194J',
    creditDay: 12,
    creditMode: 'International Wire / SWIFT',
    isActive: true,
    bankAccount: 'HSBC Global (..9021)',
    note: 'Fintech advisory board quarterly retainer',
  },
  {
    id: 'inc-3',
    name: 'Kensington Residential Apartment Rental',
    type: 'RENTAL',
    amount: 12000,
    frequency: 'MONTHLY',
    tdsDeducted: 0,
    tdsSection: 'None',
    creditDay: 1,
    creditMode: 'Standing Order',
    isActive: true,
    bankAccount: 'Standard Chartered (..8310)',
    note: 'Net rental yield from leaseholder tenant',
  },
];

export const demoExpenses: DemoExpense[] = [
  {
    id: 'exp-1',
    name: 'Luxury Townhouse Mortgage / Lease',
    category: 'RENT',
    amount: 28000,
    frequency: 'MONTHLY',
    isEMI: false,
    isActive: true,
    note: 'Central London prime district lease and estate charges',
  },
  {
    id: 'exp-2',
    name: 'Residential Property Mortgage EMI',
    category: 'EMI_HOME',
    amount: 22000,
    frequency: 'MONTHLY',
    isEMI: true,
    emiMonthsLeft: 194,
    emiStartDate: '2023-01-10',
    loanType: 'Fixed Rate Mortgage',
    bankName: 'Barclays Bank',
    isActive: true,
    note: 'Principal plus interest repayment for suburban estate',
  },
  {
    id: 'exp-3',
    name: 'Executive Vehicle Lease (Jaguar I-Pace)',
    category: 'EMI_CAR',
    amount: 8500,
    frequency: 'MONTHLY',
    isEMI: true,
    emiMonthsLeft: 22,
    emiStartDate: '2022-09-15',
    loanType: 'PCP Auto Finance',
    bankName: 'Lloyds Bank Finance',
    isActive: true,
    note: 'Electric vehicle contract hire finishing in 2026',
  },
  {
    id: 'exp-4',
    name: 'Artisan Groceries & Dining (Marks & Spencer)',
    category: 'FOOD',
    amount: 12000,
    frequency: 'MONTHLY',
    isEMI: false,
    isActive: true,
    note: 'Weekly fresh organic markets and family weekend bistros',
  },
  {
    id: 'exp-5',
    name: 'Green Energy Utilities & Gigabit Broadband',
    category: 'UTILITIES',
    amount: 3000,
    frequency: 'MONTHLY',
    isEMI: false,
    isActive: true,
    note: 'Octopus Energy eco-tariff & Vodafone fiber optic',
  },
  {
    id: 'exp-6',
    name: 'Prudential Global Family Protection Allocation',
    category: 'INSURANCE',
    amount: 4000,
    frequency: 'MONTHLY',
    isEMI: false,
    isActive: true,
    note: 'Monthly reserve for comprehensive private healthcare & life',
  },
  {
    id: 'exp-7',
    name: 'Premium Cloud Suites & Media Streaming',
    category: 'SUBSCRIPTION',
    amount: 3000,
    frequency: 'MONTHLY',
    isEMI: false,
    isActive: true,
    note: 'Financial Times, Bloomberg Terminal, Netflix 4K, Spotify',
  },
  {
    id: 'exp-8',
    name: 'Grammar Preparatory School & Music Academy',
    category: 'EDUCATION',
    amount: 5000,
    frequency: 'MONTHLY',
    isEMI: false,
    isActive: true,
    note: 'Violin tutoring and Cambridge enrichment syllabus',
  },
  {
    id: 'exp-9',
    name: 'Private Healthcare & Wellness Membership',
    category: 'MEDICAL',
    amount: 3000,
    frequency: 'MONTHLY',
    isEMI: false,
    isActive: true,
    note: 'Bupa health screening & premium athletic club',
  },
];
