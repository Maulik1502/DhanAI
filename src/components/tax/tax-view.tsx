'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Receipt,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  TrendingDown,
  ShieldCheck,
  Percent,
  ArrowRight,
  Landmark,
  Layers,
  Calendar,
  Wallet,
  Clock,
  HelpCircle,
  Save,
  Loader2,
  Check,
  Plus,
  ExternalLink,
  Shield,
  PiggyBank,
  Home,
  Building,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { StatCard } from '@/components/shared/stat-card';
import {
  compareTaxRegimes,
  formatINR,
  getCurrentFinancialYear,
  toMonthly,
} from '@/lib/calculators';
import { PartnerOfferCard } from '@/components/monetization/partner-offer-card';

type Props = {
  incomes: any[];
  expenses: any[];
  investments: any[];
  insurances: any[];
  taxProfile: any;
  user: any;
};

export function TaxView({
  incomes,
  expenses,
  investments,
  insurances,
  taxProfile,
  user,
}: Props) {
  // 1. Calculate Real Annual Gross Income & Real TDS
  const realAnnualGross = useMemo(() => {
    return incomes.reduce((sum, item) => sum + toMonthly(item.amount, item.frequency) * 12, 0);
  }, [incomes]);

  const realAnnualTds = useMemo(() => {
    return incomes.reduce((sum, item) => sum + toMonthly(item.tdsDeducted || 0, item.frequency) * 12, 0);
  }, [incomes]);

  // 2. Auto-detect itemized deductions directly from user holdings
  const elssItems = useMemo(() => investments.filter((i) => i.type === 'ELSS'), [investments]);
  const ppfItems = useMemo(() => investments.filter((i) => i.type === 'PPF'), [investments]);
  const termInsuranceItems = useMemo(() => insurances.filter((i) => i.type === 'TERM'), [insurances]);
  const healthInsuranceItems = useMemo(() => insurances.filter((i) => i.type === 'HEALTH'), [insurances]);
  const npsItems = useMemo(() => investments.filter((i) => i.type === 'NPS'), [investments]);
  const homeLoanItems = useMemo(() => expenses.filter((e) => e.category === 'EMI_HOME'), [expenses]);
  const rentItems = useMemo(() => expenses.filter((e) => e.category === 'RENT'), [expenses]);

  // Sums from real data
  const totalElss = elssItems.reduce((s, i) => s + (i.amount || 0), 0);
  const totalPpf = ppfItems.reduce((s, i) => s + (i.amount || 0), 0);
  const totalTerm = termInsuranceItems.reduce((s, i) => s + (i.premium || 0), 0);
  const auto80CTotal = Math.min(150000, totalElss + totalPpf + totalTerm);

  const auto80DTotal = Math.min(
    25000,
    healthInsuranceItems.reduce((s, i) => s + (i.premium || 0), 0)
  );

  const autoNpsTotal = Math.min(
    50000,
    npsItems.reduce((s, i) => s + (i.amount || 0), 0)
  );

  const autoHomeLoanInterest = useMemo(() => {
    const homeEmiAnnual = homeLoanItems.reduce((s, e) => s + toMonthly(e.amount, e.frequency) * 12, 0);
    return Math.min(200000, Math.round(homeEmiAnnual * 0.6));
  }, [homeLoanItems]);

  const autoHra = useMemo(() => {
    return rentItems.reduce((s, e) => s + toMonthly(e.amount, e.frequency) * 12, 0);
  }, [rentItems]);

  // Optional manual additions (for EPF on salary slip or tuition fees)
  const [extraEpf, setExtraEpf] = useState<number>(0);
  const [showManualExtras, setShowManualExtras] = useState(false);

  // Selected regime from user record / profile (defaults to user's saved choice)
  const initialRegime = (taxProfile?.regime || user?.taxRegime || 'NEW') as 'NEW' | 'OLD';
  const [selectedRegime, setSelectedRegime] = useState<'NEW' | 'OLD'>(initialRegime);
  const [saveMessage, setSaveMessage] = useState('');

  // State to toggle inspection of Old Regime deductions when on New Regime
  const [showOldRegimeDeductions, setShowOldRegimeDeductions] = useState(false);

  // Combined final deductions for comparison
  const effective80C = Math.min(150000, auto80CTotal + extraEpf);

  // 3. Compute live comparison using exact Budget 2024 slabs
  const comparison = useMemo(() => {
    return compareTaxRegimes(realAnnualGross, {
      section80C: effective80C,
      section80D: auto80DTotal,
      npsAdditional: autoNpsTotal,
      homeLoanInterest: autoHomeLoanInterest,
      hra: autoHra,
    });
  }, [realAnnualGross, effective80C, auto80DTotal, autoNpsTotal, autoHomeLoanInterest, autoHra]);

  // Tax for user's SELECTED regime
  const selectedTax = selectedRegime === 'NEW' ? comparison.newTax : comparison.oldTax;
  const netTaxDue = selectedTax - realAnnualTds;
  const isRefund = netTaxDue < 0;
  const refundAmount = Math.abs(netTaxDue);

  // 80C Progress
  const limit80C = 150000;
  const pct80C = Math.min(100, Math.round((effective80C / limit80C) * 100));

  const handleRegimeChange = async (newRegime: 'NEW' | 'OLD') => {
    setSelectedRegime(newRegime);
    try {
      await fetch('/api/tax', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          grossIncome: realAnnualGross,
          deductions80C: effective80C,
          deductions80D: auto80DTotal,
          npsAdditional: autoNpsTotal,
          homeLoanInterest: autoHomeLoanInterest,
          hraDeduction: autoHra,
          regime: newRegime,
        }),
      });
      setSaveMessage(`Active tax regime set to ${newRegime === 'NEW' ? 'New Tax Regime' : 'Old Tax Regime'}!`);
      setTimeout(() => setSaveMessage(''), 3500);
    } catch {}
  };

  return (
    <div className='space-y-6 pb-8'>
      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
        <div>
          <span className='rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold px-2.5 py-0.5 inline-flex items-center gap-1'>
            <Receipt className='h-3 w-3' /> AUTOMATED TAX OPTIMIZER
          </span>
          <h1 className='text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight mt-1'>
            Tax Optimization Engine
          </h1>
          <p className='text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1 flex items-center gap-1.5'>
            <Sparkles className='h-3.5 w-3.5 text-blue-500' />
            100% Auto-Synced from your Incomes, Insurances, Investments & EMIs
          </p>
        </div>

        <div className='flex items-center gap-2.5'>
          <button
            onClick={() => {
              const el = document.getElementById('ai-tax-advisory');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }}
            className='inline-flex items-center gap-1.5 rounded-xl bg-dhan-gradient px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-blue-500/20 hover:opacity-95 transition-all cursor-pointer'
          >
            <Sparkles className='h-3.5 w-3.5' />
            <span>AI Tax Advisory</span>
          </button>
        </div>
      </div>

      {saveMessage && (
        <div className='p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold animate-in fade-in duration-150 flex items-center gap-2'>
          <Check className='h-4 w-4 text-emerald-600' />
          <span>{saveMessage}</span>
        </div>
      )}

      {/* Prominent Active Selected Regime Banner */}
      <div className='p-4 rounded-2xl bg-gradient-to-r from-blue-50/90 to-indigo-50/90 dark:from-blue-950/40 dark:to-indigo-950/40 border border-blue-200/80 dark:border-blue-800/60 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4'>
        <div className='flex items-start sm:items-center gap-3'>
          <div className='p-2.5 rounded-xl bg-blue-600 text-white shadow-md shadow-blue-500/30 shrink-0'>
            <ShieldCheck className='h-5 w-5' />
          </div>
          <div>
            <div className='flex items-center gap-2 flex-wrap'>
              <span className='text-[10px] font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/60 px-2 py-0.5 rounded-md'>
                Your Active Selection
              </span>
              {selectedRegime === comparison.recommended ? (
                <span className='text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-900/60 px-2 py-0.5 rounded-md flex items-center gap-1'>
                  <CheckCircle2 className='h-3 w-3' /> Optimal Choice (Lowest Tax)
                </span>
              ) : (
                <span className='text-[10px] font-bold text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/60 px-2 py-0.5 rounded-md flex items-center gap-1'>
                  <AlertCircle className='h-3 w-3' /> Save {formatINR(comparison.savings)} by switching to {comparison.recommended} Regime
                </span>
              )}
            </div>
            <p className='text-sm sm:text-base font-extrabold text-gray-900 dark:text-white mt-1'>
              {selectedRegime === 'NEW' ? 'New Tax Regime (Section 115BAC)' : 'Old Tax Regime (Exemption & Deduction Based)'}
            </p>
            <p className='text-xs text-gray-500 dark:text-gray-400 mt-0.5'>
              Your current estimated tax liability under this selection is <strong className='font-mono text-gray-900 dark:text-white'>{formatINR(selectedTax)}</strong>
            </p>
          </div>
        </div>

        {/* 1-Click Regime Switcher */}
        <div className='flex items-center gap-1.5 p-1 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shrink-0 self-start sm:self-auto shadow-xs'>
          <button
            onClick={() => handleRegimeChange('NEW')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              selectedRegime === 'NEW'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            {selectedRegime === 'NEW' && <Check className='h-3.5 w-3.5' />}
            <span>New Regime</span>
          </button>
          <button
            onClick={() => handleRegimeChange('OLD')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              selectedRegime === 'OLD'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            {selectedRegime === 'OLD' && <Check className='h-3.5 w-3.5' />}
            <span>Old Regime</span>
          </button>
        </div>
      </div>

      {/* 4 Precise Stat Cards */}
      <div className='grid grid-cols-2 lg:grid-cols-4 gap-4'>
        <StatCard
          label='Annual Gross Income'
          value={formatINR(realAnnualGross)}
          tone='blue'
          icon={Receipt}
          helper={`${incomes.length} stream(s) verified`}
        />
        <StatCard
          label='Your Selected Regime'
          value={`${selectedRegime} Regime`}
          tone={selectedRegime === comparison.recommended ? 'green' : 'amber'}
          icon={ShieldCheck}
          helper={
            selectedRegime === comparison.recommended
              ? 'Matches lowest tax liability'
              : `AI recommends ${comparison.recommended} (save ${formatINR(comparison.savings)})`
          }
        />
        <StatCard
          label='TDS Already Cut (26AS)'
          value={formatINR(realAnnualTds)}
          tone='amber'
          icon={Landmark}
          helper='Pre-paid tax credit'
        />
        <StatCard
          label={isRefund ? 'Expected Tax Refund' : 'Net Tax Payable'}
          value={isRefund ? `+${formatINR(refundAmount)}` : formatINR(netTaxDue)}
          tone={isRefund ? 'green' : netTaxDue > 0 ? 'amber' : 'purple'}
          icon={isRefund ? CheckCircle2 : AlertCircle}
          helper={isRefund ? 'Claim refund in ITR' : 'Liability after TDS credit'}
        />
      </div>

      {/* Precise AI Tax Advisory & Strategy Engine */}
      <div id='ai-tax-advisory' className='glass-card p-5 sm:p-6 border border-gray-200/80 dark:border-gray-800/80 shadow-xs rounded-2xl space-y-4'>
        <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-gray-100 dark:border-gray-800'>
          <div className='flex items-center gap-2.5'>
            <div className='p-2 rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400 shrink-0'>
              <Sparkles className='h-5 w-5' />
            </div>
            <div>
              <div className='flex items-center gap-2 flex-wrap'>
                <h3 className='font-extrabold text-gray-900 dark:text-white text-base tracking-tight'>
                  AI Tax Advisory & Optimization Plan
                </h3>
                <span className='rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 text-[10px] font-extrabold px-2.5 py-0.5'>
                  ACTIVE REGIME: {selectedRegime}
                </span>
                {selectedRegime === comparison.recommended ? (
                  <span className='rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold px-2 py-0.5 flex items-center gap-1'>
                    <CheckCircle2 className='h-3 w-3' /> Optimal Regime
                  </span>
                ) : (
                  <span className='rounded-full bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 text-[10px] font-bold px-2 py-0.5 flex items-center gap-1'>
                    <AlertCircle className='h-3 w-3' /> Save {formatINR(comparison.savings)} by switching
                  </span>
                )}
              </div>
              <p className='text-xs text-gray-500 dark:text-gray-400 mt-0.5'>
                Tailored for FY {getCurrentFinancialYear()} based on {formatINR(realAnnualGross)} gross income, {formatINR(realAnnualTds)} TDS credits & portfolio
              </p>
            </div>
          </div>

          <div className='flex items-center gap-2'>
            <span className='inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800'>
              <Sparkles className='h-3.5 w-3.5' />
              <span>AI Tax Optimizer Active</span>
            </span>
          </div>
        </div>

        {/* Advisory Recommendations Grid */}
        <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-1'>
          {/* Card 1: Regime Optimization Advice */}
          <div
            className={`p-4 rounded-xl border flex flex-col justify-between space-y-3 transition-all ${
              selectedRegime === comparison.recommended
                ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/20'
                : 'border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/20'
            }`}
          >
            <div className='space-y-2'>
              <div className='flex items-center justify-between'>
                <span
                  className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                    selectedRegime === comparison.recommended
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/80 dark:text-emerald-200'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-900/80 dark:text-amber-200'
                  }`}
                >
                  {selectedRegime === comparison.recommended ? 'Regime Verified' : 'Regime Alert'}
                </span>
              </div>
              <h4
                className={`text-xs sm:text-sm font-bold leading-snug ${
                  selectedRegime === comparison.recommended
                    ? 'text-emerald-950 dark:text-emerald-200'
                    : 'text-amber-950 dark:text-amber-200'
                }`}
              >
                {selectedRegime === comparison.recommended
                  ? `${selectedRegime === 'NEW' ? 'New Tax Regime' : 'Old Tax Regime'} is your most optimal choice`
                  : `Switching to ${comparison.recommended} Regime saves you ${formatINR(comparison.savings)}`}
              </h4>
              <p className='text-xs text-gray-600 dark:text-gray-300 leading-relaxed'>
                {selectedRegime === 'NEW'
                  ? selectedRegime === comparison.recommended
                    ? `Under Section 115BAC, you benefit from a flat ₹75,000 standard deduction and lower slab rates. Net tax is ${formatINR(
                        comparison.newTax
                      )} (effective rate ${comparison.newResult.effectiveRate.toFixed(1)}%). You save ${formatINR(
                        comparison.savings
                      )} without lock-in investments.`
                    : `You currently have ${formatINR(
                        50000 + effective80C + auto80DTotal + autoNpsTotal + autoHomeLoanInterest + autoHra
                      )} in eligible deductions. Switching to Old Regime would lower your taxable income and save you ${formatINR(
                        comparison.savings
                      )}.`
                  : selectedRegime === comparison.recommended
                  ? `Your high deductions (${formatINR(
                      50000 + effective80C + auto80DTotal + autoNpsTotal + autoHomeLoanInterest + autoHra
                    )}) beat the New Regime breakeven. Old Regime saves you ${formatINR(comparison.savings)}.`
                  : `Even with your current deductions, the revised Budget 2024 New Regime slabs are more beneficial. Switching to New Regime saves ${formatINR(
                      comparison.savings
                    )}.`}
              </p>
            </div>

            {selectedRegime !== comparison.recommended && (
              <div className='pt-1'>
                <button
                  onClick={() => handleRegimeChange(comparison.recommended as 'NEW' | 'OLD')}
                  className='inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-amber-600 hover:bg-amber-500 shadow-xs transition-all'
                >
                  <span>Switch to {comparison.recommended} Regime</span>
                  <ArrowRight className='h-3 w-3' />
                </button>
              </div>
            )}
          </div>

          {/* Card 2: TDS Credit & Filing Guidance */}
          <div
            className={`p-4 rounded-xl border flex flex-col justify-between space-y-3 transition-all ${
              isRefund
                ? 'border-blue-200 dark:border-blue-900/60 bg-blue-50/60 dark:bg-blue-950/20'
                : netTaxDue > 10000
                ? 'border-purple-200 dark:border-purple-900/60 bg-purple-50/60 dark:bg-purple-950/20'
                : 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/20'
            }`}
          >
            <div className='space-y-2'>
              <div className='flex items-center justify-between'>
                <span
                  className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                    isRefund
                      ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/80 dark:text-blue-200'
                      : netTaxDue > 10000
                      ? 'bg-purple-100 text-purple-800 dark:bg-purple-900/80 dark:text-purple-200'
                      : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/80 dark:text-emerald-200'
                  }`}
                >
                  {isRefund ? 'ITR Refund Pending' : netTaxDue > 10000 ? 'Advance Tax Due' : 'TDS Fully Balanced'}
                </span>
              </div>
              <h4
                className={`text-xs sm:text-sm font-bold leading-snug ${
                  isRefund
                    ? 'text-blue-950 dark:text-blue-200'
                    : netTaxDue > 10000
                    ? 'text-purple-950 dark:text-purple-200'
                    : 'text-emerald-950 dark:text-emerald-200'
                }`}
              >
                {isRefund
                  ? `Expected Tax Refund: ${formatINR(refundAmount)}`
                  : netTaxDue > 10000
                  ? `Remaining Tax: ${formatINR(netTaxDue)}`
                  : 'Zero Net Tax Payable'}
              </h4>
              <p className='text-xs text-gray-600 dark:text-gray-300 leading-relaxed'>
                {isRefund
                  ? `Form 26AS shows ${formatINR(realAnnualTds)} pre-paid TDS credits vs ${formatINR(
                      selectedTax
                    )} computed tax under ${selectedRegime} Regime. File your ITR before July 31st to get ${formatINR(
                      refundAmount
                    )} credited directly to your bank.`
                  : netTaxDue > 10000
                  ? `TDS covered ${formatINR(realAnnualTds)}. Because remaining liability (${formatINR(
                      netTaxDue
                    )}) exceeds ₹10,000, advance tax installments (Sec 208/211) apply to prevent interest under Section 234B/234C.`
                  : `Your ${formatINR(realAnnualTds)} TDS credits completely cover your estimated tax liability of ${formatINR(
                      selectedTax
                    )}. No self-assessment tax or advance tax installments required.`}
              </p>
            </div>

            <div className='pt-1'>
              <Link
                href='/wealth'
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white shadow-xs transition-all ${
                  isRefund ? 'bg-blue-600 hover:bg-blue-500' : 'bg-gray-800 hover:bg-gray-700'
                }`}
              >
                <span>{isRefund ? 'Verify Bank for Direct Refund' : 'Check Linked Bank Accounts'}</span>
                <ArrowRight className='h-3 w-3' />
              </Link>
            </div>
          </div>

          {/* Card 3: Regime-Specific Tactical Guidance */}
          <div className='p-4 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/60 dark:bg-blue-950/20 flex flex-col justify-between space-y-3 transition-all'>
            <div className='space-y-2'>
              <div className='flex items-center justify-between'>
                <span className='text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 dark:bg-blue-900/80 dark:text-blue-200'>
                  {selectedRegime === 'NEW' ? 'New Regime Strategy' : 'Deduction Optimizer'}
                </span>
              </div>
              <h4 className='text-xs sm:text-sm font-bold leading-snug text-blue-950 dark:text-blue-200'>
                {selectedRegime === 'NEW'
                  ? realAnnualGross <= 775000
                    ? '100% Tax Rebate under Section 87A'
                    : 'Zero Lock-In Advantage'
                  : 'Old Regime Tax Saving Potential'}
              </h4>
              <p className='text-xs text-gray-600 dark:text-gray-300 leading-relaxed'>
                {selectedRegime === 'NEW'
                  ? realAnnualGross <= 775000
                    ? `With gross income ${formatINR(realAnnualGross)} minus ₹75,000 standard deduction, your taxable income is ${formatINR(
                        Math.max(0, realAnnualGross - 75000)
                      )}. Full rebate applies under Section 87A!`
                    : `Under New Regime, you don't need lock-in products (3-year ELSS or 15-year PPF) just for tax. Deploy monthly surplus into flexible index funds, emergency liquid buffer, or high-yield accounts.`
                  : Math.max(0, 150000 - effective80C) > 0
                  ? `You have ${formatINR(
                      150000 - effective80C
                    )} unutilized space in Section 80C. Adding ELSS or PPF will save tax in your marginal bracket.`
                  : Math.max(0, 50000 - autoNpsTotal) > 0
                  ? `Your 80C is filled! You can claim an extra ${formatINR(
                      50000 - autoNpsTotal
                    )} deduction exclusively via NPS Tier-1 under Section 80CCD(1B).`
                  : `Your 80C, 80D, and NPS deductions are thoroughly optimized. Ensure all receipts and Form 12BB are furnished to your employer.`}
              </p>
            </div>

            <div className='pt-1'>
              <Link
                href='/investments'
                className='inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 shadow-xs transition-all'
              >
                <span>{selectedRegime === 'NEW' ? 'Explore Mutual Fund SIPs' : 'Add Tax Saving Investment'}</span>
                <ArrowRight className='h-3 w-3' />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Side-by-Side Regime Comparison */}
      <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
        {/* NEW REGIME CARD */}
        <div
          className={`glass-card p-6 border relative overflow-hidden rounded-2xl transition-all ${
            selectedRegime === 'NEW'
              ? 'border-blue-500/80 shadow-md ring-2 ring-blue-500/30 bg-blue-50/10 dark:bg-blue-950/20'
              : comparison.recommended === 'NEW'
              ? 'border-emerald-500/60'
              : 'border-gray-200/80 dark:border-gray-800/80'
          }`}
        >
          {/* Badges */}
          <div className='flex items-center gap-1.5 absolute top-3 right-3'>
            {selectedRegime === 'NEW' && (
              <span className='rounded-full bg-blue-600 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-xs flex items-center gap-1'>
                <Check className='h-3 w-3' /> YOUR SELECTION
              </span>
            )}
            {comparison.recommended === 'NEW' && (
              <span className='rounded-full bg-emerald-500 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-xs flex items-center gap-1'>
                <CheckCircle2 className='h-3 w-3' /> RECOMMENDED
              </span>
            )}
          </div>

          <div className='space-y-3 pt-2'>
            <span className='text-xs font-semibold text-gray-500 uppercase tracking-wider'>
              Budget 2024 Revised Slabs
            </span>
            <h2 className='text-xl font-bold text-gray-900 dark:text-white'>New Tax Regime (Sec 115BAC)</h2>
            <div className='py-2'>
              <span className='text-xs text-gray-400'>Computed Total Tax</span>
              <p className='text-3xl font-extrabold font-mono text-gray-900 dark:text-white tracking-tight'>
                {formatINR(comparison.newTax)}
              </p>
              <p className='text-xs text-gray-500 mt-0.5'>
                Effective Tax Rate: <strong className='font-mono'>{comparison.newResult.effectiveRate.toFixed(2)}%</strong>
              </p>
            </div>

            <div className='p-3 rounded-xl bg-gray-50 dark:bg-gray-800/60 space-y-1.5 text-xs'>
              <div className='flex justify-between'>
                <span className='text-gray-500'>Standard Deduction:</span>
                <span className='font-mono font-bold text-emerald-600 dark:text-emerald-400'>-₹75,000</span>
              </div>
              <div className='flex justify-between'>
                <span className='text-gray-500'>Taxable Income:</span>
                <span className='font-mono font-bold text-gray-900 dark:text-white'>{formatINR(comparison.newResult.taxableIncome)}</span>
              </div>
              <div className='flex justify-between'>
                <span className='text-gray-500'>TDS Credit (Form 26AS):</span>
                <span className='font-mono font-bold text-blue-600'>-{formatINR(realAnnualTds)}</span>
              </div>
              <div className='flex justify-between pt-1 border-t border-gray-200 dark:border-gray-700 font-bold'>
                <span>Net Payable / (Refund):</span>
                <span className={`font-mono ${comparison.newTax - realAnnualTds < 0 ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {comparison.newTax - realAnnualTds < 0 ? `+${formatINR(Math.abs(comparison.newTax - realAnnualTds))} (Refund)` : formatINR(comparison.newTax - realAnnualTds)}
                </span>
              </div>
            </div>

            <ul className='space-y-1.5 text-xs text-gray-600 dark:text-gray-400 pt-2 border-t border-gray-100 dark:border-gray-800'>
              <li className='flex items-center gap-2'>
                <CheckCircle2 className='h-3.5 w-3.5 text-emerald-500' />
                <span>₹75,000 Standard Deduction included automatically</span>
              </li>
              <li className='flex items-center gap-2'>
                <CheckCircle2 className='h-3.5 w-3.5 text-emerald-500' />
                <span>Section 87A Rebate: NIL tax for taxable income up to ₹7,00,000</span>
              </li>
              <li className='flex items-center gap-2'>
                <CheckCircle2 className='h-3.5 w-3.5 text-emerald-500' />
                <span>Budget 2024 Slabs (3-7L: 5%, 7-10L: 10%, 10-12L: 15%, 12-15L: 20%, &gt;15L: 30%)</span>
              </li>
            </ul>

            {/* Action button */}
            <div className='pt-2'>
              {selectedRegime === 'NEW' ? (
                <span className='w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 text-xs font-bold cursor-default'>
                  <Check className='h-4 w-4' /> Currently Selected Regime
                </span>
              ) : (
                <button
                  onClick={() => handleRegimeChange('NEW')}
                  className='w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-gray-100 hover:bg-blue-600 hover:text-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-xs font-bold transition-all'
                >
                  Select New Regime
                </button>
              )}
            </div>
          </div>
        </div>

        {/* OLD REGIME CARD */}
        <div
          className={`glass-card p-6 border relative overflow-hidden rounded-2xl transition-all ${
            selectedRegime === 'OLD'
              ? 'border-blue-500/80 shadow-md ring-2 ring-blue-500/30 bg-blue-50/10 dark:bg-blue-950/20'
              : comparison.recommended === 'OLD'
              ? 'border-emerald-500/60'
              : 'border-gray-200/80 dark:border-gray-800/80'
          }`}
        >
          {/* Badges */}
          <div className='flex items-center gap-1.5 absolute top-3 right-3'>
            {selectedRegime === 'OLD' && (
              <span className='rounded-full bg-blue-600 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-xs flex items-center gap-1'>
                <Check className='h-3 w-3' /> YOUR SELECTION
              </span>
            )}
            {comparison.recommended === 'OLD' && (
              <span className='rounded-full bg-emerald-500 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-xs flex items-center gap-1'>
                <CheckCircle2 className='h-3 w-3' /> RECOMMENDED
              </span>
            )}
          </div>

          <div className='space-y-3 pt-2'>
            <span className='text-xs font-semibold text-gray-500 uppercase tracking-wider'>
              Deduction & Exemption Heavy
            </span>
            <h2 className='text-xl font-bold text-gray-900 dark:text-white'>Old Tax Regime</h2>
            <div className='py-2'>
              <span className='text-xs text-gray-400'>Computed Total Tax</span>
              <p className='text-3xl font-extrabold font-mono text-gray-900 dark:text-white tracking-tight'>
                {formatINR(comparison.oldTax)}
              </p>
              <p className='text-xs text-gray-500 mt-0.5'>
                Effective Tax Rate: <strong className='font-mono'>{comparison.oldResult.effectiveRate.toFixed(2)}%</strong>
              </p>
            </div>

            <div className='p-3 rounded-xl bg-gray-50 dark:bg-gray-800/60 space-y-1.5 text-xs'>
              <div className='flex justify-between'>
                <span className='text-gray-500'>Auto Deductions Applied:</span>
                <span className='font-mono font-bold text-emerald-600 dark:text-emerald-400'>
                  -{formatINR(50000 + effective80C + auto80DTotal + autoNpsTotal + autoHomeLoanInterest + autoHra)}
                </span>
              </div>
              <div className='flex justify-between'>
                <span className='text-gray-500'>Taxable Income:</span>
                <span className='font-mono font-bold text-gray-900 dark:text-white'>{formatINR(comparison.oldResult.taxableIncome)}</span>
              </div>
              <div className='flex justify-between'>
                <span className='text-gray-500'>TDS Credit (Form 26AS):</span>
                <span className='font-mono font-bold text-blue-600'>-{formatINR(realAnnualTds)}</span>
              </div>
              <div className='flex justify-between pt-1 border-t border-gray-200 dark:border-gray-700 font-bold'>
                <span>Net Payable / (Refund):</span>
                <span className={`font-mono ${comparison.oldTax - realAnnualTds < 0 ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {comparison.oldTax - realAnnualTds < 0 ? `+${formatINR(Math.abs(comparison.oldTax - realAnnualTds))} (Refund)` : formatINR(comparison.oldTax - realAnnualTds)}
                </span>
              </div>
            </div>

            <ul className='space-y-1.5 text-xs text-gray-600 dark:text-gray-400 pt-2 border-t border-gray-100 dark:border-gray-800'>
              <li className='flex items-center gap-2'>
                <CheckCircle2 className='h-3.5 w-3.5 text-blue-500' />
                <span>₹50,000 Standard Deduction</span>
              </li>
              <li className='flex items-center gap-2'>
                <CheckCircle2 className='h-3.5 w-3.5 text-blue-500' />
                <span>80C (up to ₹1.50L) + 80D (Health Insurance)</span>
              </li>
              <li className='flex items-center gap-2'>
                <CheckCircle2 className='h-3.5 w-3.5 text-blue-500' />
                <span>NPS ₹50K + Home Loan Interest ₹2L + HRA</span>
              </li>
            </ul>

            {/* Action button */}
            <div className='pt-2'>
              {selectedRegime === 'OLD' ? (
                <span className='w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 text-xs font-bold cursor-default'>
                  <Check className='h-4 w-4' /> Currently Selected Regime
                </span>
              ) : (
                <button
                  onClick={() => handleRegimeChange('OLD')}
                  className='w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-gray-100 hover:bg-blue-600 hover:text-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-xs font-bold transition-all'
                >
                  Select Old Regime
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Advance Tax Compliance Tracker (Section 208/211) */}
      <div className='glass-card p-6 border border-gray-200/80 dark:border-gray-800/80 space-y-4 rounded-2xl'>
        <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-gray-100 dark:border-gray-800'>
          <div className='flex items-center gap-2'>
            <div className='p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400'>
              <Clock className='h-4 w-4' />
            </div>
            <div>
              <h3 className='font-bold text-gray-900 dark:text-white text-base'>
                Advance Tax Installment Schedule (Section 208/211)
              </h3>
              <p className='text-xs text-gray-500'>
                Mandatory if net tax liability under your chosen regime exceeds ₹10,000 per financial year
              </p>
            </div>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${netTaxDue > 10000 ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'}`}>
            {netTaxDue > 10000 ? 'Advance Tax Applicable' : 'Fully Covered by TDS'}
          </span>
        </div>

        {netTaxDue > 10000 ? (
          <div className='grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs'>
            {[
              { quarter: '1st Installment (15%)', date: 'Due by June 15', amount: netTaxDue * 0.15 },
              { quarter: '2nd Installment (45%)', date: 'Due by Sept 15', amount: netTaxDue * 0.45 },
              { quarter: '3rd Installment (75%)', date: 'Due by Dec 15', amount: netTaxDue * 0.75 },
              { quarter: '4th Installment (100%)', date: 'Due by March 15', amount: netTaxDue },
            ].map((q) => (
              <div key={q.quarter} className='p-3.5 rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/40 space-y-1'>
                <span className='text-[10px] text-gray-400 font-bold uppercase'>{q.quarter}</span>
                <p className='font-mono font-bold text-base text-gray-900 dark:text-white'>{formatINR(q.amount)}</p>
                <p className='text-[11px] text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1'>
                  <Calendar className='h-3 w-3' /> {q.date}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className='p-4 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/40 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2.5 font-medium'>
            <CheckCircle2 className='h-5 w-5 text-emerald-600 shrink-0' />
            <span>
              <strong>Zero Advance Tax Obligation:</strong> Under your chosen {selectedRegime} Regime, your tax liability of {formatINR(selectedTax)} is completely satisfied by {formatINR(realAnnualTds)} in TDS deductions cut at source.
            </span>
          </div>
        )}
      </div>

      {/* DEDUCTIONS SECTION: CONDITIONED ON SELECTED REGIME */}
      {selectedRegime === 'NEW' ? (
        <div className='glass-card p-6 border border-gray-200/80 dark:border-gray-800/80 rounded-2xl space-y-4'>
          <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4'>
            <div className='flex items-start gap-3'>
              <div className='p-2.5 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5'>
                <CheckCircle2 className='h-5 w-5' />
              </div>
              <div>
                <div className='flex items-center gap-2 flex-wrap'>
                  <span className='rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 text-[10px] font-extrabold px-2.5 py-0.5'>
                    NEW TAX REGIME ACTIVE (SECTION 115BAC)
                  </span>
                  <span className='text-[10px] font-bold text-gray-400'>
                    Zero Deduction Proofs Required
                  </span>
                </div>
                <h3 className='font-bold text-gray-900 dark:text-white text-base mt-1'>
                  No Chapter VI-A Deductions Required Under New Regime
                </h3>
                <p className='text-xs text-gray-500 dark:text-gray-400 mt-0.5 max-w-2xl leading-relaxed'>
                  Under your chosen <strong>New Tax Regime</strong>, itemized deductions (Section 80C, 80D health insurance, HRA, and Home Loan interest) are <strong>not applicable</strong>. You instead automatically receive a flat <strong>₹75,000 Standard Deduction</strong> and <strong>Zero Tax up to ₹7,00,000</strong> with significantly lower tax slabs.
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowOldRegimeDeductions(!showOldRegimeDeductions)}
              className='text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline shrink-0 self-start sm:self-auto flex items-center gap-1'
            >
              {showOldRegimeDeductions ? 'Hide Old Regime Deduction Analysis' : 'Inspect Old Regime Deductions & Breakeven'}
            </button>
          </div>

          {/* Collapsible Inspection of Old Regime Deductions */}
          {showOldRegimeDeductions && (
            <div className='pt-4 border-t border-gray-100 dark:border-gray-800 space-y-5 animate-in fade-in duration-200'>
              <div className='p-3.5 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 text-xs text-amber-800 dark:text-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3'>
                <span>
                  💡 <strong>Old Regime Breakeven Analysis:</strong> Your tracked portfolio deductions total{' '}
                  <strong className='font-mono font-bold'>{formatINR(effective80C + auto80DTotal + autoNpsTotal + autoHomeLoanInterest + autoHra)}</strong>.
                  {comparison.recommended === 'NEW' ? (
                    <> Even with these deductions, the <strong>New Regime saves you {formatINR(comparison.savings)} more</strong>.</>
                  ) : (
                    <> Because you have high deductions, the <strong>Old Regime would save you {formatINR(comparison.savings)}</strong>.</>
                  )}
                </span>
                {comparison.recommended === 'OLD' && (
                  <button
                    onClick={() => handleRegimeChange('OLD')}
                    className='px-3 py-1.5 rounded-lg bg-amber-600 text-white font-bold text-xs shrink-0 hover:bg-amber-500'
                  >
                    Switch to Old Regime
                  </button>
                )}
              </div>

              {/* 5 Itemized Cards shown when user explicitly inspects */}
              <div className='grid grid-cols-1 md:grid-cols-2 gap-4 text-xs'>
                {/* 1. Section 80C */}
                <div className='p-4 rounded-xl border border-gray-100 dark:border-gray-800 bg-white/70 dark:bg-gray-800/40 space-y-2.5'>
                  <div className='flex justify-between items-center'>
                    <span className='font-bold text-gray-900 dark:text-white'>Section 80C (ELSS, PPF, Term Insurance)</span>
                    <span className='font-mono font-bold text-emerald-600'>{formatINR(effective80C)}</span>
                  </div>
                  <div className='space-y-1 text-[11px] text-gray-500'>
                    {elssItems.map((i) => <div key={i.id} className='flex justify-between'><span>ELSS: {i.name}</span><span className='font-mono'>{formatINR(i.amount)}</span></div>)}
                    {ppfItems.map((i) => <div key={i.id} className='flex justify-between'><span>PPF: {i.name}</span><span className='font-mono'>{formatINR(i.amount)}</span></div>)}
                    {termInsuranceItems.map((i) => <div key={i.id} className='flex justify-between'><span>Term Life: {i.provider || 'Cover'}</span><span className='font-mono'>{formatINR(i.premium)}</span></div>)}
                    {elssItems.length === 0 && ppfItems.length === 0 && termInsuranceItems.length === 0 && <span className='italic text-gray-400'>No 80C holdings tracked</span>}
                  </div>
                </div>

                {/* 2. Section 80D */}
                <div className='p-4 rounded-xl border border-gray-100 dark:border-gray-800 bg-white/70 dark:bg-gray-800/40 space-y-2.5'>
                  <div className='flex justify-between items-center'>
                    <span className='font-bold text-gray-900 dark:text-white'>Section 80D (Health Insurance)</span>
                    <span className='font-mono font-bold text-blue-600'>{formatINR(auto80DTotal)}</span>
                  </div>
                  <div className='space-y-1 text-[11px] text-gray-500'>
                    {healthInsuranceItems.map((i) => <div key={i.id} className='flex justify-between'><span>Health: {i.provider || 'Policy'}</span><span className='font-mono'>{formatINR(i.premium)}</span></div>)}
                    {healthInsuranceItems.length === 0 && <span className='italic text-gray-400'>No health policy tracked</span>}
                  </div>
                </div>

                {/* 3. Section 80CCD(1B) NPS */}
                <div className='p-4 rounded-xl border border-gray-100 dark:border-gray-800 bg-white/70 dark:bg-gray-800/40 space-y-2.5'>
                  <div className='flex justify-between items-center'>
                    <span className='font-bold text-gray-900 dark:text-white'>Section 80CCD(1B) (NPS)</span>
                    <span className='font-mono font-bold text-purple-600'>{formatINR(autoNpsTotal)}</span>
                  </div>
                  <div className='space-y-1 text-[11px] text-gray-500'>
                    {npsItems.map((i) => <div key={i.id} className='flex justify-between'><span>NPS: {i.name}</span><span className='font-mono'>{formatINR(i.amount)}</span></div>)}
                    {npsItems.length === 0 && <span className='italic text-gray-400'>No NPS contributions tracked</span>}
                  </div>
                </div>

                {/* 4. Section 24(b) Home Loan */}
                <div className='p-4 rounded-xl border border-gray-100 dark:border-gray-800 bg-white/70 dark:bg-gray-800/40 space-y-2.5'>
                  <div className='flex justify-between items-center'>
                    <span className='font-bold text-gray-900 dark:text-white'>Section 24(b) (Home Loan Interest)</span>
                    <span className='font-mono font-bold text-amber-600'>{formatINR(autoHomeLoanInterest)}</span>
                  </div>
                  <div className='space-y-1 text-[11px] text-gray-500'>
                    {homeLoanItems.map((i) => <div key={i.id} className='flex justify-between'><span>{i.name}</span><span className='font-mono'>{formatINR(Math.round(toMonthly(i.amount, i.frequency) * 12 * 0.6))} int.</span></div>)}
                    {homeLoanItems.length === 0 && <span className='italic text-gray-400'>No home loan EMI tracked</span>}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* OLD REGIME: Active Deductions Breakdown */
        <div className='glass-card p-6 border border-gray-200/80 dark:border-gray-800/80 space-y-6 rounded-2xl'>
          <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-gray-100 dark:border-gray-800'>
            <div>
              <div className='flex items-center gap-2'>
                <span className='rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold px-2.5 py-0.5 flex items-center gap-1'>
                  <CheckCircle2 className='h-3 w-3' /> ACTIVE UNDER OLD REGIME
                </span>
              </div>
              <h3 className='font-extrabold text-gray-900 dark:text-white text-base tracking-tight mt-1'>
                Auto-Detected Tax Deductions Breakdown
              </h3>
              <p className='text-xs text-gray-500'>
                These deductions directly reduce your taxable income under your selected Old Tax Regime.
              </p>
            </div>

            <button
              onClick={() => setShowManualExtras(!showManualExtras)}
              className='text-xs font-bold text-blue-600 hover:underline flex items-center gap-1 self-start sm:self-auto'
            >
              {showManualExtras ? 'Hide Additional Salary EPF' : '+ Add Employer EPF / Tuition Fee'}
            </button>
          </div>

          {/* Optional Manual EPF Slip-in Form */}
          {showManualExtras && (
            <div className='p-4 rounded-xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/40 space-y-2 animate-in fade-in duration-150'>
              <label className='block text-xs font-bold text-blue-900 dark:text-blue-200'>
                Employer EPF / Children Tuition Fees (₹)
              </label>
              <p className='text-[11px] text-gray-500'>
                Enter employee EPF deducted on your monthly payslip or school fees to claim under Section 80C.
              </p>
              <div className='relative w-64'>
                <span className='absolute left-3 top-2 text-xs font-bold text-gray-400'>₹</span>
                <input
                  type='number'
                  value={extraEpf || ''}
                  onChange={(e) => setExtraEpf(parseFloat(e.target.value) || 0)}
                  placeholder='e.g. 50000'
                  className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 pl-7 pr-3 py-1.5 text-xs font-mono font-bold text-gray-900 dark:text-white'
                />
              </div>
            </div>
          )}

          {/* 80C Progress Bar */}
          <div className='space-y-2 p-4 rounded-xl bg-gray-50 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800'>
            <div className='flex items-center justify-between text-xs font-semibold'>
              <span className='text-gray-900 dark:text-white'>
                Section 80C Total Detected: <strong className='font-mono text-emerald-600'>{formatINR(effective80C)}</strong> / {formatINR(limit80C)}
              </span>
              <span className='text-gray-500 font-mono'>{pct80C}% utilized</span>
            </div>
            <div className='h-3 w-full rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden p-0.5'>
              <div
                className='h-full rounded-full bg-gradient-to-r from-emerald-500 to-blue-600 transition-all duration-300'
                style={{ width: `${pct80C}%` }}
              />
            </div>
            {limit80C - effective80C > 0 ? (
              <p className='text-[11px] text-gray-500 flex items-center gap-1 mt-1'>
                💡 You have <strong className='font-mono text-emerald-600'>{formatINR(limit80C - effective80C)}</strong> remaining limit under 80C.{' '}
                <Link href='/investments' className='font-bold text-blue-600 underline'>
                  Invest in ELSS or PPF
                </Link>{' '}
                to maximize tax savings under Old Regime.
              </p>
            ) : (
              <p className='text-[11px] text-emerald-600 font-bold flex items-center gap-1 mt-1'>
                <CheckCircle2 className='h-3.5 w-3.5' /> Full ₹1.50 Lakh 80C deduction limit completely utilized!
              </p>
            )}
          </div>

          {/* 5 Itemized Deduction Cards */}
          <div className='grid grid-cols-1 md:grid-cols-2 gap-4 text-xs'>
            {/* 1. Section 80C Card */}
            <div className='p-4 rounded-xl border border-gray-100 dark:border-gray-800 bg-white/70 dark:bg-gray-800/40 space-y-3'>
              <div className='flex items-center justify-between'>
                <div className='flex items-center gap-2'>
                  <div className='p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600'>
                    <PiggyBank className='h-4 w-4' />
                  </div>
                  <div>
                    <h4 className='font-bold text-gray-900 dark:text-white'>Section 80C</h4>
                    <span className='text-[10px] text-gray-400'>Max ₹1,50,000 / year</span>
                  </div>
                </div>
                <span className='font-mono font-extrabold text-sm text-emerald-600'>
                  {formatINR(effective80C)}
                </span>
              </div>

              <div className='space-y-1.5 pt-1 border-t border-gray-100 dark:border-gray-800 text-[11px]'>
                {elssItems.map((item) => (
                  <div key={item.id} className='flex justify-between items-center text-gray-600 dark:text-gray-300'>
                    <span>ELSS: {item.name}</span>
                    <span className='font-mono font-bold'>{formatINR(item.amount)}</span>
                  </div>
                ))}
                {ppfItems.map((item) => (
                  <div key={item.id} className='flex justify-between items-center text-gray-600 dark:text-gray-300'>
                    <span>PPF: {item.name}</span>
                    <span className='font-mono font-bold'>{formatINR(item.amount)}</span>
                  </div>
                ))}
                {termInsuranceItems.map((item) => (
                  <div key={item.id} className='flex justify-between items-center text-gray-600 dark:text-gray-300'>
                    <span>Term Life: {item.provider || 'Insurance'}</span>
                    <span className='font-mono font-bold'>{formatINR(item.premium)}</span>
                  </div>
                ))}
                {extraEpf > 0 && (
                  <div className='flex justify-between items-center text-gray-600 dark:text-gray-300'>
                    <span>Employer EPF / Fees:</span>
                    <span className='font-mono font-bold'>{formatINR(extraEpf)}</span>
                  </div>
                )}
                {elssItems.length === 0 && ppfItems.length === 0 && termInsuranceItems.length === 0 && extraEpf === 0 && (
                  <p className='text-gray-400 italic py-1'>
                    No 80C investments detected yet.{' '}
                    <Link href='/investments' className='text-blue-600 font-bold underline'>
                      + Add ELSS / PPF
                    </Link>
                  </p>
                )}
              </div>
            </div>

            {/* 2. Section 80D Card */}
            <div className='p-4 rounded-xl border border-gray-100 dark:border-gray-800 bg-white/70 dark:bg-gray-800/40 space-y-3'>
              <div className='flex items-center justify-between'>
                <div className='flex items-center gap-2'>
                  <div className='p-1.5 rounded-lg bg-blue-500/10 text-blue-600'>
                    <Shield className='h-4 w-4' />
                  </div>
                  <div>
                    <h4 className='font-bold text-gray-900 dark:text-white'>Section 80D (Health Insurance)</h4>
                    <span className='text-[10px] text-gray-400'>Max ₹25,000 (Self) + ₹50,000 (Parents)</span>
                  </div>
                </div>
                <span className='font-mono font-extrabold text-sm text-blue-600'>
                  {formatINR(auto80DTotal)}
                </span>
              </div>

              <div className='space-y-1.5 pt-1 border-t border-gray-100 dark:border-gray-800 text-[11px]'>
                {healthInsuranceItems.map((item) => (
                  <div key={item.id} className='flex justify-between items-center text-gray-600 dark:text-gray-300'>
                    <span>Health: {item.provider || 'Health Policy'}</span>
                    <span className='font-mono font-bold'>{formatINR(item.premium)}</span>
                  </div>
                ))}
                {healthInsuranceItems.length === 0 && (
                  <p className='text-gray-400 italic py-1'>
                    No health insurance tracked.{' '}
                    <Link href='/insurance' className='text-blue-600 font-bold underline'>
                      + Add Health Policy
                    </Link>
                  </p>
                )}
              </div>
            </div>

            {/* 3. Section 80CCD(1B) NPS Card */}
            <div className='p-4 rounded-xl border border-gray-100 dark:border-gray-800 bg-white/70 dark:bg-gray-800/40 space-y-3'>
              <div className='flex items-center justify-between'>
                <div className='flex items-center gap-2'>
                  <div className='p-1.5 rounded-lg bg-purple-500/10 text-purple-600'>
                    <Landmark className='h-4 w-4' />
                  </div>
                  <div>
                    <h4 className='font-bold text-gray-900 dark:text-white'>Section 80CCD(1B) — NPS Exclusive</h4>
                    <span className='text-[10px] text-gray-400'>Max ₹50,000 (Over & above 80C)</span>
                  </div>
                </div>
                <span className='font-mono font-extrabold text-sm text-purple-600'>
                  {formatINR(autoNpsTotal)}
                </span>
              </div>

              <div className='space-y-1.5 pt-1 border-t border-gray-100 dark:border-gray-800 text-[11px]'>
                {npsItems.map((item) => (
                  <div key={item.id} className='flex justify-between items-center text-gray-600 dark:text-gray-300'>
                    <span>NPS: {item.name}</span>
                    <span className='font-mono font-bold'>{formatINR(item.amount)}</span>
                  </div>
                ))}
                {npsItems.length === 0 && (
                  <p className='text-gray-400 italic py-1'>
                    No NPS contributions found.{' '}
                    <Link href='/investments' className='text-blue-600 font-bold underline'>
                      + Add NPS Tier-1
                    </Link>
                  </p>
                )}
              </div>
            </div>

            {/* 4. Section 24(b) Home Loan Interest */}
            <div className='p-4 rounded-xl border border-gray-100 dark:border-gray-800 bg-white/70 dark:bg-gray-800/40 space-y-3'>
              <div className='flex items-center justify-between'>
                <div className='flex items-center gap-2'>
                  <div className='p-1.5 rounded-lg bg-amber-500/10 text-amber-600'>
                    <Home className='h-4 w-4' />
                  </div>
                  <div>
                    <h4 className='font-bold text-gray-900 dark:text-white'>Section 24(b) — Home Loan Interest</h4>
                    <span className='text-[10px] text-gray-400'>Max ₹2,00,000 for self-occupied home</span>
                  </div>
                </div>
                <span className='font-mono font-extrabold text-sm text-amber-600'>
                  {formatINR(autoHomeLoanInterest)}
                </span>
              </div>

              <div className='space-y-1.5 pt-1 border-t border-gray-100 dark:border-gray-800 text-[11px]'>
                {homeLoanItems.map((item) => (
                  <div key={item.id} className='flex justify-between items-center text-gray-600 dark:text-gray-300'>
                    <span>{item.name} ({item.bankName || 'Home Loan'})</span>
                    <span className='font-mono font-bold'>
                      {formatINR(Math.round(toMonthly(item.amount, item.frequency) * 12 * 0.6))} int.
                    </span>
                  </div>
                ))}
                {homeLoanItems.length === 0 && (
                  <p className='text-gray-400 italic py-1'>
                    No home loan EMI tracked.{' '}
                    <Link href='/expenses' className='text-blue-600 font-bold underline'>
                      + Add Home Loan EMI
                    </Link>
                  </p>
                )}
              </div>
            </div>

            {/* 5. Section 10(13A) HRA Rent Paid */}
            <div className='p-4 rounded-xl border border-gray-100 dark:border-gray-800 bg-white/70 dark:bg-gray-800/40 space-y-3 md:col-span-2'>
              <div className='flex items-center justify-between'>
                <div className='flex items-center gap-2'>
                  <div className='p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600'>
                    <Building className='h-4 w-4' />
                  </div>
                  <div>
                    <h4 className='font-bold text-gray-900 dark:text-white'>Section 10(13A) — House Rent Allowance (HRA)</h4>
                    <span className='text-[10px] text-gray-400'>Auto-calculated from Rent expenses in Expenses manager</span>
                  </div>
                </div>
                <span className='font-mono font-extrabold text-sm text-indigo-600'>
                  {formatINR(autoHra)}
                </span>
              </div>

              <div className='space-y-1.5 pt-1 border-t border-gray-100 dark:border-gray-800 text-[11px]'>
                {rentItems.map((item) => (
                  <div key={item.id} className='flex justify-between items-center text-gray-600 dark:text-gray-300'>
                    <span>Rent: {item.name}</span>
                    <span className='font-mono font-bold'>{formatINR(toMonthly(item.amount, item.frequency) * 12)} / year</span>
                  </div>
                ))}
                {rentItems.length === 0 && (
                  <p className='text-gray-400 italic py-1'>
                    No rent payments tracked.{' '}
                    <Link href='/expenses' className='text-blue-600 font-bold underline'>
                      + Add House Rent in Expenses
                    </Link>
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Feature-flagged CA Tax Marketplace Partner Card */}
      <div className='pt-4'>
        <PartnerOfferCard
          moduleKey='CA_TAX_MARKETPLACE'
          userFinancialContext={{
            annualGross: realAnnualGross,
            regime: user?.taxRegime || 'NEW',
          }}
        />
      </div>
    </div>
  );
}

