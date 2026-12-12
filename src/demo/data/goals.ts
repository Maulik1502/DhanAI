export interface DemoGoal {
  id: string;
  name: string;
  emoji: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string;
  monthlySIP: number;
  instrument: string;
  expectedReturn: number;
  priority: number;
  status: 'ON_TRACK' | 'BEHIND' | 'ACHIEVED' | 'NEEDS_ATTENTION';
  aiSuggestion: string;
  category: string;
  note: string;
}

export const demoGoals: DemoGoal[] = [
  {
    id: 'goal-1',
    name: 'Cotswolds Country Estate Purchase',
    emoji: '🏡',
    targetAmount: 8000000,
    currentAmount: 3040000,
    deadline: '2031-12-31',
    monthlySIP: 18000,
    instrument: 'Vanguard All-World Index + S&P 500 ETF',
    expectedReturn: 12.0,
    priority: 1,
    status: 'ON_TRACK',
    aiSuggestion:
      'Currently 38% completed. With current returns and 18K monthly investment, you are on track to achieve ₹80L by mid-2031.',
    category: 'Real Estate',
    note: 'Targeting 30% equity down payment on a historic country property in Oxfordshire/Cotswolds',
  },
  {
    id: 'goal-2',
    name: 'Oxford / Cambridge University Education Trust',
    emoji: '🎓',
    targetAmount: 3500000,
    currentAmount: 770000,
    deadline: '2035-06-30',
    monthlySIP: 8000,
    instrument: 'Legal & General Global Tech + Bluechip Equities',
    expectedReturn: 12.5,
    priority: 2,
    status: 'NEEDS_ATTENTION',
    aiSuggestion:
      'Gap Alert: At ₹8,000/month, you will accumulate ~₹24.8L by 2035 (₹10.2L shortfall). Recommend stepping up monthly investment by ₹6,000 to ₹14,000/month from surplus.',
    category: 'Education',
    note: 'Full tuition, collegiate boarding fees, and living stipend trust for the children',
  },
  {
    id: 'goal-3',
    name: 'Sports Car Upgrade (Porsche Taycan Turbo)',
    emoji: '⚡',
    targetAmount: 1200000,
    currentAmount: 660000,
    deadline: '2027-08-31',
    monthlySIP: 15000,
    instrument: 'Short Duration Sovereign Gilts & Treasury Bonds',
    expectedReturn: 7.5,
    priority: 3,
    status: 'ON_TRACK',
    aiSuggestion:
      '55% funded with 21 months remaining. Your low-risk fixed income allocation protects principal against equity drawdowns.',
    category: 'Vehicle',
    note: 'Delivery planned when current executive lease terms expire',
  },
  {
    id: 'goal-4',
    name: 'Swiss Alps & Scottish Highlands Family Expedition',
    emoji: '✈️',
    targetAmount: 300000,
    currentAmount: 240000,
    deadline: '2025-10-15',
    monthlySIP: 8000,
    instrument: 'Barclays Liquid Treasury Reserve',
    expectedReturn: 6.8,
    priority: 4,
    status: 'ON_TRACK',
    aiSuggestion:
      '80% achieved! At current pace, goal will be fully funded 3 months ahead of schedule in July 2025.',
    category: 'Travel',
    note: '14-day winter ski chalet holiday in Zermatt and Edinburgh',
  },
  {
    id: 'goal-5',
    name: 'Early Financial Independence & Global Endowment (FIRE)',
    emoji: '🌴',
    targetAmount: 50000000,
    currentAmount: 3525000,
    deadline: '2050-03-31',
    monthlySIP: 22000,
    instrument: 'Global All-Cap Index + Sovereign Gold Bullion + Private Pension',
    expectedReturn: 12.0,
    priority: 1,
    status: 'ON_TRACK',
    aiSuggestion:
      'At 12% compounding over 24 years, monthly allocation of ₹22,000 with a 10% annual step-up will comfortably surpass ₹5.4 Cr.',
    category: 'Retirement',
    note: 'Enables complete financial independence and generational legacy by age 58',
  },
];
