export interface DemoAIChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  suggestions?: string[];
}

export const demoAIResponses = {
  // Priority queue insights for Dashboard
  dashboardInsights: [
    '🚨 Emergency fund is ₹2.2L short of your 6-month target — recommend allocating ₹15K/month before expanding risk capital.',
    '💡 Tax Optimization: Switching to the OLD tax regime saves you ₹49,500 this year thanks to mortgage interest (24b) and 80C limits.',
    '📈 University Trust Goal: Current SIP of ₹8,000 leaves a projected ₹10.2L gap by 2035 — step up by ₹6,000/month.',
    '🏥 Insurance Gap: Family health cover (₹10L) is low for a metropolitan household of 4 — recommend upgrading to ₹25L.',
    '✅ Retirement Corpus: Compounding at 12% p.a., your projected 2050 wealth reaches ₹6.8 Cr, comfortably surpassing your ₹5.0 Cr target.',
  ],

  // AI Chat turns & responses
  initialChatHistory: [
    {
      id: 'chat-init-1',
      sender: 'user',
      text: 'Hello DhanAI, could you give me a summary assessment of my overall financial position and where my priority should be this month?',
      timestamp: '10:15 AM',
    },
    {
      id: 'chat-init-2',
      sender: 'assistant',
      text: `Good morning, Alexander! Here is your executive financial health briefing:

**1. Financial Health Score: 78 / 100**
• **Income & Surplus (Score: 92/100):** Your monthly net income is **₹1,52,000** against commitments of **₹88,500**, yielding a healthy monthly cash surplus of **₹63,500 (42% savings rate)**.
• **Primary Vulnerability:** Your emergency liquidity covers **2.94 months (₹2.60L)** against the recommended **6 months (₹5.31L)**.
• **Tax Opportunity:** You are currently set to the New Regime. Switching to the **Old Regime will save you ₹49,500** due to Section 24b home mortgage interest and 80C deductions.

**Action Plan For This Month:**
1. Direct **₹15,000** from your surplus into the Barclays Premier Overnight Liquidity Reserve.
2. Increase your monthly allocation for the **Oxford University Education Trust** from ₹8K to ₹14K.
3. Switch your FY25 tax regime preference with HR payroll to capture ₹4,125/month in immediate tax withholdings relief.`,
      timestamp: '10:16 AM',
      suggestions: [
        'How can I save ₹49,500 in taxes?',
        'Am I on track for my ₹5 Cr retirement goal?',
        'Analyze my investment portfolio risk',
      ],
    },
  ] as DemoAIChatMessage[],

  rotatingChatResponses: [
    {
      keywords: ['tax', 'regime', 'save', 'deduction'],
      response: `### 📊 Tax Strategy Analysis: Old vs. New Regime

Under the **New Tax Regime**, your total tax liability on ₹18.24L gross salary is **₹2,47,000**.

However, because you have substantial legitimate deductions:
1. **Section 24(b) Home Mortgage Interest:** ₹2,00,000
2. **Section 80C (PPF, ELSS, EPF):** ₹1,50,000
3. **Section 80CCD(1B) Tier-1 NPS:** ₹50,000
4. **Section 80D Private Health Insurance:** ₹25,000
5. **Standard Deduction:** ₹50,000

Your net taxable income under the **Old Regime** drops to **₹13,49,000**, bringing your total tax liability to **₹1,97,500**.

**Net Difference:** You save exactly **₹49,500 per year** (or ₹4,125 every month in higher take-home pay) by choosing the Old Regime.`,
      suggestions: ['How do I submit this to payroll?', 'What is my remaining 80C limit?'],
    },
    {
      keywords: ['retirement', 'corpus', 'fire', 'goal', '5cr'],
      response: `### 🌴 Long-Term Retirement Corpus (FIRE) Check

• **Target:** ₹5,00,00,000 (₹5.0 Crore) by year 2050 (Age 58)
• **Current Accumulated Wealth:** ₹35,25,000
• **Monthly SIP Allocation:** ₹22,000/month
• **Assumed Compound Annual Return:** 12.0%

**DhanAI Compound Projection:**
At your current ₹22K/month contribution rate, compounded at 12% over 24 years, your accumulated capital will reach **₹6.85 Crore** — that is **₹1.85 Cr higher** than your baseline retirement requirement!

**Strategic Tip:**
When you reach age 50 (year 2042), we suggest systematically shifting 15% of your equity profits into sovereign debt gilts to lock in your gains against sequence-of-returns risk.`,
      suggestions: ['Can I retire 3 years earlier at 55?', 'Show my asset allocation'],
    },
    {
      keywords: ['portfolio', 'investments', 'stocks', 'equity', 'risk'],
      response: `### 📈 Investment Portfolio & Asset Allocation Review

Your total investment portfolio stands at **₹28,20,000** with an overall unrealized gain of **+27.4%**:

**Current Asset Allocation:**
• **Global & Domestic Equities (68%):** Vanguard All-World, S&P 500, Apple, Microsoft, AstraZeneca
• **Fixed Income & Bonds (22%):** UK HM Treasury Gilts, Barclays Fixed Term Deposits
• **Physical Gold Bullion (7%):** Royal Mint vaulted sovereign bullion
• **Liquid Cash (3%):** Overnight sweep

**AI Health Diagnosis:**
Your risk appetite is **MODERATE**, but strong equity rallies have expanded equities to 68% (target: 60%). 
**Recommendation:** Do not sell equity and incur capital gains tax; simply direct new monthly surplus flows toward sovereign fixed income until equities naturally settle back to 60%.`,
      suggestions: ['Check my emergency fund status', 'What about international stocks?'],
    },
    {
      keywords: ['emergency', 'liquid', 'buffer', 'cash'],
      response: `### 🛡️ Emergency Liquidity Reserve Analysis

• **Monthly Committed Outflow:** ₹88,500 (Mortgage + Auto Lease + Essentials)
• **Ideal 6-Month Target Buffer:** ₹5,31,000
• **Current Reserve:** ₹2,60,000 (2.94 Months Covered)
• **Shortfall:** ₹2,71,000

**Risk Exposure:**
Because you have two ongoing loan obligations (home mortgage + electric car lease), an unexpected career transition or corporate restructuring would deplete your liquid funds in 98 days.

**DhanAI Recommendation:**
Allocate **₹15,000/month** into the Barclays Premier Overnight Liquidity Reserve. You will cross the 5-month safety mark in 8 months, reaching complete financial immunity by mid-2027.`,
      suggestions: ['Where should I park emergency cash?', 'Review my expenses'],
    },
    {
      keywords: ['insurance', 'life', 'health', 'cover'],
      response: `### 🏥 Insurance & Protection Diagnosis

1. **Life Term Cover (Prudential Global):**
   • **Cover Amount:** ₹1.0 Crore (Level term to age 68)
   • **Status:** **ADEQUATE ✅**
   • Covers approximately 6.5x of annual income and guarantees complete payoff of your ₹38L mortgage liability in any eventuality.

2. **Private Family Health Cover (Bupa Global):**
   • **Cover Amount:** ₹10 Lakhs floater
   • **Status:** **MARGINAL ⚠️**
   • For a family of 4 residing in a premier metropolitan area, complex medical procedures or specialized pediatric admissions can exceed ₹10L.
   • **Recommendation:** Upgrade or attach a ₹25L Super Top-Up cover (approx. ₹6,500/year premium).`,
      suggestions: ['Show me insurance comparison', 'Check life cover calculation'],
    },
    {
      keywords: ['default', 'help', 'finance', 'more'],
      response: `### 💡 Wealth Management Insights for Alexander

Here are the top three strategic levers to optimize your finances this quarter:

1. **Maximize Monthly Surplus:** Your ₹63,500 monthly surplus is in the top 5% of salaried professionals in your bracket.
2. **Eliminate Goal Drag:** Redirecting just ₹6,000/month into the Cambridge/Oxford Trust solves the ₹10.2L deficit completely.
3. **Tax Harvest:** Switching to the Old Regime yields an instant ₹4,125/month cash injection into your current account.

What specific area would you like to explore deeper?`,
      suggestions: ['Tax Optimization', 'Goals Tracker', 'Retirement Corpus'],
    },
  ],

  // Specific AI Check responses for instant preview buttons
  goalCheck:
    'DhanAI Goal Feasibility Audit: Your Cotswolds Estate and Retirement goals are on track (>100% pacing). However, your Oxford Education Trust has a ₹10.2L deficit. Increasing your SIP from ₹8,000 to ₹14,000/month will close this gap with a 94% probability.',

  portfolioCheck:
    'DhanAI Portfolio Health Audit: Equity concentration is 68% against your 60% Moderate target. Asset quality is Tier-1 (Vanguard All-World, Apple, Microsoft, UK Gilts). Recommend rebalancing new cash inflows into fixed income gilts.',

  corpusCheck:
    'DhanAI Corpus Projection: You are compounding ₹34.6L capital + ₹22K monthly SIP at 12%. Projected 2050 maturity is ₹6.85 Cr, giving you an inflation-adjusted monthly pension equivalent of ₹2.85L in perpetuity.',

  taxAdvice:
    'DhanAI Tax Verdict: OLD REGIME RECOMMENDED. Total tax savings: ₹49,500. Major deductions: ₹2.0L Section 24b mortgage interest, ₹1.5L 80C, ₹50K NPS 80CCD(1B), and ₹25K 80D health insurance.',

  // Full Rich Reports for in-place AI Check Cards
  portfolioCheckReport: {
    healthScore: 82,
    status: 'REBALANCING_RECOMMENDED' as const,
    executiveSummary:
      'Alexander, your portfolio exhibits exceptional institutional-grade asset quality with Vanguard All-World and Tier-1 equities generating a +27.4% unrealized return. However, strong equity momentum has expanded equity weighting to 68% against your 60% Moderate allocation target.',
    currentAllocation: {
      equityPct: 68,
      debtPct: 22,
      goldPct: 7,
      otherPct: 3,
    },
    targetAllocation: {
      equityPct: 60,
      debtPct: 30,
      goldPct: 10,
      otherPct: 0,
    },
    strengths: [
      'Global diversification via Vanguard FTSE All-World UCITS ETF and S&P 500 index',
      'High-grade sovereign backing with UK HM Treasury Gilts anchoring fixed income',
      'Healthy dividend yield stream providing ₹12,500/month in passive portfolio cash flow',
    ],
    risks: [
      'Mega-cap technology concentration via direct Apple and Microsoft equity holdings',
      'Slight under-allocation to fixed income safety buffer (22% vs 30% target)',
    ],
    rebalancingActions: [
      {
        title: 'Channel Monthly Surplus to Fixed Income Gilts',
        description:
          'Direct ₹15,000 of monthly surplus into short-duration sovereign gilts rather than selling equity to preserve compounding and avoid tax drag.',
        priority: 'HIGH' as const,
        suggestedAmount: '₹15,000 / month',
      },
      {
        title: 'Maintain Gold Sovereign Bullion',
        description:
          'Your 7% allocation in Royal Mint physical gold provides optimal geopolitical downside insurance; continue holding without adjustment.',
        priority: 'LOW' as const,
      },
    ],
    taxHarvesting: [
      'Long-term capital gains on Vanguard ETF are within annual exemption thresholds.',
      'No immediate loss harvesting needed as all asset classes show positive capital appreciation.',
    ],
    checkedAt: new Date().toISOString(),
  },

  goalCheckReport: {
    healthScore: 78,
    status: 'SIP_SURPLUS_AVAILABLE' as const,
    executiveSummary:
      'Alexander, your primary retirement corpus and Cotswolds country retreat goals are fully on track (>100% pacing). The Oxford University Education Trust has a projected ₹10.2L shortfall by 2035 that can be readily bridged using your ₹63,500 monthly surplus.',
    financialSummary: {
      monthlyIncome: 152000,
      monthlyExpenses: 88500,
      monthlySurplus: 63500,
      totalCommittedSIP: 45000,
      surplusRemaining: 18500,
      sipCommitmentPct: 30,
    },
    goalsAnalysis: [
      {
        id: 'goal-1',
        name: 'Oxford University Education Trust',
        emoji: '🎓',
        targetAmount: 2500000,
        currentAmount: 480000,
        monthlySIP: 8000,
        monthsLeft: 108,
        instrument: 'Vanguard Global Growth Fund',
        progressPct: 19,
        feasibility: 'EXTEND_TIMELINE' as const,
        suggestedAction:
          'Step up monthly SIP by ₹6,000 to reach ₹14,000/month to guarantee target funding.',
      },
      {
        id: 'goal-2',
        name: 'Cotswolds Country Retreat Estate',
        emoji: '🏡',
        targetAmount: 4500000,
        currentAmount: 1450000,
        monthlySIP: 15000,
        monthsLeft: 72,
        instrument: 'Barclays Dynamic Balance Portfolio',
        progressPct: 32,
        feasibility: 'FEASIBLE' as const,
        suggestedAction:
          'On track with 11.2% CAGR compounding smoothly toward 2030 target.',
      },
      {
        id: 'goal-3',
        name: 'Financial Independence & Early Retirement (FIRE)',
        emoji: '🌴',
        targetAmount: 50000000,
        currentAmount: 3525000,
        monthlySIP: 22000,
        monthsLeft: 288,
        instrument: 'Equities + Gilts + Real Estate',
        progressPct: 7,
        feasibility: 'FEASIBLE' as const,
        suggestedAction:
          'Compounding projection reaches ₹6.85 Cr by 2050, comfortably surpassing the ₹5.0 Cr target.',
      },
    ],
    stepUpStrategy: {
      recommendedAnnualStepUpPct: 10,
      yearsSavedEstimate: 3.5,
      description:
        'An annual 10% SIP step-up will compress your Cotswolds estate funding timeline by 42 months.',
    },
    recommendations: [
      'Increase Oxford University Trust SIP from ₹8,000 to ₹14,000 using your uncommitted monthly surplus.',
      'Enable annual 10% step-up on the Cotswolds estate portfolio.',
      'Lock in equity gains into debt gilts starting at age 50.',
    ],
    priorityActions: [
      {
        title: 'Top up Oxford Trust SIP',
        description: 'Allocate an additional ₹6,000/month to eliminate the ₹10.2L maturity deficit.',
        priority: 'HIGH' as const,
      },
    ],
    checkedAt: new Date().toISOString(),
  },

  insuranceCopilotReport: {
    healthScore: 68,
    status: 'PARTIALLY_PROTECTED' as const,
    executiveSummary:
      'Alexander, your life protection is secure with ₹1.0 Cr term cover safeguarding your family and mortgage. However, your private healthcare cover of ₹10L is insufficient for major metropolitan tertiary care. Upgrading to a ₹25L family floater is your single highest-priority insurance enhancement.',
    termAnalysis: {
      recommendedCover: 10000000,
      activeCover: 10000000,
      gap: 0,
      multiplierText: '6.5x of annual income + debt obligations',
      suggestedAction: 'Term cover is adequate. Maintain regular premium payments until age 68.',
      estimatedAnnualPremium: 28400,
    },
    healthAnalysis: {
      recommendedBase: 1000000,
      recommendedSuperTopUp: 2500000,
      totalRecommended: 2500000,
      activeCover: 1000000,
      gap: 1500000,
      isMetro: true,
      suggestedAction: 'Attach a ₹25L Super Top-Up cover (with ₹10L deductible) for approx ₹6,500/yr.',
      estimatedAnnualPremium: 18500,
    },
    criticalAndAccident: {
      recommendedPersonalAccident: 5000000,
      recommendedCriticalIllness: 2500000,
      rationale:
        'Income replacement safeguard for temporary or permanent disability during prime earning years.',
    },
    risksIdentified: [
      'Family health cover (₹10L) is low for private hospital admissions in Greater London.',
      'Absence of a standalone Critical Illness rider on existing life policy.',
    ],
    priorityActions: [
      {
        title: 'Upgrade Healthcare Cover to ₹25L',
        description: 'Attach a Super Top-Up floater to protect against severe medical inflation.',
        priority: 'HIGH' as const,
        estimatedCost: '₹6,500 / year',
        targetType: 'HEALTH' as const,
      },
      {
        title: 'Attach Critical Illness Rider',
        description: 'Add a ₹25L lump-sum critical illness safeguard to your Prudential policy.',
        priority: 'MEDIUM' as const,
        estimatedCost: '₹3,800 / year',
        targetType: 'TERM' as const,
      },
    ],
    taxOptimization: [
      'Health insurance premium qualifies for Section 80D deduction up to ₹25,000.',
      'Life term cover premium qualifies under Section 80C up to ₹1,50,000.',
    ],
    checkedAt: new Date().toISOString(),
  },
};
