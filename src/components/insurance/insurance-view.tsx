'use client';

import { useState, useEffect } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  HeartPulse,
  Sparkles,
  ExternalLink,
  Plus,
  TrendingDown,
  CheckCircle2,
  Calendar,
  Layers,
  ArrowRight,
  Info,
  Check,
  Loader2,
  X,
  Clock,
  Award,
  Zap,
} from 'lucide-react';
import Link from 'next/link';
import { formatINR } from '@/lib/calculators';
import { type InsuranceDeal } from '@/lib/market/insurance-deals';
import { StatCard } from '@/components/shared/stat-card';
import { InsuranceCopilotCard } from '@/components/insurance/insurance-copilot-card';
import type { InsuranceCopilotReport } from '@/app/api/insurance/copilot/route';
import { useCredits } from '@/hooks/useCredits';
import { CreditExhaustedModal } from '@/components/shared/credit-exhausted-modal';

type Props = {
  insurance: any[];
  insuranceDeals: InsuranceDeal[];
  recommendation: {
    termCover: number;
    healthCover: number;
    estimatedTermPremium: number;
    estimatedHealthPremium: number;
    termMultiplierText: string;
    healthRationaleText: string;
  };
  metrics: {
    annualIncome: number;
    annualExpenses: number;
    totalEmi: number;
    dependentsCount: number;
  };
};

