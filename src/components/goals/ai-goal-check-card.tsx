'use client';

import {
  Target,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  Clock,
  RefreshCw,
  Zap,
  ArrowRight,
  ShieldCheck,
  Calendar,
  Layers,
  ChevronRight,
  Wallet,
  X,
} from 'lucide-react';
import { formatINR } from '@/lib/calculators';
import type { GoalCheckReport } from '@/app/api/goals/ai-check/route';

type Props = {
  report: GoalCheckReport;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  remainingChecks?: number;
  limit?: number;
  plan?: string;
  onClose?: () => void;
};

export function AIGoalCheckCard({
  report,
  onRefresh,
  isRefreshing,
  remainingChecks,
  limit = 2,
  plan = 'FREE',
  onClose,
}: Props) {
  const getStatusBadge = (status: GoalCheckReport['status']) => {
    switch (status) {
      case 'ON_TRACK':
        return {
          label: 'On Track & Balanced',
          color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
          icon: CheckCircle2,
        };
      case 'SIP_SURPLUS_AVAILABLE':
        return {
          label: 'Surplus Cashflow Available',
          color: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
          icon: TrendingUp,
        };
      case 'NEEDS_REBALANCING':
        return {
          label: 'Timeline Rebalancing Recommended',
          color: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
          icon: AlertTriangle,
        };
      case 'SIP_DEFICIT_WARNING':
      default:
        return {
          label: 'SIP Deficit Warning',
          color: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
          icon: AlertTriangle,
        };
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
      ? 'border-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-950/20'
      : report.healthScore >= 70
      ? 'border-blue-500/30 bg-blue-50/40 dark:bg-blue-950/20'
      : report.healthScore >= 50
      ? 'border-amber-500/30 bg-amber-50/40 dark:bg-amber-950/20'
      : 'border-rose-500/30 bg-rose-50/40 dark:bg-rose-950/20';

  return (
    <div className='rounded-2xl border border-blue-200/70 dark:border-blue-900/60 bg-gradient-to-b from-blue-50/40 via-white to-transparent dark:from-blue-950/20 dark:via-gray-900/80 dark:to-gray-900 p-5 sm:p-6 shadow-sm space-y-6 animate-in fade-in duration-200'>
      {/* Header Banner */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-gray-200/80 dark:border-gray-800'>
        <div className='flex items-start sm:items-center gap-3.5'>
          <div className={`p-3 rounded-2xl border ${scoreBg} flex flex-col items-center justify-center shrink-0 min-w-[70px]`}>
            <span className={`text-2xl sm:text-3xl font-black ${scoreColor} leading-none tracking-tight`}>
              {report.healthScore}
            </span>
            <span className='text-[10px] font-bold text-gray-500 uppercase tracking-wider mt-1'>
              Score / 100
            </span>
          </div>

          <div>
            <div className='flex items-center gap-2 flex-wrap'>
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border ${statusBadge.color}`}>
                <StatusIcon className='h-3.5 w-3.5' />
                <span>{statusBadge.label}</span>
              </span>
              <span className='text-[11px] text-gray-500 dark:text-gray-400 flex items-center gap-1'>
                <Clock className='h-3 w-3' />
                Checked {new Date(report.checkedAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
              </span>
            </div>
            <h3 className='text-base sm:text-lg font-bold text-gray-900 dark:text-white mt-1'>
              AI Goal SIP & Cashflow Feasibility Report
            </h3>
          </div>
        </div>

        <div className='flex items-center gap-2 self-start sm:self-center'>
          {typeof remainingChecks === 'number' && (
            <span className='text-[11px] font-semibold text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 px-2.5 py-1 rounded-lg'>
              {remainingChecks > 0 ? `${remainingChecks}/${limit} checks left` : 'Monthly limit reached'}
            </span>
          )}
          {onRefresh && (
            <button
              onClick={onRefresh}
              disabled={isRefreshing || (remainingChecks === 0 && plan === 'FREE')}
              className='inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-1.5 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 shadow-xs transition-all disabled:opacity-50'
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
              <span>{isRefreshing ? 'Analyzing...' : 'Refresh'}</span>
            </button>
          )}
          {onClose && (
            <button
              onClick={onClose}
              className='p-1.5 rounded-xl text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all'
              title='Dismiss Report'
            >
              <X className='h-4 w-4' />
            </button>
          )}
        </div>
      </div>

      {/* Executive Summary */}
      <div className='p-4 rounded-xl bg-blue-500/5 dark:bg-blue-500/10 border border-blue-500/20'>
        <div className='flex items-center gap-2 mb-1.5 text-blue-700 dark:text-blue-300 font-bold text-xs'>
          <Sparkles className='h-4 w-4' />
          <span>Executive Strategy Synthesis</span>
        </div>
        <p className='text-xs sm:text-sm text-gray-700 dark:text-gray-300 leading-relaxed'>
          {report.executiveSummary}
        </p>
      </div>

      {/* Cashflow & SIP Allocation Summary */}
      <div className='grid grid-cols-2 sm:grid-cols-4 gap-3'>
        <div className='p-3.5 rounded-xl bg-white/80 dark:bg-gray-900/60 border border-gray-200/80 dark:border-gray-800'>
          <span className='text-[10px] text-gray-400 uppercase font-semibold'>Monthly Income</span>
          <p className='text-base sm:text-lg font-bold text-gray-900 dark:text-white mt-0.5'>
            {formatINR(report.financialSummary.monthlyIncome)}
          </p>
          <span className='text-[10px] text-gray-500'>Base active credits</span>
        </div>

        <div className='p-3.5 rounded-xl bg-white/80 dark:bg-gray-900/60 border border-gray-200/80 dark:border-gray-800'>
          <span className='text-[10px] text-gray-400 uppercase font-semibold'>Living Expenses + EMIs</span>
          <p className='text-base sm:text-lg font-bold text-gray-900 dark:text-white mt-0.5'>
            {formatINR(report.financialSummary.monthlyExpenses)}
          </p>
          <span className='text-[10px] text-gray-500'>Monthly outgo</span>
        </div>

        <div className='p-3.5 rounded-xl bg-emerald-50/40 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40'>
          <span className='text-[10px] text-emerald-600 dark:text-emerald-400 uppercase font-bold'>Committed SIPs</span>
          <p className='text-base sm:text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-0.5'>
            {formatINR(report.financialSummary.totalCommittedSIP)}
          </p>
          <span className='text-[10px] text-emerald-700 dark:text-emerald-300'>
            {report.financialSummary.sipCommitmentPct}% of surplus
          </span>
        </div>

        <div className='p-3.5 rounded-xl bg-blue-50/40 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/40'>
          <span className='text-[10px] text-blue-600 dark:text-blue-400 uppercase font-bold'>Free Cash Buffer</span>
          <p className='text-base sm:text-lg font-bold text-blue-600 dark:text-blue-400 mt-0.5'>
            {formatINR(report.financialSummary.surplusRemaining)}
          </p>
          <span className='text-[10px] text-blue-700 dark:text-blue-300'>Unallocated monthly cash</span>
        </div>
      </div>

      {/* Individual Goals Feasibility Breakdown */}
      <div className='space-y-3'>
        <h4 className='text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5'>
          <Target className='h-3.5 w-3.5 text-blue-500' />
          <span>Goal Feasibility & Timeline Analysis</span>
        </h4>

        <div className='space-y-2.5'>
          {report.goalsAnalysis.map((g) => {
            const badgeClass =
              g.feasibility === 'COMPLETED'
                ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                : g.feasibility === 'FEASIBLE'
                ? 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300'
                : g.feasibility === 'AGGRESSIVE'
                ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
                : 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300';

            return (
              <div
                key={g.id}
                className='p-4 rounded-xl border border-gray-200/80 dark:border-gray-800 bg-white/70 dark:bg-gray-900/60 space-y-2.5'
              >
                <div className='flex items-center justify-between gap-2 flex-wrap'>
                  <div className='flex items-center gap-2'>
                    <span className='text-xl'>{g.emoji}</span>
                    <div>
                      <h5 className='text-xs sm:text-sm font-bold text-gray-900 dark:text-white'>
                        {g.name}
                      </h5>
                      <span className='text-[11px] text-gray-400'>
                        {g.monthsLeft} months left • {g.instrument}
                      </span>
                    </div>
                  </div>

                  <div className='flex items-center gap-2'>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${badgeClass}`}>
                      {g.feasibility.replace('_', ' ')}
                    </span>
                    <span className='text-xs font-mono font-bold text-gray-900 dark:text-white'>
                      {formatINR(g.monthlySIP)}/mo
                    </span>
                  </div>
                </div>

                <div className='space-y-1'>
                  <div className='flex items-center justify-between text-[11px] text-gray-500'>
                    <span>Saved: {formatINR(g.currentAmount)} of {formatINR(g.targetAmount)}</span>
                    <span className='font-bold text-gray-900 dark:text-white'>{g.progressPct}%</span>
                  </div>
                  <div className='h-1.5 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden'>
                    <div
                      className='h-full bg-blue-600 rounded-full transition-all'
                      style={{ width: `${g.progressPct}%` }}
                    />
                  </div>
                </div>

                <div className='p-2.5 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800 text-[11px] text-gray-600 dark:text-gray-300'>
                  <span className='font-bold text-gray-900 dark:text-white'>AI Guidance: </span>
                  {g.suggestedAction}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 10% Step-Up SIP Advantage Card */}
      <div className='p-4 rounded-xl border border-purple-200/60 dark:border-purple-900/60 bg-purple-50/40 dark:bg-purple-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3'>
        <div className='space-y-1'>
          <div className='flex items-center gap-2 text-xs font-bold text-purple-700 dark:text-purple-300'>
            <Zap className='h-4 w-4' />
            <span>Recommended: 10% Annual Step-Up SIP Accelerator</span>
          </div>
          <p className='text-xs text-gray-600 dark:text-gray-300'>
            {report.stepUpStrategy.description}
          </p>
        </div>
        <div className='text-right shrink-0 bg-white/80 dark:bg-gray-900/60 p-2.5 rounded-xl border border-purple-200/40'>
          <span className='text-[10px] text-gray-400 block font-semibold'>Estimated Acceleration</span>
          <span className='text-base font-extrabold text-purple-600 dark:text-purple-400'>
            ~{report.stepUpStrategy.yearsSavedEstimate} Years Faster
          </span>
        </div>
      </div>

      {/* Priority Action Checklist */}
      <div className='space-y-2'>
        <h4 className='text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5'>
          <CheckCircle2 className='h-3.5 w-3.5 text-emerald-500' />
          <span>Priority Next Steps</span>
        </h4>
        <div className='grid grid-cols-1 sm:grid-cols-2 gap-2.5'>
          {report.priorityActions.map((action, idx) => (
            <div
              key={idx}
              className='p-3.5 rounded-xl border border-gray-200/80 dark:border-gray-800 bg-white/70 dark:bg-gray-900/60 space-y-1'
            >
              <div className='flex items-center justify-between'>
                <span className='text-xs font-bold text-gray-900 dark:text-white'>
                  {action.title}
                </span>
                <span
                  className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md ${
                    action.priority === 'HIGH'
                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                      : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                  }`}
                >
                  {action.priority}
                </span>
              </div>
              <p className='text-xs text-gray-600 dark:text-gray-400'>{action.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
