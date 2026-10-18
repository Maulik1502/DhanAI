'use client';

import {
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  RefreshCw,
  Zap,
  ShieldCheck,
  PiggyBank,
  Layers,
  X,
  ArrowUpRight,
  Calendar,
  Target,
} from 'lucide-react';
import { formatINR } from '@/lib/calculators';
import type { CorpusCheckReport } from '@/app/api/corpus/ai-check/route';

type Props = {
  report: CorpusCheckReport;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  remainingChecks?: number;
  limit?: number;
  plan?: string;
  onClose?: () => void;
};

export function AICorpusCheckCard({
  report,
  onRefresh,
  isRefreshing,
  remainingChecks,
  limit = 1,
  plan = 'FREE',
  onClose,
}: Props) {
  const getStatusBadge = (status: CorpusCheckReport['status']) => {
    switch (status) {
      case 'ON_TRACK':
        return { label: 'On Track for Retirement', color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20', icon: CheckCircle2 };
      case 'AHEAD_OF_SCHEDULE':
        return { label: 'Ahead of Schedule', color: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20', icon: TrendingUp };
      case 'NEEDS_STEP_UP':
        return { label: 'Step-Up Recommended', color: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20', icon: AlertTriangle };
      case 'REBALANCING_RECOMMENDED':
        return { label: 'Rebalancing Needed', color: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20', icon: AlertTriangle };
      case 'SAVINGS_DEFICIT':
      default:
        return { label: 'SIP Deficit Warning', color: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20', icon: AlertTriangle };
    }
  };

  const statusBadge = getStatusBadge(report.status);
  const StatusIcon = statusBadge.icon;

  const scoreColor =
    report.healthScore >= 85
      ? 'text-emerald-500'
      : report.healthScore >= 70
      ? 'text-blue-500'
      : report.healthScore >= 50
      ? 'text-amber-500'
      : 'text-rose-500';

  const scoreBg =
    report.healthScore >= 85
      ? 'bg-emerald-500/10 border-emerald-500/20'
      : report.healthScore >= 70
      ? 'bg-blue-500/10 border-blue-500/20'
      : report.healthScore >= 50
      ? 'bg-amber-500/10 border-amber-500/20'
      : 'bg-rose-500/10 border-rose-500/20';

  const checkedDate = new Date(report.checkedAt).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const m = report.financialMetrics;

  return (
    <div className='glass-card border border-indigo-200/60 dark:border-indigo-900/60 shadow-md rounded-2xl overflow-hidden'>
      {/* Header */}
      <div className='bg-gradient-to-r from-indigo-50 via-purple-50 to-violet-50 dark:from-indigo-950/60 dark:via-purple-950/40 dark:to-violet-950/30 p-5 border-b border-indigo-100 dark:border-indigo-900/50'>
        <div className='flex items-start justify-between gap-3'>
          <div className='flex items-center gap-3'>
            {/* Score */}
            <div className={`flex flex-col items-center justify-center h-16 w-16 rounded-2xl border ${scoreBg} shrink-0`}>
              <span className={`text-2xl font-extrabold font-mono ${scoreColor}`}>{report.healthScore}</span>
              <span className='text-[9px] font-bold text-gray-500 uppercase -mt-0.5'>Score</span>
            </div>
            <div>
              <h3 className='text-sm font-bold text-gray-900 dark:text-white flex items-center gap-1.5'>
                <Sparkles className='h-4 w-4 text-indigo-500' />
                AI Wealth Corpus & Retirement Feasibility
              </h3>
              <div className='flex items-center gap-2 mt-1 flex-wrap'>
                <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${statusBadge.color}`}>
                  <StatusIcon className='h-3 w-3' />
                  {statusBadge.label}
                </span>
                <span className='text-[10px] text-gray-400'>Checked {checkedDate}</span>
              </div>
            </div>
          </div>
          <div className='flex items-center gap-1.5 shrink-0'>
            {plan === 'FREE' && (
              <span className='rounded-full bg-indigo-100 dark:bg-indigo-950 px-2 py-0.5 text-[10px] font-bold text-indigo-600 dark:text-indigo-400'>
                {remainingChecks ?? 0}/{limit} left
              </span>
            )}
            {plan !== 'FREE' && (
              <span className='rounded-full bg-violet-100 dark:bg-violet-950 px-2 py-0.5 text-[10px] font-bold text-violet-600 dark:text-violet-400'>
                {plan} Plan
              </span>
            )}
            {onRefresh && (
              <button
                onClick={onRefresh}
                disabled={isRefreshing}
                className='p-1.5 rounded-lg text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 disabled:opacity-50 transition-all'
                title='Refresh analysis'
              >
                <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              </button>
            )}
            {onClose && (
              <button onClick={onClose} className='p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all'>
                <X className='h-4 w-4' />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className='p-5 space-y-5'>
        {/* Executive Summary */}
        <div className='p-4 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-100/60 dark:border-indigo-900/40'>
          <div className='flex items-center gap-1.5 mb-2'>
            <Sparkles className='h-3.5 w-3.5 text-indigo-500' />
            <span className='text-xs font-bold text-indigo-700 dark:text-indigo-300'>Executive Strategy Synthesis</span>
          </div>
          <p className='text-xs text-gray-700 dark:text-gray-300 leading-relaxed'>{report.executiveSummary}</p>
        </div>

        {/* Key Financial Metrics Grid */}
        <div className='grid grid-cols-2 sm:grid-cols-4 gap-3'>
          {[
            { label: 'Target Corpus', value: formatINR(m.targetAmount), sub: `4% SWR: ${formatINR(m.monthlyPassiveIncome4Pct)}/mo`, icon: Target, color: 'text-purple-600 dark:text-purple-400' },
            { label: 'Accumulated', value: formatINR(m.accumulatedCorpus), sub: `${Math.round((m.accumulatedCorpus / m.targetAmount) * 100)}% of target`, icon: PiggyBank, color: 'text-blue-600 dark:text-blue-400' },
            { label: 'Monthly SIP', value: formatINR(m.monthlyInvestment), sub: m.sipDeficitOrSurplus >= 0 ? '✓ On pace' : `${formatINR(Math.abs(m.sipDeficitOrSurplus))}/mo deficit`, icon: ArrowUpRight, color: 'text-emerald-600 dark:text-emerald-400' },
            { label: '20yr Projection', value: formatINR(m.projectedCorpusAt20y), sub: `at ${report.assetAllocation.expectedCagr}% CAGR`, icon: TrendingUp, color: 'text-indigo-600 dark:text-indigo-400' },
          ].map((c) => (
            <div key={c.label} className='glass-card p-3 rounded-xl border border-gray-100 dark:border-gray-800 space-y-1'>
              <div className='flex items-center gap-1'>
                <c.icon className={`h-3.5 w-3.5 ${c.color}`} />
                <span className='text-[10px] font-semibold text-gray-500 uppercase'>{c.label}</span>
              </div>
              <p className={`font-mono font-extrabold text-sm ${c.color}`}>{c.value}</p>
              <span className='text-[10px] text-gray-400 block'>{c.sub}</span>
            </div>
          ))}
        </div>

        {/* Projection Horizons */}
        {report.projections && Object.keys(report.projections).length > 0 && (
          <div className='space-y-2'>
            <h4 className='text-xs font-bold text-gray-700 dark:text-gray-300 flex items-center gap-1.5'>
              <Calendar className='h-3.5 w-3.5 text-blue-500' /> Compound Growth Horizons
            </h4>
            <div className='grid grid-cols-3 sm:grid-cols-5 gap-2'>
              {Object.entries(report.projections).map(([yr, val]) => (
                <div key={yr} className='text-center p-2.5 rounded-xl bg-blue-50/40 dark:bg-blue-950/20 border border-blue-100/60 dark:border-blue-900/40'>
                  <span className='text-[10px] font-extrabold text-blue-600 dark:text-blue-400 uppercase'>{yr}Y</span>
                  <p className='font-mono font-bold text-xs text-gray-900 dark:text-white mt-0.5'>{formatINR(val)}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Step-Up Impact Card */}
        <div className='p-4 rounded-xl bg-violet-50/60 dark:bg-violet-950/30 border border-violet-200/60 dark:border-violet-900/40'>
          <div className='flex items-center gap-1.5 mb-2'>
            <Zap className='h-3.5 w-3.5 text-violet-500' />
            <span className='text-xs font-bold text-violet-700 dark:text-violet-300'>
              10% Annual Step-Up Compounding Power
            </span>
          </div>
          <p className='text-xs text-gray-600 dark:text-gray-400 leading-relaxed'>{report.stepUpImpact.description}</p>
          <div className='flex gap-4 mt-2'>
            <div>
              <span className='text-[10px] text-gray-400'>Extra Corpus</span>
              <p className='font-mono font-bold text-sm text-violet-700 dark:text-violet-300'>+{formatINR(report.stepUpImpact.extraCorpusGenerated)}</p>
            </div>
            <div>
              <span className='text-[10px] text-gray-400'>Years Saved</span>
              <p className='font-mono font-bold text-sm text-violet-700 dark:text-violet-300'>~{report.stepUpImpact.yearsSaved}yr</p>
            </div>
          </div>
        </div>

        {/* Recommendations */}
        <div className='space-y-2'>
          <h4 className='text-xs font-bold text-gray-700 dark:text-gray-300 flex items-center gap-1.5'>
            <ShieldCheck className='h-3.5 w-3.5 text-emerald-500' /> Strategic Recommendations
          </h4>
          <div className='space-y-1.5'>
            {report.recommendations.map((rec, i) => (
              <div key={i} className='flex items-start gap-2 text-[11px] text-gray-600 dark:text-gray-400 leading-relaxed'>
                <span className='text-emerald-500 font-bold shrink-0 mt-0.5'>→</span>
                <span>{rec}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Priority Actions */}
        <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
          {report.priorityActions.map((action, i) => (
            <div
              key={i}
              className={`p-3.5 rounded-xl border space-y-1.5 ${
                action.priority === 'HIGH'
                  ? 'border-rose-200/60 dark:border-rose-900/40 bg-rose-50/30 dark:bg-rose-950/20'
                  : action.priority === 'MEDIUM'
                  ? 'border-amber-200/60 dark:border-amber-900/40 bg-amber-50/30 dark:bg-amber-950/20'
                  : 'border-gray-200/60 dark:border-gray-800 bg-gray-50/30 dark:bg-gray-900/20'
              }`}
            >
              <div className='flex items-center justify-between'>
                <span className='text-xs font-bold text-gray-900 dark:text-white'>{action.title}</span>
                <span
                  className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                    action.priority === 'HIGH'
                      ? 'bg-rose-500/10 text-rose-600'
                      : action.priority === 'MEDIUM'
                      ? 'bg-amber-500/10 text-amber-600'
                      : 'bg-gray-200/60 text-gray-500'
                  }`}
                >
                  {action.priority}
                </span>
              </div>
              <p className='text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed'>{action.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
