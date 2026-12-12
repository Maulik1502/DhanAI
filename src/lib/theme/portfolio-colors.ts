export interface AssetClassColorConfig {
  key: string;
  label: string;
  hex: string;
  darkHex: string;
  badgeClass: string;
  dotClass: string;
  borderClass: string;
  bgLightClass: string;
  textClass: string;
}

export const ASSET_CLASS_THEMES: Record<string, AssetClassColorConfig> = {
  EQUITY: {
    key: 'EQUITY',
    label: 'Equities & Mutual Funds',
    hex: '#2563eb',
    darkHex: '#60a5fa',
    badgeClass:
      'bg-blue-50 text-blue-700 border border-blue-200/80 dark:bg-blue-950/70 dark:text-blue-300 dark:border-blue-800/80',
    dotClass: 'bg-blue-500',
    borderClass: 'border-blue-200 dark:border-blue-800',
    bgLightClass: 'bg-blue-50/70 dark:bg-blue-950/30',
    textClass: 'text-blue-600 dark:text-blue-400',
  },
  DEBT: {
    key: 'DEBT',
    label: 'Fixed Income, FDs & Govt Bonds',
    hex: '#059669',
    darkHex: '#34d399',
    badgeClass:
      'bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800/80',
    dotClass: 'bg-emerald-500',
    borderClass: 'border-emerald-200 dark:border-emerald-800',
    bgLightClass: 'bg-emerald-50/70 dark:bg-emerald-950/30',
    textClass: 'text-emerald-600 dark:text-emerald-400',
  },
  GOLD: {
    key: 'GOLD',
    label: 'Gold & Sovereign Gold Bonds (SGB)',
    hex: '#d97706',
    darkHex: '#fbbf24',
    badgeClass:
      'bg-amber-50 text-amber-700 border border-amber-200/80 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800/80',
    dotClass: 'bg-amber-500',
    borderClass: 'border-amber-200 dark:border-amber-800',
    bgLightClass: 'bg-amber-50/70 dark:bg-amber-950/30',
    textClass: 'text-amber-600 dark:text-amber-400',
  },
  REAL_ESTATE: {
    key: 'REAL_ESTATE',
    label: 'Real Estate & Properties',
    hex: '#6366f1',
    darkHex: '#818cf8',
    badgeClass:
      'bg-indigo-50 text-indigo-700 border border-indigo-200/80 dark:bg-indigo-950/70 dark:text-indigo-300 dark:border-indigo-800/80',
    dotClass: 'bg-indigo-500',
    borderClass: 'border-indigo-200 dark:border-indigo-800',
    bgLightClass: 'bg-indigo-50/70 dark:bg-indigo-950/30',
    textClass: 'text-indigo-600 dark:text-indigo-400',
  },
  CASH: {
    key: 'CASH',
    label: 'Liquid Cash & Bank Balances',
    hex: '#0891b2',
    darkHex: '#22d3ee',
    badgeClass:
      'bg-cyan-50 text-cyan-700 border border-cyan-200/80 dark:bg-cyan-950/70 dark:text-cyan-300 dark:border-cyan-800/80',
    dotClass: 'bg-cyan-500',
    borderClass: 'border-cyan-200 dark:border-cyan-800',
    bgLightClass: 'bg-cyan-50/70 dark:bg-cyan-950/30',
    textClass: 'text-cyan-600 dark:text-cyan-400',
  },
  RETIREMENT: {
    key: 'RETIREMENT',
    label: 'Retirement Corpus & Pension',
    hex: '#9333ea',
    darkHex: '#c084fc',
    badgeClass:
      'bg-purple-50 text-purple-700 border border-purple-200/80 dark:bg-purple-950/70 dark:text-purple-300 dark:border-purple-800/80',
    dotClass: 'bg-purple-500',
    borderClass: 'border-purple-200 dark:border-purple-800',
    bgLightClass: 'bg-purple-50/70 dark:bg-purple-950/30',
    textClass: 'text-purple-600 dark:text-purple-400',
  },
  OTHER: {
    key: 'OTHER',
    label: 'Alternative Assets & Crypto',
    hex: '#8b5cf6',
    darkHex: '#a78bfa',
    badgeClass:
      'bg-violet-50 text-violet-700 border border-violet-200/80 dark:bg-violet-950/70 dark:text-violet-300 dark:border-violet-800/80',
    dotClass: 'bg-violet-500',
    borderClass: 'border-violet-200 dark:border-violet-800',
    bgLightClass: 'bg-violet-50/70 dark:bg-violet-950/30',
    textClass: 'text-violet-600 dark:text-violet-400',
  },
};

