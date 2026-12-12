export interface DemoCorpus {
  id: string;
  targetAmount: number;
  currentValue: number;
  monthlyInvestment: number;
  expectedReturn: number;
  timelineYears: number;
  targetYear: number;
  projections: {
    year: number;
    value: number;
    invested: number;
    gains: number;
  }[];
  allocation: {
    equity: number;
    debt: number;
    gold: number;
    cash: number;
  };
  aiAnalysis: string;
}

export const demoCorpus: DemoCorpus = {
  id: 'corpus-alexander',
  targetAmount: 50000000, // ₹5 Crore
  currentValue: 3525000,  // ₹35.25 Lakhs (Consolidated Total Net Wealth)
  monthlyInvestment: 22000,
  expectedReturn: 12.0,
  timelineYears: 24,
  targetYear: 2050,
  projections: [
    { year: 2029, value: 7850000, invested: 4780000, gains: 3070000 },
    { year: 2034, value: 14820000, invested: 6100000, gains: 8720000 },
    { year: 2039, value: 25480000, invested: 7420000, gains: 18060000 },
    { year: 2044, value: 42100000, invested: 8740000, gains: 33360000 },
    { year: 2050, value: 68500000, invested: 10324000, gains: 58176000 },
  ],
  allocation: {
    equity: 68,
    debt: 22,
    gold: 7,
    cash: 3,
  },
  aiAnalysis:
    'Retirement Corpus Projection: On Track. Based on your current ₹34.6L capital and ₹22,000 monthly SIP compounding at 12% p.a., your projected corpus by 2050 exceeds ₹6.8 Cr (well above your ₹5.0 Cr target). We suggest a 5% step-down towards sovereign bonds once you reach age 50.',
};
