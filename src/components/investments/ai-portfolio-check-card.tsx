'use client';

import {
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  RefreshCw,
  X,
  PieChart,
  ArrowRight,
  Zap,
  Info,
  Layers,
  Flame,
} from 'lucide-react';
import type { PortfolioCheckReport } from '@/app/api/investments/ai-check/route';

type Props = {
  report: PortfolioCheckReport;
  onRefresh: () => void;
  onClose: () => void;
  loading: boolean;
  remainingChecks?: number;
  plan?: string;
};

export function AIPortfolioCheckCard({
  report,
  onRefresh,
  onClose,
  loading,
  remainingChecks,
  plan = 'FREE',
}: Props) {
  const isFree = plan === 'FREE';

  const statusStyles = {
    EXCELLENT: {
      wrap: 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/20 dark:bg-emerald-950/10',
      badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
      text: 'text-emerald-600 dark:text-emerald-400',
      label: 'Optimal Health',
    },
    HEALTHY: {
      wrap: 'border-blue-200 dark:border-blue-900/60 bg-blue-50/20 dark:bg-blue-950/10',
      badge: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
      text: 'text-blue-600 dark:text-blue-400',
      label: 'Healthy Diversification',
    },
    REBALANCING_RECOMMENDED: {
      wrap: 'border-amber-200 dark:border-amber-900/60 bg-amber-50/20 dark:bg-amber-950/10',
      badge: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
      text: 'text-amber-600 dark:text-amber-400',
      label: 'Rebalancing Advised',
    },
    HIGH_CONCENTRATION_RISK: {
      wrap: 'border-rose-200 dark:border-rose-900/60 bg-rose-50/20 dark:bg-rose-950/10',
      badge: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-400',
      text: 'text-rose-600 dark:text-rose-400',
      label: 'High Concentration Risk',
    },
  }[report.status] || {
    wrap: 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900',
    badge: 'bg-gray-100 text-gray-800',
    text: 'text-blue-600',
    label: 'Analyzed',
  };

  const formattedDate = new Date(report.checkedAt).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div
      className={`glass-card p-6 sm:p-7 border rounded-3xl shadow-sm space-y-6 animate-in fade-in slide-in-from-top-3 duration-300 ${statusStyles.wrap}`}
    >
      {/* Top Header Bar */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-gray-100 dark:border-gray-800'>
        <div className='flex items-center gap-2.5'>
          <div className='p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 shadow-xs'>
            <Zap className='h-5 w-5' />
          </div>
          <div>
            <div className='flex items-center gap-2 flex-wrap'>
              <h2 className='text-base sm:text-lg font-extrabold text-gray-900 dark:text-white tracking-tight'>
                AI Portfolio Health & Rebalancing Diagnostics
              </h2>
              <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md ${statusStyles.badge}`}>
                {statusStyles.label}
              </span>
            </div>
            <p className='text-xs text-gray-500 dark:text-gray-400 mt-0.5 flex items-center gap-2'>
              <span>Verified on {formattedDate}</span>
              <span>•</span>
              <span className='text-gray-700 dark:text-gray-300 font-medium'>
                {isFree
                  ? `Free Plan: ${remainingChecks ?? 0} of 2 monthly checks left`
                  : plan === 'ELITE'
                  ? 'Elite Plan: Priority Deep Diagnostics & Algorithmic Rebalancing'
                  : 'Pro Plan: Unlimited Diagnostics'}
              </span>
            </p>
          </div>
        </div>

        <div className='flex items-center gap-2 self-end sm:self-center'>
          <button
            onClick={onRefresh}
            disabled={loading || (isFree && remainingChecks === 0)}
            className='inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all disabled:opacity-40'
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-blue-600' : ''}`} />
            <span>{loading ? 'Re-analyzing...' : 'Re-check Portfolio'}</span>
          </button>

          <button
            onClick={onClose}
            className='p-1.5 rounded-xl text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all'
            title='Close Diagnostic View'
          >
            <X className='h-4 w-4' />
          </button>
        </div>
      </div>

      {/* Main Score & Allocation Grid */}
      <div className='grid grid-cols-1 lg:grid-cols-3 gap-6 items-start'>
        {/* Left: Health Score Ring / Card */}
        <div className='p-5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 space-y-3'>
          <span className='text-[10px] font-bold uppercase tracking-wider text-gray-400 block'>
            Overall Portfolio Health Score
          </span>
          <div className='flex items-baseline gap-2'>
            <span className={`font-mono text-4xl sm:text-5xl font-extrabold ${statusStyles.text}`}>
              {report.healthScore}
            </span>
            <span className='text-gray-400 text-base font-bold'>/ 100</span>
          </div>

          <p className='text-xs text-gray-600 dark:text-gray-300 leading-relaxed pt-1 border-t border-gray-100 dark:border-gray-800'>
            {report.executiveSummary}
          </p>
        </div>

        {/* Middle & Right: Current vs Target Asset Allocation */}
        <div className='lg:col-span-2 p-5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 space-y-4'>
          <div className='flex items-center justify-between'>
            <span className='text-xs font-bold text-gray-900 dark:text-white flex items-center gap-1.5'>
              <PieChart className='h-4 w-4 text-blue-600' />
              Current vs Recommended Target Allocation
            </span>
            <span className='text-[11px] text-gray-400 font-semibold'>Benchmark</span>
          </div>

          <div className='space-y-3 text-xs'>
            {/* Equity Bar */}
            <div className='space-y-1'>
              <div className='flex items-center justify-between font-semibold'>
                <span className='text-gray-700 dark:text-gray-300 flex items-center gap-1.5'>
                  <span className='h-2.5 w-2.5 rounded-full bg-blue-500' />
                  Equity & Mutual Funds
                </span>
                <span className='font-mono text-gray-900 dark:text-white'>
                  {report.currentAllocation.equityPct}% <span className='text-gray-400 font-normal'>(Target: {report.targetAllocation.equityPct}%)</span>
                </span>
              </div>
              <div className='h-2 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden flex'>
                <div style={{ width: `${report.currentAllocation.equityPct}%` }} className='h-full bg-blue-500 rounded-full' />
              </div>
            </div>

            {/* Debt Bar */}
            <div className='space-y-1'>
              <div className='flex items-center justify-between font-semibold'>
                <span className='text-gray-700 dark:text-gray-300 flex items-center gap-1.5'>
                  <span className='h-2.5 w-2.5 rounded-full bg-emerald-500' />
                  Fixed Income, Debt & FDs
                </span>
                <span className='font-mono text-gray-900 dark:text-white'>
                  {report.currentAllocation.debtPct}% <span className='text-gray-400 font-normal'>(Target: {report.targetAllocation.debtPct}%)</span>
                </span>
              </div>
              <div className='h-2 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden flex'>
                <div style={{ width: `${report.currentAllocation.debtPct}%` }} className='h-full bg-emerald-500 rounded-full' />
              </div>
            </div>

            {/* Gold Bar */}
            <div className='space-y-1'>
              <div className='flex items-center justify-between font-semibold'>
                <span className='text-gray-700 dark:text-gray-300 flex items-center gap-1.5'>
                  <span className='h-2.5 w-2.5 rounded-full bg-amber-500' />
                  Gold & Sovereign SGBs
                </span>
                <span className='font-mono text-gray-900 dark:text-white'>
                  {report.currentAllocation.goldPct}% <span className='text-gray-400 font-normal'>(Target: {report.targetAllocation.goldPct}%)</span>
                </span>
              </div>
              <div className='h-2 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden flex'>
                <div style={{ width: `${Math.min(100, report.currentAllocation.goldPct * 4)}%` }} className='h-full bg-amber-500 rounded-full' />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Strengths & Risk Warnings Grid */}
      <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
        {/* Strengths */}
        <div className='p-4 rounded-2xl bg-emerald-50/40 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40 space-y-2.5'>
          <h3 className='text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5'>
            <CheckCircle2 className='h-4 w-4 text-emerald-600 dark:text-emerald-400' />
            Identified Portfolio Strengths
          </h3>
          <div className='space-y-1.5'>
            {report.strengths.map((str, idx) => (
              <div key={idx} className='flex items-start gap-2 text-xs text-gray-700 dark:text-gray-300'>
                <span className='text-emerald-500 font-bold'>•</span>
                <span className='leading-relaxed'>{str}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Risks */}
        <div className='p-4 rounded-2xl bg-amber-50/40 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40 space-y-2.5'>
          <h3 className='text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5'>
            <AlertTriangle className='h-4 w-4 text-amber-600 dark:text-amber-400' />
            Risk Factors & Allocation Drift
          </h3>
          <div className='space-y-1.5'>
            {report.risks.map((risk, idx) => (
              <div key={idx} className='flex items-start gap-2 text-xs text-gray-700 dark:text-gray-300'>
                <span className='text-amber-500 font-bold'>•</span>
                <span className='leading-relaxed'>{risk}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Actionable Rebalancing Plan */}
      {report.rebalancingActions.length > 0 && (
        <div className='space-y-3'>
          <h3 className='text-xs font-extrabold uppercase tracking-wider text-gray-500 dark:text-gray-400 flex items-center gap-1.5'>
            <TrendingUp className='h-3.5 w-3.5 text-blue-500' />
            Recommended Rebalancing Steps
          </h3>

          <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3'>
            {report.rebalancingActions.map((act, idx) => (
              <div
                key={idx}
                className='p-4 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800 space-y-2'
              >
                <div className='flex items-center justify-between'>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                      act.priority === 'HIGH'
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                        : act.priority === 'MEDIUM'
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        : 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                    }`}
                  >
                    {act.priority} PRIORITY
                  </span>
                  {act.suggestedAmount && (
                    <span className='font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400'>
                      {act.suggestedAmount}
                    </span>
                  )}
                </div>

                <h4 className='font-bold text-xs text-gray-900 dark:text-white leading-snug'>
                  {act.title}
                </h4>
                <p className='text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed'>
                  {act.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tax Harvesting & Exemption Notice */}
      {report.taxHarvesting.length > 0 && (
        <div className='p-4 rounded-2xl bg-purple-50/40 dark:bg-purple-950/20 border border-purple-200/60 dark:border-purple-900/40 space-y-1.5'>
          <h4 className='text-xs font-bold text-purple-800 dark:text-purple-300 flex items-center gap-1.5'>
            <ShieldCheck className='h-4 w-4 text-purple-600 dark:text-purple-400' />
            Tax Harvesting & Exemption Strategy
          </h4>
          <div className='space-y-1'>
            {report.taxHarvesting.map((tip, idx) => (
              <p key={idx} className='text-[11px] text-gray-600 dark:text-gray-300 leading-relaxed'>
                • {tip}
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
