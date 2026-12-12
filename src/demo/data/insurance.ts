export interface DemoInsurance {
  id: string;
  type: 'TERM' | 'HEALTH' | 'MOTOR' | 'HOME' | 'CRITICAL_ILLNESS';
  provider: string;
  policyNo: string;
  coverAmount: number;
  premium: number;
  frequency: 'ANNUAL' | 'MONTHLY';
  status: 'ACTIVE' | 'PENDING' | 'LAPSED';
  priority: 'CRITICAL' | 'RECOMMENDED' | 'OPTIONAL';
  nextDueDate: string;
  adequacy: 'ADEQUATE' | 'MARGINAL' | 'DEFICIENT';
  aiVerdict: string;
  note: string;
}

export const demoInsurance: DemoInsurance[] = [
  {
    id: 'ins-1',
    type: 'TERM',
    provider: 'Prudential Global Elite Life Protection',
    policyNo: 'PRU-LON-99214',
    coverAmount: 10000000, // 1 Crore equivalent
    premium: 14500,
    frequency: 'ANNUAL',
    status: 'ACTIVE',
    priority: 'CRITICAL',
    nextDueDate: '2026-11-20',
    adequacy: 'ADEQUATE',
    aiVerdict:
      'Adequate primary family protection. Covers ~6.5x of annual income with ₹38L existing residential mortgage liabilities accounted for.',
    note: 'Level term assurance to age 68 with comprehensive critical disability rider',
  },
  {
    id: 'ins-2',
    type: 'HEALTH',
    provider: 'Bupa Global Worldwide Elite Healthcare',
    policyNo: 'BUPA-WW-4028',
    coverAmount: 1000000, // 10 Lakhs baseline
    premium: 22000,
    frequency: 'ANNUAL',
    status: 'ACTIVE',
    priority: 'CRITICAL',
    nextDueDate: '2026-12-05',
    adequacy: 'MARGINAL',
    aiVerdict:
      'Marginal Cover Alert: For a family of 4 living in a major metropolitan hub, private surgical treatments and specialized oncology care frequently exceed ₹10L. DhanAI recommends enhancing family cover to ₹25L.',
    note: 'Worldwide in-patient cover including private hospital suite and direct settlement',
  },
  {
    id: 'ins-3',
    type: 'MOTOR',
    provider: 'Aviva Premier Comprehensive Motor Cover',
    policyNo: 'AV-UK-77291',
    coverAmount: 850000,
    premium: 11800,
    frequency: 'ANNUAL',
    status: 'ACTIVE',
    priority: 'RECOMMENDED',
    nextDueDate: '2026-09-15',
    adequacy: 'ADEQUATE',
    aiVerdict: 'Full motor protection active. Includes uninsured driver promise, zero excess glass cover and RAC breakdown.',
    note: 'Jaguar I-Pace comprehensive policy with courtesy electric vehicle replacement',
  },
];
