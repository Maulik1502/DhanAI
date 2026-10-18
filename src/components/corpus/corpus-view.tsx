'use client';

import { useState, useEffect } from 'react';
import {
  PiggyBank,
  TrendingUp,
  Sparkles,
  Layers,
  PieChart,
  Calendar,
  Zap,
  Brain,
  Loader2,
  AlertCircle,
  X,
} from 'lucide-react';
import { formatINR } from '@/lib/calculators';
import { StatCard } from '@/components/shared/stat-card';
import { AICorpusCheckCard } from '@/components/corpus/ai-corpus-check-card';
import type { CorpusCheckReport } from '@/app/api/corpus/ai-check/route';

type Props = {
  corpus: {
    currentValue: number;
    monthlyInvestment: number;
    targetAmount: number;
    expectedReturn: number;
  };
  projections: Record<string, number>;
  allocation: { equity: number; debt: number; gold: number; expectedReturn: number };
  riskLevel: string;
};

export function CorpusView({ corpus, projections, allocation, riskLevel }: Props) {
  // AI Advisor state
  const [aiReport, setAiReport] = useState<CorpusCheckReport | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [remainingChecks, setRemainingChecks] = useState<number>(1);
  const [monthlyLimit, setMonthlyLimit] = useState(1);
  const [userPlan, setUserPlan] = useState('FREE');
  const [resetAt, setResetAt] = useState(0);
  const [showError, setShowError] = useState('');
  const [limitModal, setLimitModal] = useState(false);

  // Load cached report on mount
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/corpus/ai-check');
        if (res.ok) {
          const d = await res.json();
          if (d.data?.report) setAiReport(d.data.report);
          if (d.data?.remaining != null) setRemainingChecks(d.data.remaining);
          if (d.data?.limit) setMonthlyLimit(d.data.limit);
          if (d.data?.plan) setUserPlan(d.data.plan);
          if (d.data?.resetAt) setResetAt(d.data.resetAt);
        }
      } catch {}
    })();
  }, []);

  const handleRunCorpusCheck = async () => {
    if (remainingChecks === 0 && userPlan === 'FREE') {
      setLimitModal(true);
      return;
    }
    setIsChecking(true);
    setShowError('');
    try {
      const res = await fetch('/api/corpus/ai-check', { method: 'POST' });
      if (res.status === 429) {
        const d = await res.json();
        setRemainingChecks(0);
        if (d.resetAt) setResetAt(d.resetAt);
        setLimitModal(true);
        setIsChecking(false);
        return;
      }
      if (res.ok) {
        const d = await res.json();
        if (d.data?.report) setAiReport(d.data.report);
        if (d.data?.remaining != null) setRemainingChecks(d.data.remaining);
        if (d.data?.limit) setMonthlyLimit(d.data.limit);
        if (d.data?.plan) setUserPlan(d.data.plan);
      } else {
        setShowError('AI analysis failed. Please try again.');
      }
    } catch {
      setShowError('Network error. Please try again.');
    }
    setIsChecking(false);
  };

  const daysUntilReset = resetAt > 0 ? Math.max(1, Math.ceil((resetAt - Date.now()) / (1000 * 60 * 60 * 24))) : 30;

  return (
    <div className='space-y-6 pb-8'>
      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
        <div>
          <h1 className='text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight'>Wealth Corpus Builder</h1>
          <p className='text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1 flex items-center gap-1.5'>
            <Sparkles className='h-3.5 w-3.5 text-blue-500' />
            Long-term retirement & passive income corpus engine (4% Safe Withdrawal Rule)
          </p>
        </div>
        <div className='flex items-center gap-2.5 flex-nowrap shrink-0'>
          <a
            href='#projections'
            className='inline-flex items-center gap-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 px-4 py-2.5 text-xs font-semibold hover:bg-gray-200 dark:hover:bg-gray-700 transition-all'
          >
            <Zap className='h-3.5 w-3.5' />
            <span>Passive Income Horizons</span>
          </a>
          <button
            onClick={handleRunCorpusCheck}
            disabled={isChecking}
            className='inline-flex items-center gap-2 rounded-xl bg-dhan-gradient px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-indigo-500/20 hover:opacity-95 transition-all disabled:opacity-60 disabled:cursor-not-allowed'
          >
            {isChecking ? (
              <Loader2 className='h-3.5 w-3.5 animate-spin' />
            ) : (
              <Brain className='h-3.5 w-3.5' />
            )}
            <span>{isChecking ? 'Analyzing...' : 'AI Corpus Advisor'}</span>
            {userPlan === 'FREE' && (
              <span className='rounded-full bg-white/20 px-1.5 py-0.5 text-[9px] font-bold'>
                {remainingChecks}/{monthlyLimit}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Error Banner */}
      {showError && (
        <div className='p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 text-xs font-medium flex items-center justify-between'>
          <div className='flex items-center gap-2'>
            <AlertCircle className='h-4 w-4' />
            {showError}
          </div>
          <button onClick={() => setShowError('')}>
            <X className='h-3.5 w-3.5' />
          </button>
        </div>
      )}

      {/* Limit Modal */}
      {limitModal && (
        <div className='glass-card p-5 border border-amber-200/60 dark:border-amber-900/60 rounded-2xl bg-amber-50/30 dark:bg-amber-950/20 space-y-3'>
          <div className='flex items-center justify-between'>
            <div className='flex items-center gap-2'>
              <AlertCircle className='h-5 w-5 text-amber-500' />
              <h3 className='text-sm font-bold text-gray-900 dark:text-white'>Monthly Limit Reached</h3>
            </div>
            <button onClick={() => setLimitModal(false)} className='p-1 rounded-lg text-gray-400 hover:text-gray-600'>
              <X className='h-4 w-4' />
            </button>
          </div>
          <p className='text-xs text-gray-600 dark:text-gray-400'>
            Free accounts are allowed <strong>1 AI Corpus analysis per month</strong>. Your quota resets in <strong>{daysUntilReset} days</strong>.
            Upgrade to Pro for unlimited checks.
          </p>
        </div>
      )}

      {/* Stat Cards */}
      <div className='grid grid-cols-1 gap-4 md:grid-cols-3'>
        <StatCard label='Accumulated Corpus' value={formatINR(corpus.currentValue)} tone='blue' icon={PiggyBank} helper='Current wealth base' />
        <StatCard label='Monthly Allocation' value={formatINR(corpus.monthlyInvestment)} tone='green' icon={TrendingUp} helper='Automated monthly discipline' />
        <StatCard label='Target Retirement Corpus' value={formatINR(corpus.targetAmount)} tone='purple' icon={Layers} helper={`4% Rule: ${formatINR(Math.round(corpus.targetAmount * 0.04 / 12))}/mo passive`} />
      </div>

      {/* AI Report Card (Inline) */}
      {aiReport && (
        <AICorpusCheckCard
          report={aiReport}
          onRefresh={handleRunCorpusCheck}
          isRefreshing={isChecking}
          remainingChecks={remainingChecks}
          limit={monthlyLimit}
          plan={userPlan}
          onClose={() => setAiReport(null)}
        />
      )}

      {/* Projection Milestone Cards */}
      <div id='projections' className='glass-card p-6 border border-gray-200/80 dark:border-gray-800/80 space-y-5'>
        <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-gray-100 dark:border-gray-800 pb-4'>
          <div>
            <h2 className='text-base font-bold text-gray-900 dark:text-white flex items-center gap-2'>
              <Calendar className='h-4 w-4 text-blue-600' />
              Compound Projection Horizons
            </h2>
            <p className='text-xs text-gray-500 mt-0.5'>Projected wealth path assuming {allocation.expectedReturn}% annualized returns ({riskLevel.toLowerCase()} risk profile)</p>
          </div>
          <span className='rounded-full bg-blue-100 dark:bg-blue-950 px-3 py-1 text-xs font-bold text-blue-700 dark:text-blue-300'>
            {allocation.expectedReturn}% Expected CAGR
          </span>
        </div>

        <div className='grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5'>
          {Object.entries(projections).map(([year, val]) => (
            <div key={year} className='glass-card p-4 text-center space-y-1.5 border border-blue-100 dark:border-blue-900/40 bg-blue-50/30 dark:bg-blue-950/20 hover:border-blue-300 transition-all'>
              <span className='text-[11px] font-extrabold uppercase text-blue-600 dark:text-blue-400'>{year} Years Horizon</span>
              <p className='font-mono font-extrabold text-gray-900 dark:text-white text-base sm:text-lg tracking-tight'>
                {formatINR(val)}
              </p>
              <span className='text-[10px] text-gray-400 block'>Compound Valuation</span>
            </div>
          ))}
        </div>
      </div>

      {/* Risk Asset Allocation */}
      <div className='glass-card p-6 border border-gray-200/80 dark:border-gray-800/80 space-y-4'>
        <h3 className='text-base font-bold text-gray-900 dark:text-white flex items-center gap-2'>
          <PieChart className='h-4 w-4 text-indigo-600' />
          Target Asset Allocation ({riskLevel} Profile)
        </h3>
        <div className='grid grid-cols-1 sm:grid-cols-3 gap-4'>
          <div className='p-4 rounded-xl bg-blue-50/60 dark:bg-blue-950/40 border border-blue-200/60 dark:border-blue-900/40 space-y-1'>
            <span className='text-xs text-blue-700 dark:text-blue-300 font-medium'>Equity Index Funds</span>
            <p className='font-mono text-2xl font-bold text-blue-900 dark:text-blue-100'>{Math.round(allocation.equity * 100)}%</p>
            <p className='text-[11px] text-gray-500'>Nifty 50 & Next 50 Index</p>
          </div>
          <div className='p-4 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-900/40 space-y-1'>
            <span className='text-xs text-emerald-700 dark:text-emerald-300 font-medium'>Debt & Bonds</span>
            <p className='font-mono text-2xl font-bold text-emerald-900 dark:text-emerald-100'>{Math.round(allocation.debt * 100)}%</p>
            <p className='text-[11px] text-gray-500'>Short Term Debt & G-Secs</p>
          </div>
          <div className='p-4 rounded-xl bg-amber-50/60 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-900/40 space-y-1'>
            <span className='text-xs text-amber-700 dark:text-amber-300 font-medium'>Gold & Sovereign Gold Bonds</span>
            <p className='font-mono text-2xl font-bold text-amber-900 dark:text-amber-100'>{Math.round(allocation.gold * 100)}%</p>
            <p className='text-[11px] text-gray-500'>SGBs & Gold ETFs</p>
          </div>
        </div>
      </div>
    </div>
  );
}