export function getAssetClassColor(rawType?: string | null): AssetClassColorConfig {
  if (!rawType) return ASSET_CLASS_THEMES.OTHER;
  const upper = rawType.trim().toUpperCase();

  // Equities & Stocks
  if (['STOCK', 'MUTUAL_FUND', 'ELSS', 'EQUITY', 'STOCKS', 'ETF'].includes(upper)) {
    return ASSET_CLASS_THEMES.EQUITY;
  }
  // Debt, FDs & Fixed Income
  if (['FD', 'BOND', 'PPF', 'RD', 'EPF', 'DEBT', 'FIXED_DEPOSIT', 'GOVT_BOND', 'TREASURY'].includes(upper)) {
    return ASSET_CLASS_THEMES.DEBT;
  }
  // Gold & Precious Metals
  if (['SGB', 'GOLD', 'SILVER', 'COMMODITY'].includes(upper)) {
    return ASSET_CLASS_THEMES.GOLD;
  }
  // Real Estate & Property
  if (['REAL_ESTATE', 'PROPERTY', 'REIT', 'COMMERCIAL_PROPERTY', 'LAND'].includes(upper)) {
    return ASSET_CLASS_THEMES.REAL_ESTATE;
  }
  // Liquid Cash & Bank
  if (['CASH', 'SAVINGS', 'CURRENT', 'BANK', 'WALLET', 'LIQUID', 'SWEEP'].includes(upper)) {
    return ASSET_CLASS_THEMES.CASH;
  }
  // Retirement
  if (['NPS', 'PENSION', 'CORPUS', 'RETIREMENT'].includes(upper)) {
    return ASSET_CLASS_THEMES.RETIREMENT;
  }

  return ASSET_CLASS_THEMES.OTHER;
}

export interface CashFlowColorConfig {
  label: string;
  badgeClass: string;
  textClass: string;
  borderClass: string;
  bgClass: string;
  hex: string;
}

export const CASH_FLOW_THEMES: Record<string, CashFlowColorConfig> = {
  INCOME: {
    label: 'Inflow / Income',
    badgeClass:
      'bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800',
    textClass: 'text-emerald-600 dark:text-emerald-400',
    borderClass: 'border-emerald-200 dark:border-emerald-800',
    bgClass: 'bg-emerald-50/60 dark:bg-emerald-950/30',
    hex: '#059669',
  },
  EXPENSE: {
    label: 'Outflow / Expense',
    badgeClass:
      'bg-rose-50 text-rose-700 border border-rose-200/80 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800',
    textClass: 'text-rose-600 dark:text-rose-400',
    borderClass: 'border-rose-200 dark:border-rose-800',
    bgClass: 'bg-rose-50/60 dark:bg-rose-950/30',
    hex: '#e11d48',
  },
  EMI: {
    label: 'Debt Obligation / EMI',
    badgeClass:
      'bg-amber-50 text-amber-700 border border-amber-200/80 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800',
    textClass: 'text-amber-600 dark:text-amber-400',
    borderClass: 'border-amber-200 dark:border-amber-800',
    bgClass: 'bg-amber-50/60 dark:bg-amber-950/30',
    hex: '#d97706',
  },
  SURPLUS: {
    label: 'Net Surplus / Savings',
    badgeClass:
      'bg-blue-50 text-blue-700 border border-blue-200/80 dark:bg-blue-950/70 dark:text-blue-300 dark:border-blue-800',
    textClass: 'text-blue-600 dark:text-blue-400',
    borderClass: 'border-blue-200 dark:border-blue-800',
    bgClass: 'bg-blue-50/60 dark:bg-blue-950/30',
    hex: '#2563eb',
  },
  EMERGENCY: {
    label: 'Emergency Reserve',
    badgeClass:
      'bg-teal-50 text-teal-700 border border-teal-200/80 dark:bg-teal-950/70 dark:text-teal-300 dark:border-teal-800',
    textClass: 'text-teal-600 dark:text-teal-400',
    borderClass: 'border-teal-200 dark:border-teal-800',
    bgClass: 'bg-teal-50/60 dark:bg-teal-950/30',
    hex: '#0d9488',
  },
};

export function getCashFlowColor(flowType?: string | null): CashFlowColorConfig {
  if (!flowType) return CASH_FLOW_THEMES.SURPLUS;
  const upper = flowType.trim().toUpperCase();

  if (['INCOME', 'SALARY', 'FREELANCE', 'BUSINESS', 'DIVIDEND', 'RENTAL', 'CREDIT'].includes(upper)) {
    return CASH_FLOW_THEMES.INCOME;
  }
  if (['EMI', 'LOAN', 'MORTGAGE', 'DEBT'].includes(upper)) {
    return CASH_FLOW_THEMES.EMI;
  }
  if (['EMERGENCY', 'BUFFER', 'CONTINGENCY'].includes(upper)) {
    return CASH_FLOW_THEMES.EMERGENCY;
  }
  if (['EXPENSE', 'DEBIT', 'OUTFLOW', 'FOOD', 'RENT', 'TRANSPORT', 'UTILITIES'].includes(upper)) {
    return CASH_FLOW_THEMES.EXPENSE;
  }

  return CASH_FLOW_THEMES.SURPLUS;
}

/** Standard Recharts Hex Palettes */
export const PORTFOLIO_PIE_PALETTE = [
  '#2563eb', // Equity Blue
  '#059669', // Debt Emerald
  '#d97706', // Gold Amber
  '#6366f1', // Real Estate Indigo
  '#0891b2', // Cash Cyan
  '#9333ea', // Retirement Purple
];
