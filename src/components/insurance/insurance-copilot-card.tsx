'use client';

import {
  ShieldCheck,
  ShieldAlert,
  HeartPulse,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  TrendingDown,
  Clock,
  RefreshCw,
  Info,
  Award,
  DollarSign,
  FileText,
  Activity,
  ChevronRight,
  Coins,
  Lock,
} from 'lucide-react';
import { formatINR } from '@/lib/calculators';
import type { InsuranceCopilotReport } from '@/app/api/insurance/copilot/route';
import { useCredits } from '@/hooks/useCredits';

type Props = {
  report: InsuranceCopilotReport;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  remainingChecks?: number;
  limit?: number;
  plan?: string;
};

export function InsuranceCopilotCard({
  report,
  onRefresh,
  isRefreshing,
  remainingChecks,
  limit,
  plan,
}: Props) {
  const { credits } = useCredits();
  const isCreditExhausted = credits !== null && credits.balance === 0;
  const getStatusBadge = (status: InsuranceCopilotReport['status']) => {
    switch (status) {
      case 'OPTIMAL':
        return {
          label: 'Optimal Protection',
          color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
          icon: ShieldCheck,
        };
      case 'ADEQUATELY_COVERED':
        return {
          label: 'Adequately Covered',
          color: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
          icon: CheckCircle2,
        };
      case 'PARTIALLY_PROTECTED':
        return {
          label: 'Partially Protected',
          color: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
          icon: AlertTriangle,
        };
      case 'CRITICAL_GAP':
      default:
        return {
          label: 'Critical Coverage Gap',
          color: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
          icon: ShieldAlert,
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
                Analyzed {new Date(report.checkedAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
              </span>
            </div>
            <h3 className='text-base sm:text-lg font-bold text-gray-900 dark:text-white mt-1'>
              AI Protection Co-pilot Diagnostic Report
            </h3>
          </div>
        </div>

        {onRefresh && (
          <div className='flex items-center gap-2 self-start sm:self-center flex-wrap sm:flex-nowrap'>
            {credits ? (
              <span
                className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-lg border ${
                  isCreditExhausted
                    ? 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400'
                    : 'bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-800/40 text-purple-700 dark:text-purple-300'
                }`}
                title='Each diagnostic analysis costs 1 AI credit'
              >
                <Coins className={`h-3 w-3 ${isCreditExhausted ? 'text-rose-500' : 'text-purple-500'}`} />
                <span>
                  {isCreditExhausted
                    ? '0 Credits Left'
                    : `Cost: 1 Credit • ${credits.balance} Available`}
                </span>
              </span>
            ) : typeof remainingChecks === 'number' && limit ? (
              <span className='text-[11px] font-semibold text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 px-2.5 py-1 rounded-lg'>
                {remainingChecks > 0 ? `${remainingChecks}/${limit} checks left` : 'Monthly limit reached'}
              </span>
            ) : null}

            <button
              onClick={onRefresh}
              disabled={isRefreshing || isCreditExhausted || (remainingChecks === 0 && plan === 'FREE')}
              className='inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-1.5 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 shadow-xs transition-all disabled:opacity-40 disabled:cursor-not-allowed'
              title={isCreditExhausted ? 'AI credits exhausted. Allowance refreshes on 1st of month.' : 'Run Diagnostic Check'}
            >
              {isCreditExhausted ? (
                <Lock className='h-3.5 w-3.5 text-rose-500' />
              ) : (
                <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
              )}
              <span>{isRefreshing ? 'Analyzing...' : isCreditExhausted ? 'Credits Locked' : 'Refresh'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Executive Summary */}
      <div className='p-4 rounded-xl bg-blue-500/5 dark:bg-blue-500/10 border border-blue-500/20'>
        <div className='flex items-center gap-2 mb-1.5 text-blue-700 dark:text-blue-300 font-bold text-xs'>
          <Sparkles className='h-4 w-4' />
          <span>Executive Actuarial Diagnosis</span>
        </div>
        <p className='text-xs sm:text-sm text-gray-700 dark:text-gray-300 leading-relaxed'>
          {report.executiveSummary}
        </p>
      </div>

      {/* Dual Coverage Breakdown: Term Life & Health Insurance */}
      <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
        {/* Term Life Analysis Card */}
        <div className='p-4 rounded-xl border border-gray-200/80 dark:border-gray-800 bg-white/70 dark:bg-gray-900/60 space-y-3'>
          <div className='flex items-center justify-between'>
            <div className='flex items-center gap-2'>
              <div className='p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'>
                <ShieldCheck className='h-4 w-4' />
              </div>
              <h4 className='text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider'>
                Term Life Protection
              </h4>
            </div>
            <span
              className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                report.termAnalysis.gap === 0
                  ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
              }`}
            >
              {report.termAnalysis.gap === 0 ? 'Fully Covered' : `Gap: ${formatINR(report.termAnalysis.gap)}`}
            </span>
          </div>

          <div className='grid grid-cols-2 gap-2 pt-1 border-t border-gray-100 dark:border-gray-800 text-xs'>
            <div>
              <p className='text-[10px] text-gray-400 uppercase font-semibold'>Recommended Cover</p>
              <p className='font-bold text-gray-900 dark:text-white text-sm'>
                {formatINR(report.termAnalysis.recommendedCover)}
              </p>
              <p className='text-[10px] text-gray-500 line-clamp-1'>{report.termAnalysis.multiplierText}</p>
            </div>
            <div>
              <p className='text-[10px] text-gray-400 uppercase font-semibold'>Active Cover</p>
              <p className='font-bold text-gray-900 dark:text-white text-sm'>
                {formatINR(report.termAnalysis.activeCover)}
              </p>
              <p className='text-[10px] text-gray-500'>
                {report.termAnalysis.activeCover > 0 ? 'Active user policy' : 'No active term cover'}
              </p>
            </div>
          </div>

          <div className='p-2.5 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800 text-[11px] text-gray-600 dark:text-gray-300'>
            <span className='font-bold text-gray-900 dark:text-white'>Recommendation: </span>
            {report.termAnalysis.suggestedAction}
            {report.termAnalysis.estimatedAnnualPremium > 0 && (
              <span className='block text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5'>
                Est. Premium: ~{formatINR(report.termAnalysis.estimatedAnnualPremium)}/year (pure vanilla plan)
              </span>
            )}
          </div>
        </div>

        {/* Health Insurance Analysis Card */}
        <div className='p-4 rounded-xl border border-gray-200/80 dark:border-gray-800 bg-white/70 dark:bg-gray-900/60 space-y-3'>
          <div className='flex items-center justify-between'>
            <div className='flex items-center gap-2'>
              <div className='p-1.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400'>
                <HeartPulse className='h-4 w-4' />
              </div>
              <h4 className='text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider'>
                Dual-Layer Health Buffer
              </h4>
            </div>
            <span
              className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                report.healthAnalysis.gap === 0
                  ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                  : 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
              }`}
            >
              {report.healthAnalysis.gap === 0 ? 'Optimal Buffer' : `Gap: ${formatINR(report.healthAnalysis.gap)}`}
            </span>
          </div>

          <div className='grid grid-cols-2 gap-2 pt-1 border-t border-gray-100 dark:border-gray-800 text-xs'>
            <div>
              <p className='text-[10px] text-gray-400 uppercase font-semibold'>Recommended Dual Cover</p>
              <p className='font-bold text-gray-900 dark:text-white text-sm'>
                {formatINR(report.healthAnalysis.totalRecommended)}
              </p>
              <p className='text-[10px] text-gray-500'>
                {formatINR(report.healthAnalysis.recommendedBase)} Base + {formatINR(report.healthAnalysis.recommendedSuperTopUp)} Top-Up
              </p>
            </div>
            <div>
              <p className='text-[10px] text-gray-400 uppercase font-semibold'>Active Cover</p>
              <p className='font-bold text-gray-900 dark:text-white text-sm'>
                {formatINR(report.healthAnalysis.activeCover)}
              </p>
              <p className='text-[10px] text-gray-500'>
                {report.healthAnalysis.activeCover > 0 ? 'Active user health policy' : 'No personal health cover'}
              </p>
            </div>
          </div>

          <div className='p-2.5 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800 text-[11px] text-gray-600 dark:text-gray-300'>
            <span className='font-bold text-gray-900 dark:text-white'>Dual-Layer Strategy: </span>
            {report.healthAnalysis.suggestedAction}
            {report.healthAnalysis.isMetro && (
              <span className='block text-blue-600 dark:text-blue-400 font-semibold mt-0.5'>
                Adjusted for Tier-1 Metro Hospitalization Inflation
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Identified Protection Vulnerabilities / Risks */}
      {report.risksIdentified.length > 0 && (
        <div className='space-y-2'>
          <h4 className='text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5'>
            <AlertTriangle className='h-3.5 w-3.5 text-amber-500' />
            <span>Identified Protection Vulnerabilities</span>
          </h4>
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-2.5'>
            {report.risksIdentified.map((risk, idx) => (
              <div
                key={idx}
                className='p-3 rounded-xl bg-amber-500/5 dark:bg-amber-500/10 border border-amber-500/20 text-xs text-gray-700 dark:text-gray-300 flex items-start gap-2 leading-relaxed'
              >
                <div className='h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0 mt-1.5' />
                <span>{risk}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actionable Priority Checklist */}
      <div className='space-y-2.5'>
        <h4 className='text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5'>
          <Activity className='h-3.5 w-3.5 text-blue-500' />
          <span>Priority Protection Action Plan</span>
        </h4>
        <div className='space-y-2'>
          {report.priorityActions.map((action, idx) => {
            const priorityBadge =
              action.priority === 'CRITICAL'
                ? 'bg-rose-500/10 text-rose-600 border-rose-500/20'
                : action.priority === 'HIGH'
                ? 'bg-amber-500/10 text-amber-600 border-amber-500/20'
                : 'bg-blue-500/10 text-blue-600 border-blue-500/20';

            return (
              <div
                key={idx}
                className='p-3.5 rounded-xl border border-gray-200/80 dark:border-gray-800 bg-white/70 dark:bg-gray-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3'
              >
                <div className='space-y-1'>
                  <div className='flex items-center gap-2'>
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-black border ${priorityBadge}`}>
                      {action.priority}
                    </span>
                    <span className='font-bold text-gray-900 dark:text-white text-xs sm:text-sm'>
                      {action.title}
                    </span>
                  </div>
                  <p className='text-xs text-gray-600 dark:text-gray-400'>{action.description}</p>
                </div>

                <div className='text-right shrink-0'>
                  <span className='text-xs font-bold text-emerald-600 dark:text-emerald-400 block'>
                    {action.estimatedCost}
                  </span>
                  <span className='text-[10px] text-gray-400'>Estimated cost</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Section 80D & 80C Tax-Saving Tips */}
      <div className='p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-500/10 space-y-2'>
        <div className='flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-300'>
          <DollarSign className='h-4 w-4 text-emerald-600' />
          <span>Tax Optimization & Deductions (Section 80D & 80C)</span>
        </div>
        <div className='space-y-1.5'>
          {report.taxOptimization.map((tip, idx) => (
            <p key={idx} className='text-xs text-gray-700 dark:text-gray-300 leading-relaxed flex items-start gap-2'>
              <span className='text-emerald-600 font-bold'>•</span>
              <span>{tip}</span>
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}
