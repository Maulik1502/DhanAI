'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  Lock,
  Layers,
  Clock,
  Edit3,
  X,
  Loader2,
  TrendingUp,
  Info,
  ArrowRight,
  ExternalLink,
  Landmark,
  PiggyBank,
  Check,
  Percent,
  Award,
} from 'lucide-react';
import { formatINR } from '@/lib/calculators';
import { type EmergencyDeal } from '@/lib/market/emergency-deals';
import { PartnerOfferCard } from '@/components/monetization/partner-offer-card';

type Props = {
  initialFund: any;
  recommendation: { target: number; minimum: number; months: number; monthlyAlloc: number };
  monthlyExpenses: number;
  deals?: EmergencyDeal[];
};

const INSTRUMENTS = [
  'Liquid Mutual Fund',
  'High-Yield Savings A/c',
  'Sweep-in Fixed Deposit',
  'Arbitrage Fund',
  'Ultra Short Duration Fund',
];

export function EmergencyView({ initialFund, recommendation, monthlyExpenses, deals = [] }: Props) {
  const [fund, setFund] = useState(initialFund);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentInput, setCurrentInput] = useState(String(fund?.currentAmount || ''));
  const [targetInput, setTargetInput] = useState(String(fund?.targetAmount || recommendation.target || ''));
  const [monthlyAllocInput, setMonthlyAllocInput] = useState(String(fund?.monthlyAlloc || recommendation.monthlyAlloc || ''));
  const [instrument, setInstrument] = useState(fund?.instrument || 'Liquid Mutual Fund');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const current = fund?.currentAmount ?? 0;
  const target = fund?.targetAmount ?? recommendation.target;
  const progress = target > 0 ? Math.min(100, (current / target) * 100) : 0;
  const monthsCovered = monthlyExpenses > 0 ? (current / monthlyExpenses).toFixed(1) : '0';

  // 3-Tier Diversification Breakdown
  const tier1Amount = Math.round(target * 0.20); // 20% Instant Cash / Savings
  const tier2Amount = Math.round(target * 0.50); // 50% Liquid Mutual Fund
  const tier3Amount = Math.round(target * 0.30); // 30% Sweep FD / Arbitrage

  const handleOpenModal = () => {
    setCurrentInput(String(fund?.currentAmount ?? 0));
    setTargetInput(String(fund?.targetAmount ?? recommendation.target));
    setMonthlyAllocInput(String(fund?.monthlyAlloc ?? recommendation.monthlyAlloc));
    setInstrument(fund?.instrument || 'Liquid Mutual Fund');
    setError('');
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const numCurrent = parseFloat(currentInput);
    const numTarget = parseFloat(targetInput);
    const numAlloc = parseFloat(monthlyAllocInput) || 0;

    if (isNaN(numCurrent) || numCurrent < 0) {
      setError('Please enter a valid current saved amount.');
      return;
    }
    if (isNaN(numTarget) || numTarget <= 0) {
      setError('Target amount must be greater than 0.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/emergency', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentAmount: numCurrent,
          targetAmount: numTarget,
          monthlyAlloc: numAlloc,
          instrument,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to update emergency fund');
      }

      const json = await res.json();
      setFund(json.data);
      setIsModalOpen(false);
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const filteredDeals = selectedCategory === 'ALL'
    ? deals.filter((d) => d.isActive !== false)
    : deals.filter((d) => d.isActive !== false && d.category === selectedCategory);

  const categoryTabLabels: Record<string, string> = {
    ALL: 'All Instruments',
    LIQUID_MF: 'Liquid Mutual Funds (50%)',
    SAVINGS_ACCOUNT: 'High-Yield Savings (20%)',
    SWEEP_FD: 'Sweep-in FDs (30%)',
    ARBITRAGE: 'Arbitrage Funds (Tax Efficient)',
  };

  return (
    <div className='space-y-6 pb-12'>
      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
        <div>
          <span className='rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-[10px] font-bold px-2.5 py-0.5 inline-flex items-center gap-1'>
            <ShieldAlert className='h-3 w-3' /> SAFETY NET & LIQUIDITY
          </span>
          <h1 className='text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight mt-1'>
            Emergency Baseline Fund
          </h1>
          <p className='text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1 flex items-center gap-1.5'>
            <Sparkles className='h-3.5 w-3.5 text-blue-500' />
            System baseline: {recommendation.months} months of essential living expenses in diversified, capital-safe instruments
          </p>
        </div>

        <div className='flex items-center gap-2'>
          <button
            onClick={handleOpenModal}
            className='inline-flex items-center gap-1.5 rounded-xl bg-blue-600 text-white px-4 py-2.5 text-xs font-bold shadow-md shadow-blue-500/20 hover:bg-blue-500 transition-all'
          >
            <Edit3 className='h-4 w-4' />
            <span>Update Reserve Balance</span>
          </button>
        </div>
      </div>

      {/* Target Calculation Explainer */}
      <div className='glass-card p-4 border border-blue-100 dark:border-blue-950/60 bg-blue-50/40 dark:bg-blue-950/20 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3'>
        <div className='flex items-start gap-3'>
          <div className='p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5'>
            <Info className='h-4 w-4' />
          </div>
          <div>
            <h3 className='text-xs font-bold text-gray-900 dark:text-white'>
              How your target of {formatINR(target)} is computed
            </h3>
            <p className='text-xs text-gray-600 dark:text-gray-300 mt-0.5'>
              {monthlyExpenses > 0 ? (
                <>
                  Monthly essential living expenses: <strong className='font-mono text-blue-600 dark:text-blue-400'>{formatINR(monthlyExpenses)}</strong> × {recommendation.months} months buffer = <strong className='font-mono text-gray-900 dark:text-white'>{formatINR(target)}</strong>.
                </>
              ) : (
                <>
                  No monthly expenses recorded yet. Target defaults to recommended baseline. Add your expenses on <Link href='/expenses' className='underline font-bold text-blue-600'>Expenses & EMIs</Link> for exact automatic sizing.
                </>
              )}
            </p>
          </div>
        </div>

        {monthlyExpenses === 0 && (
          <Link
            href='/expenses'
            className='inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:underline shrink-0'
          >
            Add Expenses <ArrowRight className='h-3.5 w-3.5' />
          </Link>
        )}
      </div>

      {/* Main Progress Card */}
      <div className='glass-card p-6 sm:p-8 border border-gray-200/80 dark:border-gray-800/80 shadow-xs space-y-6 rounded-2xl'>
        <div className='flex flex-col md:flex-row items-center justify-between gap-6'>
          <div className='space-y-3 text-center md:text-left flex-1'>
            <div className='inline-flex items-center gap-2 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 px-3 py-1 text-xs font-semibold text-blue-600 dark:text-blue-400'>
              <Layers className='h-3.5 w-3.5' />
              <span>Primary Holding: {fund?.instrument || 'Liquid Mutual Fund'}</span>
            </div>
            <h2 className='text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight'>
              {monthlyExpenses > 0 ? `${monthsCovered} Months of Expense Coverage` : `${Math.round(progress)}% of Target Built`}
            </h2>
            <p className='text-xs text-gray-500 dark:text-gray-400 max-w-lg leading-relaxed'>
              Your current emergency reserve is <strong className='font-mono text-gray-900 dark:text-white'>{formatINR(current)}</strong> out of the target <strong className='font-mono text-gray-900 dark:text-white'>{formatINR(target)}</strong>.
            </p>
          </div>

          <div className='flex flex-col items-center justify-center p-4 rounded-2xl bg-blue-50/50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40 shrink-0 min-w-[160px]'>
            <span className='font-mono text-4xl font-extrabold text-blue-600 dark:text-blue-400'>{Math.round(progress)}%</span>
            <span className='text-[10px] font-semibold uppercase tracking-widest text-gray-400 mt-1'>Reserve Funded</span>
          </div>
        </div>

        {/* Linear Progress Bar */}
        <div className='space-y-2'>
          <div className='flex items-center justify-between text-xs font-semibold text-gray-700 dark:text-gray-300'>
            <span>Saved: {formatINR(current)}</span>
            <span>Target: {formatINR(target)}</span>
          </div>
          <div className='h-3.5 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden p-0.5 border border-gray-200/60 dark:border-gray-700/60'>
            <div
              className='h-full rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 transition-all duration-700'
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Milestone Timeline */}
        <div className='grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-gray-100 dark:border-gray-800'>
          <div className={`p-3 rounded-xl border text-center space-y-1 ${progress >= 25 ? 'bg-emerald-50/60 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-900/40' : 'bg-gray-50 dark:bg-gray-800/40 border-gray-100 dark:border-gray-800'}`}>
            <span className='text-[10px] font-bold text-gray-500 uppercase'>25% Milestone</span>
            <p className='text-xs font-bold text-gray-900 dark:text-white flex items-center justify-center gap-1'>
              {progress >= 25 ? <CheckCircle2 className='h-3.5 w-3.5 text-emerald-600' /> : <Clock className='h-3.5 w-3.5 text-gray-400' />}
              <span>{formatINR(target * 0.25)}</span>
            </p>
          </div>

          <div className={`p-3 rounded-xl border text-center space-y-1 ${progress >= 50 ? 'bg-emerald-50/60 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-900/40' : 'bg-gray-50 dark:bg-gray-800/40 border-gray-100 dark:border-gray-800'}`}>
            <span className='text-[10px] font-bold text-gray-500 uppercase'>50% Milestone</span>
            <p className='text-xs font-bold text-gray-900 dark:text-white flex items-center justify-center gap-1'>
              {progress >= 50 ? <CheckCircle2 className='h-3.5 w-3.5 text-emerald-600' /> : <Clock className='h-3.5 w-3.5 text-gray-400' />}
              <span>{formatINR(target * 0.5)}</span>
            </p>
          </div>

          <div className={`p-3 rounded-xl border text-center space-y-1 ${progress >= 75 ? 'bg-emerald-50/60 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-900/40' : 'bg-gray-50 dark:bg-gray-800/40 border-gray-100 dark:border-gray-800'}`}>
            <span className='text-[10px] font-bold text-gray-500 uppercase'>75% Milestone</span>
            <p className='text-xs font-bold text-gray-900 dark:text-white flex items-center justify-center gap-1'>
              {progress >= 75 ? <CheckCircle2 className='h-3.5 w-3.5 text-emerald-600' /> : <Clock className='h-3.5 w-3.5 text-gray-400' />}
              <span>{formatINR(target * 0.75)}</span>
            </p>
          </div>

          <div className={`p-3 rounded-xl border text-center space-y-1 ${progress >= 100 ? 'bg-emerald-50/60 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-900/40' : 'bg-gray-50 dark:bg-gray-800/40 border-gray-100 dark:border-gray-800'}`}>
            <span className='text-[10px] font-bold text-gray-500 uppercase'>100% Complete</span>
            <p className='text-xs font-bold text-gray-900 dark:text-white flex items-center justify-center gap-1'>
              {progress >= 100 ? <CheckCircle2 className='h-3.5 w-3.5 text-emerald-600' /> : <Clock className='h-3.5 w-3.5 text-gray-400' />}
              <span>{formatINR(target)}</span>
            </p>
          </div>
        </div>
      </div>

      {/* DIVERSIFIED 3-TIER ALLOCATION STRATEGY */}
      <div className='glass-card p-6 sm:p-7 border border-gray-200/80 dark:border-gray-800/80 shadow-xs space-y-5 rounded-2xl'>
        <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2'>
          <div>
            <div className='flex items-center gap-2'>
              <div className='p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'>
                <Layers className='h-5 w-5' />
              </div>
              <h2 className='text-lg sm:text-xl font-extrabold text-gray-900 dark:text-white tracking-tight'>
                Smart 3-Tier Reserve Diversification
              </h2>
            </div>
            <p className='text-xs text-gray-500 dark:text-gray-400 mt-1'>
              Avoid keeping 100% in a low-interest bank account or locking it all away. Optimal liquidity + return structure:
            </p>
          </div>

          <div className='text-right shrink-0'>
            <span className='text-[10px] font-bold uppercase text-gray-400 block'>Full Reserve Goal</span>
            <span className='font-mono font-extrabold text-base text-gray-900 dark:text-white'>{formatINR(target)}</span>
          </div>
        </div>

        {/* Visual Partition Stack */}
        <div className='space-y-1.5'>
          <div className='h-4 w-full rounded-xl overflow-hidden flex p-0.5 bg-gray-100 dark:bg-gray-800 border border-gray-200/60 dark:border-gray-700/60'>
            <div style={{ width: '20%' }} className='h-full rounded-l-lg bg-emerald-500 transition-all' title='20% Instant Access' />
            <div style={{ width: '50%' }} className='h-full bg-blue-500 transition-all' title='50% Liquid Mutual Fund' />
            <div style={{ width: '30%' }} className='h-full rounded-r-lg bg-indigo-500 transition-all' title='30% Sweep FD / Arbitrage' />
          </div>
          <div className='flex items-center justify-between text-[11px] font-bold text-gray-600 dark:text-gray-400 px-1'>
            <span className='flex items-center gap-1.5'>
              <span className='h-2.5 w-2.5 rounded-full bg-emerald-500 inline-block' />
              Tier 1: 20% Instant
            </span>
            <span className='flex items-center gap-1.5'>
              <span className='h-2.5 w-2.5 rounded-full bg-blue-500 inline-block' />
              Tier 2: 50% Liquid MF
            </span>
            <span className='flex items-center gap-1.5'>
              <span className='h-2.5 w-2.5 rounded-full bg-indigo-500 inline-block' />
              Tier 3: 30% Sweep/Arbitrage
            </span>
          </div>
        </div>

        {/* 3 Tier Cards */}
        <div className='grid grid-cols-1 md:grid-cols-3 gap-4 pt-1'>
          {/* Tier 1 */}
          <div className='p-4 rounded-2xl border border-emerald-200/70 dark:border-emerald-900/60 bg-emerald-50/30 dark:bg-emerald-950/15 space-y-3'>
            <div className='flex items-center justify-between'>
              <span className='text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'>
                Tier 1 (20% Target)
              </span>
              <span className='font-mono font-extrabold text-sm text-emerald-700 dark:text-emerald-300'>
                {formatINR(tier1Amount)}
              </span>
            </div>
            <div>
              <h3 className='font-bold text-xs text-gray-900 dark:text-white flex items-center gap-1.5'>
                <Landmark className='h-3.5 w-3.5 text-emerald-600' />
                Instant Cash & High-Yield Savings
              </h3>
              <p className='text-[11px] text-gray-600 dark:text-gray-400 mt-1 leading-relaxed'>
                Instant 24x7 liquidity via UPI / ATM card for emergency medical OPD, vehicle breakdown, or urgent payments.
              </p>
            </div>
            <div className='pt-2 border-t border-emerald-200/60 dark:border-emerald-900/40 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 flex items-center justify-between'>
              <span>Expected Yield:</span>
              <span className='font-mono font-bold'>Up to 7.25% p.a.</span>
            </div>
          </div>

          {/* Tier 2 */}
          <div className='p-4 rounded-2xl border border-blue-200/70 dark:border-blue-900/60 bg-blue-50/30 dark:bg-blue-950/15 space-y-3'>
            <div className='flex items-center justify-between'>
              <span className='text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'>
                Tier 2 (50% Target)
              </span>
              <span className='font-mono font-extrabold text-sm text-blue-700 dark:text-blue-300'>
                {formatINR(tier2Amount)}
              </span>
            </div>
            <div>
              <h3 className='font-bold text-xs text-gray-900 dark:text-white flex items-center gap-1.5'>
                <TrendingUp className='h-3.5 w-3.5 text-blue-600' />
                Liquid Mutual Funds
              </h3>
              <p className='text-[11px] text-gray-600 dark:text-gray-400 mt-1 leading-relaxed'>
                Sovereign T-Bills & AAA papers. Up to ₹50,000 instant online withdrawal with remaining balance paid on T+1.
              </p>
            </div>
            <div className='pt-2 border-t border-blue-200/60 dark:border-blue-900/40 text-[11px] font-semibold text-blue-700 dark:text-blue-300 flex items-center justify-between'>
              <span>Expected Yield:</span>
              <span className='font-mono font-bold'>7.15% – 7.25% p.a.</span>
            </div>
          </div>

          {/* Tier 3 */}
          <div className='p-4 rounded-2xl border border-indigo-200/70 dark:border-indigo-900/60 bg-indigo-50/30 dark:bg-indigo-950/15 space-y-3'>
            <div className='flex items-center justify-between'>
              <span className='text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300'>
                Tier 3 (30% Target)
              </span>
              <span className='font-mono font-extrabold text-sm text-indigo-700 dark:text-indigo-300'>
                {formatINR(tier3Amount)}
              </span>
            </div>
            <div>
              <h3 className='font-bold text-xs text-gray-900 dark:text-white flex items-center gap-1.5'>
                <PiggyBank className='h-3.5 w-3.5 text-indigo-600' />
                Sweep-in FD or Arbitrage Fund
              </h3>
              <p className='text-[11px] text-gray-600 dark:text-gray-400 mt-1 leading-relaxed'>
                High yield without lock-in penalty. Arbitrage offers equity taxation (20% STCG) for high tax brackets.
              </p>
            </div>
            <div className='pt-2 border-t border-indigo-200/60 dark:border-indigo-900/40 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 flex items-center justify-between'>
              <span>Expected Yield:</span>
              <span className='font-mono font-bold'>7.10% – 7.50% p.a.</span>
            </div>
          </div>
        </div>
      </div>

      {/* WHERE TO INVEST SHOWCASE: TOP MARKET INSTRUMENTS */}
      <div className='space-y-4'>
        <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2'>
          <div>
            <div className='flex items-center gap-2'>
              <div className='p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400'>
                <TrendingUp className='h-5 w-5' />
              </div>
              <div>
                <h2 className='text-lg sm:text-xl font-extrabold text-gray-900 dark:text-white tracking-tight'>
                  Where to Invest: Top Market Instruments & Partner Perks
                </h2>
                <p className='text-xs text-gray-500 dark:text-gray-400'>
                  Verified capital-safe instruments with instant liquidity, sovereign safety, and DhanAI partner benefits.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className='flex items-center gap-2 overflow-x-auto pb-1 border-b border-gray-100 dark:border-gray-800'>
          {['ALL', 'LIQUID_MF', 'SAVINGS_ACCOUNT', 'SWEEP_FD', 'ARBITRAGE'].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                selectedCategory === cat
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                  : 'text-gray-500 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              {categoryTabLabels[cat] || cat}
            </button>
          ))}
        </div>

        {/* Instrument Deal Cards */}
        <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
          {filteredDeals.length === 0 ? (
            <div className='col-span-2 p-8 rounded-2xl border border-gray-200 dark:border-gray-800 text-center text-gray-400 text-xs'>
              No active instruments found in this category.
            </div>
          ) : (
            filteredDeals.map((deal) => (
              <div
                key={deal.id}
                className={`p-5 rounded-2xl border transition-all flex flex-col justify-between ${
                  deal.isSponsored
                    ? 'border-blue-300 dark:border-blue-900/80 bg-gradient-to-b from-blue-50/30 to-white dark:from-blue-950/20 dark:to-gray-900 shadow-sm'
                    : 'border-gray-200/80 dark:border-gray-800/80 bg-white dark:bg-gray-900 shadow-xs'
                }`}
              >
                <div className='space-y-3'>
                  {/* Top Bar: Category & Badges */}
                  <div className='flex items-center justify-between gap-2 flex-wrap'>
                    <div className='flex items-center gap-2'>
                      <span className='text-[10px] font-bold px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'>
                        {deal.provider}
                      </span>
                      {deal.isSponsored && (
                        <span className='text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 flex items-center gap-1'>
                          <Award className='h-3 w-3' /> TOP PARTNER PICK
                        </span>
                      )}
                    </div>

                    <div className='text-right'>
                      <span className='font-mono font-extrabold text-lg text-emerald-600 dark:text-emerald-400'>
                        {deal.expectedReturn.toFixed(2)}%
                      </span>
                      <span className='text-[10px] text-gray-400 block -mt-1'>p.a. returns</span>
                    </div>
                  </div>

                  {/* Instrument Title */}
                  <div>
                    <h3 className='font-extrabold text-sm sm:text-base text-gray-900 dark:text-white tracking-tight'>
                      {deal.instrumentName}
                    </h3>
                    <p className='text-xs text-gray-500 dark:text-gray-400 mt-0.5'>
                      {deal.bestFor}
                    </p>
                  </div>

                  {/* Partner Perk / Discount Banner */}
                  {deal.discountText && (
                    <div className='p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300'>
                      <Sparkles className='h-3.5 w-3.5 text-emerald-500 shrink-0' />
                      <span>{deal.discountText}</span>
                    </div>
                  )}

                  {/* Key Stats Pill Row */}
                  <div className='grid grid-cols-2 gap-2 text-[11px] pt-1'>
                    <div className='p-2 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800'>
                      <span className='text-gray-400 block text-[10px] font-semibold'>Liquidity Access</span>
                      <span className='font-medium text-gray-800 dark:text-gray-200 line-clamp-1'>
                        {deal.instantLiquidity}
                      </span>
                    </div>

                    <div className='p-2 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800'>
                      <span className='text-gray-400 block text-[10px] font-semibold'>Min Investment</span>
                      <span className='font-mono font-bold text-gray-800 dark:text-gray-200'>
                        {deal.minInvestment === 0 ? 'Zero Balance' : formatINR(deal.minInvestment)}
                      </span>
                    </div>
                  </div>

                  {/* Features List */}
                  <div className='space-y-1.5 pt-1'>
                    {deal.features.map((feat, idx) => (
                      <div key={idx} className='flex items-start gap-2 text-xs text-gray-600 dark:text-gray-300'>
                        <Check className='h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5' />
                        <span className='leading-tight'>{feat}</span>
                      </div>
                    ))}
                  </div>

                  {/* Tax Note */}
                  <div className='text-[10px] text-gray-400 italic pt-1'>
                    Tax: {deal.taxImplication}
                  </div>
                </div>

                {/* Bottom Action */}
                <div className='pt-4 mt-2 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between gap-3'>
                  <span className='text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1'>
                    <ShieldCheck className='h-3 w-3' /> Capital Safe & Regulated
                  </span>

                  {deal.sourceUrl ? (
                    <a
                      href={deal.sourceUrl}
                      target='_blank'
                      rel='noopener noreferrer'
                      className='inline-flex items-center gap-1.5 rounded-xl bg-blue-600 text-white px-4 py-2 text-xs font-bold shadow-md shadow-blue-500/20 hover:bg-blue-500 transition-all shrink-0'
                    >
                      <span>Invest Now</span>
                      <ExternalLink className='h-3.5 w-3.5' />
                    </a>
                  ) : (
                    <button
                      onClick={handleOpenModal}
                      className='inline-flex items-center gap-1.5 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 px-3.5 py-2 text-xs font-bold hover:bg-gray-200 transition-all shrink-0'
                    >
                      <span>Select Holding</span>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Feature-flagged High-Yield FD Partner Card */}
      <PartnerOfferCard
        moduleKey='HIGH_YIELD_FD'
        userFinancialContext={{
          currentAmount: fund?.currentAmount || 0,
          targetAmount: fund?.targetAmount || recommendation.target,
          monthsCovered: fund?.monthsCovered || 0,
        }}
      />

      {/* Update Balance Modal */}
      {isModalOpen && (
        <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/50 backdrop-blur-sm animate-in fade-in duration-200'>
          <div className='relative w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 p-6'>
            <div className='flex items-center justify-between pb-4 border-b border-gray-100 dark:border-gray-800'>
              <div className='flex items-center gap-2.5'>
                <div className='p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400'>
                  <ShieldCheck className='h-5 w-5' />
                </div>
                <div>
                  <h2 className='font-bold text-gray-900 dark:text-white text-base'>Update Emergency Reserve</h2>
                  <p className='text-xs text-gray-500'>Record how much you currently have saved</p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className='p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800'
              >
                <X className='h-5 w-5' />
              </button>
            </div>

            {error && (
              <div className='mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 text-rose-600 text-xs font-medium'>
                {error}
              </div>
            )}

            <form onSubmit={handleSave} className='mt-4 space-y-4'>
              <div>
                <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1'>
                  Current Saved Amount (₹) <span className='text-rose-500'>*</span>
                </label>
                <div className='relative'>
                  <span className='absolute left-3.5 top-2.5 font-bold text-gray-400 text-sm'>₹</span>
                  <input
                    type='number'
                    step='any'
                    min='0'
                    value={currentInput}
                    onChange={(e) => setCurrentInput(e.target.value)}
                    placeholder='e.g. 150000'
                    className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 pl-8 pr-3.5 py-2.5 text-sm font-mono font-bold text-gray-900 dark:text-white focus:border-blue-500 focus:outline-none'
                    required
                  />
                </div>
              </div>

              <div>
                <div className='flex items-center justify-between mb-1'>
                  <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300'>
                    Target Amount (₹)
                  </label>
                  {recommendation.target > 0 && (
                    <button
                      type='button'
                      onClick={() => setTargetInput(String(recommendation.target))}
                      className='text-[10px] text-blue-600 hover:underline font-bold'
                    >
                      Use Recommended: {formatINR(recommendation.target)}
                    </button>
                  )}
                </div>
                <div className='relative'>
                  <span className='absolute left-3.5 top-2.5 font-bold text-gray-400 text-sm'>₹</span>
                  <input
                    type='number'
                    step='any'
                    min='1'
                    value={targetInput}
                    onChange={(e) => setTargetInput(e.target.value)}
                    placeholder='e.g. 300000'
                    className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 pl-8 pr-3.5 py-2.5 text-sm font-mono font-bold text-gray-900 dark:text-white focus:border-blue-500 focus:outline-none'
                    required
                  />
                </div>
              </div>

              <div>
                <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1'>
                  Holding Instrument / Account
                </label>
                <select
                  value={instrument}
                  onChange={(e) => setInstrument(e.target.value)}
                  className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2.5 text-xs font-semibold text-gray-900 dark:text-white focus:border-blue-500 focus:outline-none'
                >
                  {INSTRUMENTS.map((inst) => (
                    <option key={inst} value={inst}>{inst}</option>
                  ))}
                </select>
              </div>

              <div className='pt-3 flex items-center justify-end gap-2.5 border-t border-gray-100 dark:border-gray-800'>
                <button
                  type='button'
                  onClick={() => setIsModalOpen(false)}
                  className='rounded-xl px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800'
                >
                  Cancel
                </button>
                <button
                  type='submit'
                  disabled={loading}
                  className='inline-flex items-center gap-1.5 rounded-xl bg-blue-600 text-white px-5 py-2 text-xs font-bold hover:bg-blue-500 disabled:opacity-50'
                >
                  {loading ? <><Loader2 className='h-3.5 w-3.5 animate-spin' /><span>Saving...</span></> : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
