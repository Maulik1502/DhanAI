export interface DemoEmergencyFund {
  id: string;
  targetAmount: number;
  currentAmount: number;
  instrument: string;
  schemeCode?: string;
  schemeName: string;
  status: 'OPTIMAL' | 'BUILDING' | 'CRITICAL';
  monthsCovered: number;
  targetMonths: number;
  monthlyAlloc: number;
  shortfall: number;
  milestones: {
    title: string;
    target: number;
    achieved: boolean;
    date?: string;
  }[];
  recommendation: string;
}

export const demoEmergencyFund: DemoEmergencyFund = {
  id: 'emg-alexander',
  targetAmount: 531000, // 6 months of ₹88,500 monthly commitments
  currentAmount: 260000,
  instrument: 'Barclays Liquid Sterling Fund & Sovereign Treasury',
  schemeCode: 'BC-LIQ-GBP',
  schemeName: 'Barclays Premier Overnight Liquidity Reserve',
  status: 'BUILDING',
  monthsCovered: 2.94,
  targetMonths: 6,
  monthlyAlloc: 15000,
  shortfall: 271000,
  milestones: [
    { title: '1 Month Living Buffer (₹88,500)', target: 88500, achieved: true, date: '2023-03-15' },
    { title: '3 Months Critical Buffer (₹2,65,500)', target: 265500, achieved: true, date: '2024-01-20' },
    { title: '4.5 Months Transition Buffer (₹3,98,250)', target: 398250, achieved: false },
    { title: '6 Months Sovereign Buffer (₹5,31,000)', target: 531000, achieved: false },
  ],
  recommendation:
    'You currently have 2.94 months of emergency expenses covered (₹2.60L of ₹5.31L). With active mortgage and auto lease obligations, DhanAI prioritizes allocating ₹15,000/month to reach the full 6-month safety buffer.',
};