export function InsuranceProtectionView({
  insurance: initialInsurance,
  insuranceDeals,
  recommendation,
  metrics,
}: Props) {
  const [insuranceList, setInsuranceList] = useState(initialInsurance);
  const [dealFilter, setDealFilter] = useState<'ALL' | 'TERM' | 'HEALTH'>('ALL');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [activeDealToBuy, setActiveDealToBuy] = useState<InsuranceDeal | null>(null);
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState('');

  // Protection Co-Pilot In-Place State
  const [copilotReport, setCopilotReport] = useState<InsuranceCopilotReport | null>(null);
  const [isCopilotRunning, setIsCopilotRunning] = useState(false);
  const [remainingChecks, setRemainingChecks] = useState<number | null>(null);
  const [monthlyLimit, setMonthlyLimit] = useState<number | null>(null);
  const [userPlan, setUserPlan] = useState<string>('FREE');
  const [resetAt, setResetAt] = useState<number | null>(null);
  const [isLimitModalOpen, setIsLimitModalOpen] = useState(false);
  const [isCreditExhaustedModalOpen, setIsCreditExhaustedModalOpen] = useState(false);
  const [copilotError, setCopilotError] = useState<string | null>(null);
  const { credits, deductOptimistic, refreshCredits } = useCredits();

  // Load cached copilot report and monthly limit status on mount
  useEffect(() => {
    fetch('/api/insurance/copilot')
      .then((res) => res.json())
      .then((json) => {
        if (json.data) {
          if (json.data.report) setCopilotReport(json.data.report);
          setRemainingChecks(json.data.remaining);
          setMonthlyLimit(json.data.limit);
          if (json.data.plan) setUserPlan(json.data.plan);
          if (json.data.resetAt) setResetAt(json.data.resetAt);
        }
      })
      .catch(() => {});
  }, []);

  const handleRunCopilot = async () => {
    // Check if user AI credits are exhausted (0 balance)
    if (credits && credits.balance === 0) {
      setIsCreditExhaustedModalOpen(true);
      return;
    }

    if (remainingChecks === 0 && userPlan === 'FREE') {
      setIsLimitModalOpen(true);
      return;
    }

    setIsCopilotRunning(true);
    setCopilotError(null);

    try {
      const res = await fetch('/api/insurance/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      const json = await res.json();

      // Intercept 402 Credits Exhausted
      if (res.status === 402 || json.code === 'CREDITS_EXHAUSTED') {
        refreshCredits();
        setIsCreditExhaustedModalOpen(true);
        return;
      }

      if (res.status === 429) {
        setRemainingChecks(0);
        if (json.resetAt) setResetAt(json.resetAt);
        setIsLimitModalOpen(true);
        return;
      }

      if (!res.ok) {
        throw new Error(json.error || 'Failed to analyze protection profile');
      }

      // Deduct 1 credit optimistically
      deductOptimistic(1);

      if (json.data?.report) {
        setCopilotReport(json.data.report);
        setRemainingChecks(json.data.remaining);
        setMonthlyLimit(json.data.limit);
        if (json.data.plan) setUserPlan(json.data.plan);
        if (json.data.resetAt) setResetAt(json.data.resetAt);
        setSaveMessage('Protection Co-pilot diagnostic check completed!');
        setTimeout(() => setSaveMessage(''), 4000);
      }
    } catch (err: any) {
      setCopilotError(err.message || 'Something went wrong');
    } finally {
      setIsCopilotRunning(false);
    }
  };

  // Sizing gap analysis:
  // Active covers
  const activeTermCover = insuranceList
    .filter((i) => i.type === 'TERM' && i.status === 'ACTIVE')
    .reduce((s, i) => s + (i.coverAmount || 0), 0);

  const activeHealthCover = insuranceList
    .filter((i) => i.type === 'HEALTH' && i.status === 'ACTIVE')
    .reduce((s, i) => s + (i.coverAmount || 0), 0);

  const termGap = Math.max(0, recommendation.termCover - activeTermCover);
  const healthGap = Math.max(0, recommendation.healthCover - activeHealthCover);

  const hasNoInsurance = insuranceList.filter((i) => i.status === 'ACTIVE').length === 0;

  // Filtered market deals
  const filteredDeals = insuranceDeals.filter((deal) => {
    if (dealFilter === 'ALL') return true;
    return deal.category === dealFilter;
  });

  // Handle 1-click activate policy directly from best deals
  const handleActivateDeal = async (deal: InsuranceDeal) => {
    setActivatingId(deal.id);
    try {
      // Find matching suggestion or create new policy
      const existingSuggestion = insuranceList.find(
        (i) => i.type === deal.category && i.status === 'SUGGESTED'
      );

      let res;
      if (existingSuggestion) {
        res = await fetch('/api/insurance', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: existingSuggestion.id,
            provider: deal.provider,
            policyNo: deal.planName,
            premium: deal.annualPremium,
          }),
        });
      } else {
        // Create active insurance record
        res = await fetch('/api/insurance', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: deal.category,
            provider: deal.provider,
            policyNo: deal.planName,
            coverAmount: deal.coverAmount,
            premium: deal.annualPremium,
            status: 'ACTIVE',
            reason: `Activated from AI Market Deals: ${deal.bestFor}`,
          }),
        });
      }

      if (res.ok) {
        setSaveMessage(`${deal.planName} by ${deal.provider} added to your active protection portfolio!`);
        setTimeout(() => setSaveMessage(''), 4000);
        // Refresh local list
        const refreshed = await fetch('/api/insurance').then((r) => r.json());
        if (refreshed.data) setInsuranceList(refreshed.data);
      }
    } catch {}
    setActivatingId(null);
  };

  return (
    <div className='space-y-6 pb-8'>
      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
        <div>
          <div className='flex items-center gap-2'>
            <span className='rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-[10px] font-extrabold px-2.5 py-0.5 inline-flex items-center gap-1'>
              <ShieldCheck className='h-3 w-3' /> AI PROTECTION ENGINE
            </span>
            <span className='rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold px-2 py-0.5 inline-flex items-center gap-1'>
              <Award className='h-3 w-3' /> Verified Market Deals
            </span>
          </div>
          <h1 className='text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight mt-1'>
            Insurance Protection Advisor
          </h1>
          <p className='text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1 flex items-center gap-1.5'>
            <Sparkles className='h-3.5 w-3.5 text-blue-500' />
            Precision coverage sizing ({formatINR(recommendation.termCover)} Term + {formatINR(recommendation.healthCover)} Health) & real market rates
          </p>
        </div>

        <div className='flex items-center gap-2.5 flex-nowrap shrink-0'>
          <button
            onClick={() => setIsAddModalOpen(true)}
            className='inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3.5 py-2.5 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 shadow-xs transition-all whitespace-nowrap shrink-0'
          >
            <Plus className='h-3.5 w-3.5' />
            <span>Add Existing Policy</span>
          </button>

          {monthlyLimit !== null && (
            <span className='hidden lg:inline-flex text-[11px] font-semibold text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 px-2.5 py-2 rounded-xl border border-gray-200/60 dark:border-gray-700/60 items-center gap-1.5 whitespace-nowrap shrink-0'>
              {userPlan === 'FREE' ? (
                remainingChecks === 0 ? (
                  <span className='text-rose-600 dark:text-rose-400 font-bold'>0/{monthlyLimit} left</span>
                ) : (
                  <span>Free Plan: {remainingChecks}/{monthlyLimit} left</span>
                )
              ) : (
                <span>{userPlan} Plan</span>
              )}
            </span>
          )}

          <button
            onClick={handleRunCopilot}
            disabled={isCopilotRunning}
            className='inline-flex items-center gap-1.5 rounded-xl bg-dhan-gradient px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-blue-500/20 hover:opacity-95 disabled:opacity-50 transition-all whitespace-nowrap shrink-0'
          >
            {isCopilotRunning ? (
              <>
                <Loader2 className='h-3.5 w-3.5 animate-spin' />
                <span>Analyzing Protection...</span>
              </>
            ) : (
              <>
                <Sparkles className='h-3.5 w-3.5' />
                <span>Ask Protection Copilot</span>
                {userPlan === 'FREE' && remainingChecks !== null && (
                  <span className='ml-1 px-1.5 py-0.5 rounded-md bg-white/20 text-[10px] font-bold'>
                    {remainingChecks}/{monthlyLimit ?? 1}
                  </span>
                )}
              </>
            )}
          </button>
        </div>
      </div>

      {saveMessage && (
        <div className='p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold animate-in fade-in duration-150 flex items-center gap-2'>
          <Check className='h-4 w-4 text-emerald-600' />
          <span>{saveMessage}</span>
        </div>
      )}

      {copilotError && (
        <div className='p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold animate-in fade-in duration-150 flex items-center justify-between gap-2'>
          <div className='flex items-center gap-2'>
            <ShieldAlert className='h-4 w-4 text-rose-600' />
            <span>{copilotError}</span>
          </div>
          <button onClick={() => setCopilotError(null)} className='text-rose-500 hover:text-rose-700'>
            <X className='h-4 w-4' />
          </button>
        </div>
      )}

      {/* In-Place Insurance Protection Copilot Diagnostic Card */}
      {copilotReport && (
        <InsuranceCopilotCard
          report={copilotReport}
          onRefresh={handleRunCopilot}
          isRefreshing={isCopilotRunning}
          remainingChecks={remainingChecks ?? undefined}
          limit={monthlyLimit ?? undefined}
          plan={userPlan}
        />
      )}

      {/* 4 Stat Cards */}
      <div className='grid grid-cols-2 lg:grid-cols-4 gap-4'>
        <StatCard
          label='Recommended Term Cover'
          value={formatINR(recommendation.termCover)}
          tone={termGap === 0 ? 'green' : 'amber'}
          icon={ShieldCheck}
          helper={recommendation.termMultiplierText}
        />
        <StatCard
          label='Recommended Health Cover'
          value={formatINR(recommendation.healthCover)}
          tone={healthGap === 0 ? 'green' : 'blue'}
          icon={HeartPulse}
          helper={metrics.dependentsCount > 0 ? `Family Floater (${metrics.dependentsCount} Dep.)` : 'Individual / Couple Cover'}
        />
        <StatCard
          label='Your Active Term Cover'
          value={formatINR(activeTermCover)}
          tone={activeTermCover > 0 ? 'green' : 'red'}
          icon={ShieldCheck}
          helper={termGap > 0 ? `Protection Gap: ${formatINR(termGap)}` : '100% Protected'}
        />
        <StatCard
          label='Your Active Health Cover'
          value={formatINR(activeHealthCover)}
          tone={activeHealthCover > 0 ? 'green' : 'red'}
          icon={HeartPulse}
          helper={healthGap > 0 ? `Hospital Gap: ${formatINR(healthGap)}` : 'Medical Safety Covered'}
        />
      </div>

      {/* AI Protection Gap Banner */}
      {(termGap > 0 || healthGap > 0 || hasNoInsurance) && (
        <div className='p-5 rounded-2xl bg-gradient-to-r from-rose-50/80 via-amber-50/80 to-blue-50/80 dark:from-rose-950/30 dark:via-amber-950/20 dark:to-blue-950/30 border border-rose-200/80 dark:border-rose-900/50 shadow-xs space-y-3'>
          <div className='flex items-start gap-3'>
            <div className='p-2.5 rounded-xl bg-rose-600 text-white shadow-md shadow-rose-500/30 shrink-0 mt-0.5'>
              <ShieldAlert className='h-5 w-5' />
            </div>
            <div className='flex-1 min-w-0'>
              <div className='flex items-center gap-2 flex-wrap'>
                <span className='text-[10px] font-extrabold uppercase tracking-wider text-rose-700 dark:text-rose-300 bg-rose-100 dark:bg-rose-900/60 px-2 py-0.5 rounded-md'>
                  CRITICAL FINANCIAL SHIELD ALERT
                </span>
                <span className='text-xs font-bold text-gray-500'>
                  Calculated from Annual Income: {formatINR(metrics.annualIncome)} & EMIs: {formatINR(metrics.totalEmi * 12)}/yr
                </span>
              </div>
              <h3 className='font-extrabold text-gray-900 dark:text-white text-base mt-1'>
                {hasNoInsurance
                  ? 'No Active Insurance Policies Detected — You Are at Risk'
                  : 'Insurance Coverage Gap Identified'}
              </h3>
              <p className='text-xs text-gray-600 dark:text-gray-300 mt-1 leading-relaxed max-w-3xl'>
                Financial rule of thumb: <strong>Never invest aggressively in equities before securing pure risk covers.</strong> Without term insurance, your family bears your debt load. Without health insurance, one hospital emergency drains years of mutual fund compounding.
              </p>

              <div className='grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs'>
                {termGap > 0 && (
                  <div className='p-3 rounded-xl bg-white/80 dark:bg-gray-800/80 border border-rose-200 dark:border-rose-900/50 space-y-1'>
                    <span className='text-[10px] font-bold text-rose-600 uppercase'>Term Life Gap</span>
                    <p className='font-mono font-bold text-gray-900 dark:text-white text-sm'>
                      Take {formatINR(recommendation.termCover)} Term Insurance
                    </p>
                    <p className='text-[11px] text-gray-500'>
                      Estimated premium: ~{formatINR(recommendation.estimatedTermPremium)}/year (~{formatINR(Math.round(recommendation.estimatedTermPremium / 12))}/mo)
                    </p>
                  </div>
                )}
                {healthGap > 0 && (
                  <div className='p-3 rounded-xl bg-white/80 dark:bg-gray-800/80 border border-blue-200 dark:border-blue-900/50 space-y-1'>
                    <span className='text-[10px] font-bold text-blue-600 uppercase'>Health Floater Gap</span>
                    <p className='font-mono font-bold text-gray-900 dark:text-white text-sm'>
                      Take {formatINR(recommendation.healthCover)} Health Insurance
                    </p>
                    <p className='text-[11px] text-gray-500'>
                      {recommendation.healthRationaleText} (~{formatINR(recommendation.estimatedHealthPremium)}/yr)
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Best Market Insurance Deals (Auto-Fetched from Market, Saved in DB & Redis) */}
      <div className='glass-card p-5 sm:p-6 border border-gray-200/80 dark:border-gray-800/80 shadow-xs rounded-2xl space-y-4'>
        <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-gray-100 dark:border-gray-800'>
          <div className='flex items-center gap-2.5'>
            <div className='p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'>
              <Award className='h-5 w-5' />
            </div>
            <div>
              <div className='flex items-center gap-2'>
                <h3 className='font-extrabold text-gray-900 dark:text-white text-base tracking-tight'>
                  Best Insurance Deals in the Market
                </h3>
                <span className='rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold px-2 py-0.5'>
                  IRDAI Verified Rates
                </span>
              </div>
              <p className='text-xs text-gray-500 dark:text-gray-400 mt-0.5'>
                Compare top-rated term and health insurance plans with verified claim settlement ratios
              </p>
            </div>
          </div>

          {/* Deal Filters */}
          <div className='flex items-center gap-1.5 p-1 rounded-xl bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 self-start sm:self-auto'>
            {(['ALL', 'TERM', 'HEALTH'] as const).map((filter) => (
              <button
                key={filter}
                onClick={() => setDealFilter(filter)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  dealFilter === filter
                    ? 'bg-white dark:bg-gray-900 text-blue-600 dark:text-blue-400 shadow-xs'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                {filter === 'ALL' ? 'All Plans' : filter === 'TERM' ? 'Term Life (1-2 Cr)' : 'Health (10-25L)'}
              </button>
            ))}
          </div>
        </div>

        {/* Deals Cards Grid */}
        <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-1'>
          {filteredDeals.map((deal) => (
            <div
              key={deal.id}
              className='p-4 rounded-xl border border-gray-200/80 dark:border-gray-800 bg-white/70 dark:bg-gray-800/40 shadow-xs flex flex-col justify-between space-y-3 group hover:border-blue-300 dark:hover:border-blue-700 transition-all'
            >
              <div className='space-y-2.5'>
                <div className='flex items-center justify-between'>
                  <div className='flex items-center gap-1.5 flex-wrap'>
                    <span className='text-[10px] font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded-md'>
                      {deal.category === 'TERM' ? 'Term Life' : 'Health Floater'}
                    </span>
                    {deal.isSponsored && (
                      <span className='rounded bg-amber-100 dark:bg-amber-900/70 text-amber-800 dark:text-amber-300 text-[9px] font-extrabold px-1.5 py-0.5 flex items-center gap-0.5'>
                        <Award className='h-2.5 w-2.5' /> TOP PICK
                      </span>
                    )}
                  </div>
                  <span className='text-[11px] font-bold text-amber-600 dark:text-amber-400 flex items-center gap-0.5'>
                    ★ {deal.rating.toFixed(1)}
                  </span>
                </div>

                <div>
                  <h4 className='font-bold text-gray-900 dark:text-white text-sm'>
                    {deal.planName}
                  </h4>
                  <p className='text-xs text-gray-500 dark:text-gray-400 font-medium'>
                    {deal.provider}
                  </p>
                </div>

                {deal.discountText && (
                  <div className='p-1.5 px-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1'>
                    <Sparkles className='h-3 w-3 text-emerald-500' />
                    <span>{deal.discountText}</span>
                  </div>
                )}

                <div className='p-2.5 rounded-xl bg-gray-50 dark:bg-gray-900/50 space-y-1 text-xs border border-gray-100 dark:border-gray-800'>
                  <div className='flex justify-between items-center'>
                    <span className='text-gray-400'>Cover Protection:</span>
                    <span className='font-mono font-bold text-gray-900 dark:text-white'>
                      {formatINR(deal.coverAmount)}
                    </span>
                  </div>
                  <div className='flex justify-between items-center'>
                    <span className='text-gray-400'>Annual Premium:</span>
                    <div className='flex items-center gap-1.5'>
                      {deal.originalPremium && deal.originalPremium > deal.annualPremium && (
                        <span className='line-through text-gray-400 text-[10px] font-mono'>
                          {formatINR(deal.originalPremium)}
                        </span>
                      )}
                      <span className='font-mono font-bold text-emerald-600 dark:text-emerald-400'>
                        {formatINR(deal.annualPremium)}/yr
                      </span>
                    </div>
                  </div>
                  <div className='flex justify-between items-center'>
                    <span className='text-gray-400'>Claim Settlement:</span>
                    <span className='font-mono font-bold text-blue-600 dark:text-blue-400'>
                      {deal.claimSettlementRatio}%
                    </span>
                  </div>
                  {deal.networkHospitals && (
                    <div className='flex justify-between items-center'>
                      <span className='text-gray-400'>Cashless Hospitals:</span>
                      <span className='font-mono font-bold text-gray-700 dark:text-gray-300'>
                        {deal.networkHospitals.toLocaleString('en-IN')}+
                      </span>
                    </div>
                  )}
                </div>

                <p className='text-[11px] text-gray-500 dark:text-gray-400 italic line-clamp-2'>
                  {deal.bestFor}
                </p>

                <ul className='space-y-1 text-[11px] text-gray-600 dark:text-gray-300'>
                  {deal.features.slice(0, 2).map((f, i) => (
                    <li key={i} className='flex items-start gap-1.5'>
                      <Check className='h-3 w-3 text-emerald-500 shrink-0 mt-0.5' />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className='pt-2 border-t border-gray-100 dark:border-gray-800 flex items-center gap-2'>
                <button
                  onClick={() => handleActivateDeal(deal)}
                  disabled={activatingId === deal.id}
                  className='flex-1 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-1 disabled:opacity-50'
                >
                  {activatingId === deal.id ? (
                    <Loader2 className='h-3.5 w-3.5 animate-spin' />
                  ) : (
                    <>
                      <Check className='h-3.5 w-3.5' />
                      <span>I Have This</span>
                    </>
                  )}
                </button>
                {deal.sourceUrl && (
                  <a
                    href={deal.sourceUrl}
                    target='_blank'
                    rel='noopener noreferrer'
                    className='p-2 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-400 hover:text-blue-600 hover:border-blue-300 dark:hover:text-blue-400 transition-all'
                    title='Visit Official Site'
                  >
                    <ExternalLink className='h-3.5 w-3.5' />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Existing Policies Grid */}
      <div className='space-y-4'>
        <div className='flex items-center justify-between'>
          <div>
            <h3 className='font-bold text-gray-900 dark:text-white text-lg'>
              Your Insurance Policies & Suggestions
            </h3>
            <p className='text-xs text-gray-500 dark:text-gray-400'>
              Track status, cover amount, and renewal dates
            </p>
          </div>
        </div>

        <div className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4'>
          {insuranceList.map((item) => (
            <div
              key={item.id}
              className='glass-card p-5 border border-gray-200/80 dark:border-gray-800/80 shadow-xs rounded-2xl flex flex-col justify-between space-y-4'
            >
              <div className='space-y-3'>
                <div className='flex items-start justify-between gap-3'>
                  <div className='flex items-center gap-2.5'>
                    <div className={`p-2.5 rounded-xl ${
                      item.type === 'HEALTH'
                        ? 'bg-blue-500/10 text-blue-600'
                        : 'bg-emerald-500/10 text-emerald-600'
                    }`}>
                      {item.type === 'HEALTH' ? (
                        <HeartPulse className='h-5 w-5' />
                      ) : (
                        <ShieldCheck className='h-5 w-5' />
                      )}
                    </div>
                    <div>
                      <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md ${
                        item.priority === 'CRITICAL'
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                          : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                      }`}>
                        {item.priority}
                      </span>
                      <h4 className='font-bold text-gray-900 dark:text-white text-base mt-1'>
                        {item.type.replaceAll('_', ' ')} Insurance
                      </h4>
                      {item.provider && (
                        <p className='text-xs text-gray-500 dark:text-gray-400 font-medium'>
                          {item.provider} {item.policyNo ? `• ${item.policyNo}` : ''}
                        </p>
                      )}
                    </div>
                  </div>

                  <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                    item.status === 'ACTIVE'
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                      : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                  }`}>
                    {item.status}
                  </span>
                </div>

                <p className='text-xs text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-800/40 p-3 rounded-xl border border-gray-100 dark:border-gray-800 leading-relaxed'>
                  {item.reason}
                </p>
              </div>

              <div className='pt-3 border-t border-gray-100 dark:border-gray-800 grid grid-cols-2 gap-3 text-xs'>
                <div className='p-2.5 rounded-xl bg-gray-50 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800'>
                  <span className='text-[10px] text-gray-400 uppercase font-medium'>Cover Protection</span>
                  <p className='font-mono font-bold text-gray-900 dark:text-white text-sm mt-0.5'>
                    {formatINR(item.coverAmount)}
                  </p>
                </div>
                <div className='p-2.5 rounded-xl bg-gray-50 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800'>
                  <span className='text-[10px] text-gray-400 uppercase font-medium'>Annual Premium</span>
                  <p className='font-mono font-bold text-blue-600 dark:text-blue-400 text-sm mt-0.5'>
                    {formatINR(item.premium)}/yr
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add Policy Modal */}
      {isAddModalOpen && (
        <AddInsuranceModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          onSuccess={async () => {
            const res = await fetch('/api/insurance').then((r) => r.json());
            if (res.data) setInsuranceList(res.data);
            setIsAddModalOpen(false);
          }}
        />
      )}

      {/* Monthly Rate Limit Exceeded Modal */}
      {isLimitModalOpen && (
        <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/60 backdrop-blur-sm animate-in fade-in duration-200'>
          <div className='relative w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 p-6'>
            <div className='flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800'>
              <div className='flex items-center gap-2.5'>
                <div className='p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400'>
                  <ShieldAlert className='h-5 w-5' />
                </div>
                <div>
                  <h3 className='font-bold text-gray-900 dark:text-white text-base'>
                    Monthly Limit Reached
                  </h3>
                  <p className='text-xs text-gray-500'>Protection Co-pilot Quota</p>
                </div>
              </div>
              <button
                onClick={() => setIsLimitModalOpen(false)}
                className='p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
              >
                <X className='h-5 w-5' />
              </button>
            </div>

            <div className='py-4 space-y-3'>
              <div className='p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-800 dark:text-amber-300 leading-relaxed'>
                Free accounts are allowed <strong>{monthlyLimit ?? 1} AI Protection Co-pilot check</strong> per month. You have used your check for this 30-day window.
              </div>

              {resetAt && (
                <div className='flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-gray-800/60 text-xs'>
                  <span className='text-gray-500'>Quota resets in:</span>
                  <span className='font-bold text-gray-900 dark:text-white flex items-center gap-1'>
                    <Clock className='h-3.5 w-3.5 text-blue-500' />
                    {Math.max(1, Math.ceil((resetAt - Date.now()) / (1000 * 60 * 60 * 24)))} days
                  </span>
                </div>
              )}

              <p className='text-xs text-gray-600 dark:text-gray-400'>
                Upgrade to <strong>DhanAI Pro</strong> for unlimited AI actuarial checks, priority portfolio sync, and live rebalancing recommendations.
              </p>
            </div>

            <div className='flex items-center justify-end gap-2.5 pt-3 border-t border-gray-100 dark:border-gray-800'>
              <button
                onClick={() => setIsLimitModalOpen(false)}
                className='px-4 py-2 rounded-xl text-xs font-semibold text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
              >
                Close
              </button>
              <Link
                href='/pricing'
                className='px-4 py-2 rounded-xl bg-dhan-gradient text-white text-xs font-bold shadow-md shadow-blue-500/20 hover:opacity-95'
              >
                Upgrade to Pro
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* AI Credit Exhausted Modal */}
      <CreditExhaustedModal
        isOpen={isCreditExhaustedModalOpen}
        onClose={() => setIsCreditExhaustedModalOpen(false)}
        balance={credits?.balance ?? 0}
        nextTopUpDate={credits?.nextTopUpDate}
        plan={credits?.plan}
      />
    </div>
  );
}

function AddInsuranceModal({
  isOpen,
  onClose,
  onSuccess,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [type, setType] = useState('TERM');
  const [provider, setProvider] = useState('');
  const [policyNo, setPolicyNo] = useState('');
  const [coverAmount, setCoverAmount] = useState('');
  const [premium, setPremium] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!provider.trim()) {
      setError('Please enter the insurance provider name');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/insurance', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          provider: provider.trim(),
          policyNo: policyNo.trim() || undefined,
          coverAmount: parseFloat(coverAmount) || 10000000,
          premium: parseFloat(premium) || 12000,
          status: 'ACTIVE',
          reason: 'Self-reported active protection policy',
        }),
      });

      if (!res.ok) throw new Error('Failed to save policy');
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Error saving insurance');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/50 backdrop-blur-sm animate-in fade-in duration-200'>
      <div className='relative w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 p-6'>
        <div className='flex items-center justify-between pb-4 border-b border-gray-100 dark:border-gray-800'>
          <div className='flex items-center gap-2.5'>
            <div className='p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400'>
              <ShieldCheck className='h-5 w-5' />
            </div>
            <div>
              <h2 className='font-bold text-gray-900 dark:text-white text-lg tracking-tight'>
                Add Insurance Policy
              </h2>
              <p className='text-xs text-gray-500 dark:text-gray-400'>
                Record existing term, health, or life policies
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className='p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800'
          >
            <X className='h-5 w-5' />
          </button>
        </div>

        {error && (
          <div className='mt-3 p-2.5 rounded-xl bg-rose-50 text-rose-600 text-xs font-medium'>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className='mt-4 space-y-3.5 text-xs'>
          <div>
            <label className='block font-bold text-gray-700 dark:text-gray-300 mb-1'>
              Insurance Type
            </label>
            <div className='grid grid-cols-2 gap-2'>
              <button
                type='button'
                onClick={() => setType('TERM')}
                className={`p-2.5 rounded-xl border font-bold transition-all ${
                  type === 'TERM'
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700'
                }`}
              >
                Term Life Cover
              </button>
              <button
                type='button'
                onClick={() => setType('HEALTH')}
                className={`p-2.5 rounded-xl border font-bold transition-all ${
                  type === 'HEALTH'
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700'
                }`}
              >
                Health Floater
              </button>
            </div>
          </div>

          <div>
            <label className='block font-bold text-gray-700 dark:text-gray-300 mb-1'>
              Provider / Company Name <span className='text-rose-500'>*</span>
            </label>
            <input
              type='text'
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              placeholder='e.g. HDFC Life, Niva Bupa, Star Health, Tata AIA'
              className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:border-blue-500 focus:outline-none'
              required
            />
          </div>

          <div>
            <label className='block font-bold text-gray-700 dark:text-gray-300 mb-1'>
              Policy Number / Plan Name (Optional)
            </label>
            <input
              type='text'
              value={policyNo}
              onChange={(e) => setPolicyNo(e.target.value)}
              placeholder='e.g. Click 2 Protect / Policy #88291'
              className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:border-blue-500 focus:outline-none'
            />
          </div>

          <div className='grid grid-cols-2 gap-3'>
            <div>
              <label className='block font-bold text-gray-700 dark:text-gray-300 mb-1'>
                Cover Amount (₹)
              </label>
              <input
                type='number'
                value={coverAmount}
                onChange={(e) => setCoverAmount(e.target.value)}
                placeholder={type === 'TERM' ? '10000000' : '1000000'}
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3.5 py-2.5 text-sm font-mono font-bold text-gray-900 dark:text-white placeholder-gray-400 focus:border-blue-500 focus:outline-none'
              />
            </div>

            <div>
              <label className='block font-bold text-gray-700 dark:text-gray-300 mb-1'>
                Annual Premium (₹)
              </label>
              <input
                type='number'
                value={premium}
                onChange={(e) => setPremium(e.target.value)}
                placeholder='12000'
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3.5 py-2.5 text-sm font-mono font-bold text-gray-900 dark:text-white placeholder-gray-400 focus:border-blue-500 focus:outline-none'
              />
            </div>
          </div>

          <div className='pt-3 flex items-center justify-end gap-2 border-t border-gray-100 dark:border-gray-800'>
            <button
              type='button'
              onClick={onClose}
              className='rounded-xl px-4 py-2 text-xs font-semibold text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
            >
              Cancel
            </button>
            <button
              type='submit'
              disabled={loading}
              className='rounded-xl bg-blue-600 text-white px-5 py-2 text-xs font-bold shadow-md shadow-blue-500/20 hover:bg-blue-500 disabled:opacity-50 flex items-center gap-1.5'
            >
              {loading ? <Loader2 className='h-3.5 w-3.5 animate-spin' /> : <Plus className='h-3.5 w-3.5' />}
              <span>Save Policy</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
