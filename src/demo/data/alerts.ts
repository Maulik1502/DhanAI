export interface DemoAlert {
  id: string;
  type:
    | 'TAX_DEADLINE'
    | 'EMERGENCY_GAP'
    | 'GOAL_DEFICIT'
    | 'REBALANCE_ALERT'
    | 'INSURANCE_GAP'
    | 'SIP_STEPUP'
    | 'MARKET_OPPORTUNITY'
    | 'CREDIT_MILESTONE';
  title: string;
  message: string;
  time: string;
  read: boolean;
  severity: 'HIGH' | 'MEDIUM' | 'INFO';
  actionUrl?: string;
  actionText?: string;
}

export const demoAlerts: DemoAlert[] = [
  {
    id: 'alt-1',
    type: 'TAX_DEADLINE',
    title: 'Tax Optimization Opportunity: ₹49,500 Savings',
    message:
      'DhanAI analyzed your deduction claims. Switching to the Old Tax Regime will lower your net tax liability by ₹49,500 due to your mortgage interest and 80C contributions.',
    time: '2 hours ago',
    read: false,
    severity: 'HIGH',
    actionUrl: '/demo/tax',
    actionText: 'Review Tax Plan',
  },
  {
    id: 'alt-2',
    type: 'EMERGENCY_GAP',
    title: 'Emergency Liquidity Buffer Alert',
    message:
      'Current emergency coverage is 3.25 months against your 6-month target of ₹4,80,000. Shortfall of ₹2,20,000 detected.',
    time: '5 hours ago',
    read: false,
    severity: 'HIGH',
    actionUrl: '/demo/emergency',
    actionText: 'Check Allocation',
  },
  {
    id: 'alt-3',
    type: 'GOAL_DEFICIT',
    title: 'University Education Goal Needs Attention',
    message:
      'At the current ₹8,000/mo SIP, Oxford Education Trust will experience a ₹10.2L shortfall by 2035. Recommended step-up is +₹6,000/mo.',
    time: '1 day ago',
    read: false,
    severity: 'MEDIUM',
    actionUrl: '/demo/goals',
    actionText: 'Adjust Goal SIP',
  },
  {
    id: 'alt-4',
    type: 'INSURANCE_GAP',
    title: 'Private Healthcare Cover Below Benchmark',
    message:
      'Your Bupa Global floater of ₹10L is below DhanAI metro standard benchmark (₹25L) for a family of 4.',
    time: '2 days ago',
    read: true,
    severity: 'MEDIUM',
    actionUrl: '/demo/insurance',
    actionText: 'View Insurance Co-Pilot',
  },
  {
    id: 'alt-5',
    type: 'REBALANCE_ALERT',
    title: 'Equity Weighting Drift Detected (68% vs 60%)',
    message:
      'Recent equity rallies in Apple & S&P 500 have pushed equity exposure 8% above target moderate risk profile. Consider directing new flows into Treasury Gilts.',
    time: '3 days ago',
    read: true,
    severity: 'MEDIUM',
    actionUrl: '/demo/investments',
    actionText: 'View Portfolio',
  },
  {
    id: 'alt-6',
    type: 'MARKET_OPPORTUNITY',
    title: 'Vanguard All-World Quarterly Dividend Credited',
    message:
      'Dividend distribution of ₹14,200 credited to HSBC Investment Sweep. Autoreinvesting according to DCA instructions.',
    time: '4 days ago',
    read: true,
    severity: 'INFO',
  },
  {
    id: 'alt-7',
    type: 'CREDIT_MILESTONE',
    title: 'Auto Finance Payoff Milestone: 22 Months Left',
    message:
      'Executive Jaguar lease is entering its final stretch. Once cleared, monthly cash surplus will expand by ₹8,500/month.',
    time: '1 week ago',
    read: true,
    severity: 'INFO',
    actionUrl: '/demo/expenses',
  },
  {
    id: 'alt-8',
    type: 'SIP_STEPUP',
    title: 'Retirement Corpus Crosses ₹34 Lakhs',
    message:
      'Your total net worth has officially reached ₹34,60,000, achieving 6.9% of your long-term FIRE target.',
    time: '2 weeks ago',
    read: true,
    severity: 'INFO',
    actionUrl: '/demo/corpus',
  },
];
