export type PlanTier = 'FREE' | 'PRO' | 'ELITE';

export interface PlanThemeConfig {
  tier: PlanTier;
  displayName: string;
  tagline: string;
  shortLabel: string;
  badgeClass: string;
  headerBadgeClass: string;
  cardBorderClass: string;
  cardBgClass: string;
  accentColor: string;
  accentTextClass: string;
  glowClass: string;
  gradientClass: string;
  buttonClass: string;
  creditQuota: string;
  features: string[];
}

export const PLAN_THEMES: Record<PlanTier, PlanThemeConfig> = {
  FREE: {
    tier: 'FREE',
    displayName: 'Starter Investor',
    shortLabel: 'FREE',
    tagline: 'Essential personal finance tracking & manual analytics',
    badgeClass:
      'bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    headerBadgeClass:
      'bg-slate-100 text-slate-700 border border-slate-200/80 dark:bg-slate-800/80 dark:text-slate-300 dark:border-slate-700',
    cardBorderClass: 'border-slate-200 dark:border-slate-800',
    cardBgClass:
      'bg-gradient-to-br from-slate-50/90 to-white dark:from-slate-900/60 dark:to-gray-900',
    accentColor: '#64748b',
    accentTextClass: 'text-slate-700 dark:text-slate-300',
    glowClass: 'shadow-slate-400/10',
    gradientClass: 'from-slate-600 to-slate-700',
    buttonClass:
      'bg-slate-700 hover:bg-slate-800 text-white dark:bg-slate-700 dark:hover:bg-slate-600',
    creditQuota: '10 AI Credits / month',
    features: [
      'Basic monthly income & expense tracking',
      'Net wealth snapshot & manual balance update',
      'Standard tax estimator (Old vs New regime)',
      '10 AI financial queries per month',
      'Community security standards',
    ],
  },
  PRO: {
    tier: 'PRO',
    displayName: 'Professional Wealth Builder',
    shortLabel: 'PRO',
    tagline: 'Autonomous standing instructions, real-time market sync & AI tax engine',
    badgeClass:
      'bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/70 dark:text-blue-300 dark:border-blue-800',
    headerBadgeClass:
      'bg-blue-100 text-blue-700 border border-blue-300/80 dark:bg-blue-950/80 dark:text-blue-300 dark:border-blue-800',
    cardBorderClass: 'border-blue-200 dark:border-blue-800/70',
    cardBgClass:
      'bg-gradient-to-br from-blue-50/80 via-white to-blue-50/30 dark:from-blue-950/40 dark:via-gray-900 dark:to-blue-950/20',
    accentColor: '#2563eb',
    accentTextClass: 'text-blue-600 dark:text-blue-400',
    glowClass: 'shadow-blue-500/20',
    gradientClass: 'from-blue-600 to-indigo-600',
    buttonClass:
      'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-md shadow-blue-500/20',
    creditQuota: '50 AI Credits / month',
    features: [
      'Autonomous Standing Instructions & Mandate execution',
      'Real-time live market prices & NAV auto-sync',
      'AI Portfolio Diagnostic checks (unlimited deep scans)',
      'Smart Tax Optimization & Section 80C/80D radar',
      'Automated Bank Balance Safety threshold alerts',
      '50 High-Frequency AI Financial Agent credits / month',
    ],
  },
  ELITE: {
    tier: 'ELITE',
    displayName: 'Sovereign Family Office',
    shortLabel: 'ELITE',
    tagline: 'Private sovereign banking, statutory CA reports & dedicated wealth intelligence',
    badgeClass:
      'bg-gradient-to-r from-amber-50 to-yellow-50 text-amber-900 border border-amber-300/80 dark:from-amber-950/80 dark:to-yellow-950/50 dark:text-amber-200 dark:border-amber-700/80',
    headerBadgeClass:
      'bg-gradient-to-r from-amber-100 to-yellow-100 text-amber-900 border border-amber-300 dark:from-amber-950/90 dark:to-yellow-950/60 dark:text-amber-200 dark:border-amber-700',
    cardBorderClass: 'border-amber-300/80 dark:border-amber-700/80',
    cardBgClass:
      'bg-gradient-to-br from-amber-50/90 via-yellow-50/40 to-amber-100/30 dark:from-amber-950/40 dark:via-gray-900 dark:to-amber-950/20',
    accentColor: '#d97706',
    accentTextClass: 'text-amber-700 dark:text-amber-400',
    glowClass: 'shadow-amber-500/25',
    gradientClass: 'from-amber-600 via-yellow-600 to-amber-700',
    buttonClass:
      'bg-gradient-to-r from-amber-600 via-amber-500 to-yellow-600 hover:from-amber-500 hover:to-yellow-500 text-white shadow-md shadow-amber-500/25',
    creditQuota: 'Unlimited Concierge AI Intelligence',
    features: [
      'Multi-currency Sovereign Family Office portfolio aggregation',
      'One-click statutory CA audit & tax filing reports with disclaimer',
      'Direct priority AI financial model inference with zero wait',
      'Algorithmic rebalancing alerts across Equities, Debt, Gold & Real Estate',
      'Dedicated personal wealth desk & bank relationship sync',
      'Unlimited AI Copilot consultations',
    ],
  },
};

export function normalizePlanTier(rawPlan?: string | null): PlanTier {
  if (!rawPlan) return 'PRO';
  const upper = rawPlan.trim().toUpperCase();
  if (upper === 'FREE') return 'FREE';
  if (upper === 'ELITE') return 'ELITE';
  return 'PRO';
}

export function getPlanTheme(rawPlan?: string | null): PlanThemeConfig {
  const tier = normalizePlanTier(rawPlan);
  return PLAN_THEMES[tier];
}
