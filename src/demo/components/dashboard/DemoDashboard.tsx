'use client';

import React from 'react';
import Link from 'next/link';
import { formatINR, toMonthly, getCurrentFinancialYear } from '@/lib/calculators';
import { HealthScore } from '@/components/dashboard/health-score';
import { AIInsightsPanel } from '@/components/dashboard/ai-insights-panel';
import { DailyActivityFeed } from '@/components/dashboard/daily-activity-feed';
import { FinancialNewsTicker } from '@/components/market/financial-news-ticker';
import { DemoIncomePrompt } from './DemoIncomePrompt';
import {
  ArrowRight,
  ListTodo,
  AlertCircle,
  Sparkles,
  ShieldAlert,
  Target,
  Bell,
  Landmark,
  Building2,
  Wallet,
} from 'lucide-react';
import { demoUser } from '@/demo/data/user';
import { demoIncomes, demoExpenses } from '@/demo/data/finances';
import { demoGoals } from '@/demo/data/goals';
import { demoEmergencyFund } from '@/demo/data/emergency';
import { demoAlerts } from '@/demo/data/alerts';
import { demoTaxProfile } from '@/demo/data/tax';
import { demoInvestments } from '@/demo/data/investments';
import { demoBankAccounts } from '@/demo/data/bank-accounts';

export function DemoDashboard() {
  const incomes = demoIncomes as any[];
  const expenses = demoExpenses as any[];
  const goals = demoGoals as any[];
  const emergencyFund = demoEmergencyFund as any;
  const alerts = demoAlerts as any[];
  const taxProfile = demoTaxProfile as any;
  const investments = demoInvestments as any[];

  const monthlyIncome = incomes.reduce(
    (sum, item) => sum + toMonthly(item.amount, item.frequency),
    0
  );
  const monthlyExpenses = expenses.reduce(
    (sum, item) => sum + toMonthly(item.amount, item.frequency),
    0
  );
  const surplus = monthlyIncome - monthlyExpenses;
  const emi = expenses
    .filter((item) => item.isEMI)
    .reduce((sum, item) => sum + toMonthly(item.amount, item.frequency), 0);
  const totalInvestmentsVal = investments.reduce(
    (sum, item) => sum + (item.currentValue || item.amount),
    0
  );
  const totalEmergencyVal = emergencyFund?.currentAmount || 0;
  const totalLiquidBankBalance = demoBankAccounts.reduce((sum, a) => sum + a.balance, 0);

  // Total Net Wealth calculation: Bank + Investments + Emergency
  const totalNetWealth = totalLiquidBankBalance + totalInvestmentsVal + totalEmergencyVal;

  const savingsScore =
    monthlyIncome > 0 ? Math.max(0, Math.min(40, (surplus / monthlyIncome) * 100)) : 0;
  const emiScore = monthlyIncome > 0 ? Math.max(0, 25 - (emi / monthlyIncome) * 50) : 10;
  const emergencyScore = emergencyFund
    ? Math.min(25, (emergencyFund.currentAmount / emergencyFund.targetAmount) * 25)
    : 0;
  const healthScore = Math.round(
    Math.max(10, Math.min(100, savingsScore + emiScore + emergencyScore + 20))
  );

  const savingsPct = monthlyIncome > 0 ? Math.max(0, (surplus / monthlyIncome) * 100) : 0;
  const emiPct = monthlyIncome > 0 ? (emi / monthlyIncome) * 100 : 0;
  const emergencyCoveragePct = emergencyFund?.targetAmount
    ? (emergencyFund.currentAmount / emergencyFund.targetAmount) * 100
    : 0;

  return (
    <div className='space-y-6 pb-8'>
      {/* Header Greeting matching real dashboard */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
        <div>
          <h1 className='text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight flex items-center gap-2'>
            Welcome back,{' '}
            <span className='bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent'>
              {demoUser.name.split(' ')[0]}
            </span>
            !
          </h1>
          <p className='text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1 flex items-center gap-1.5'>
            <Sparkles className='h-3.5 w-3.5 text-blue-500' />
            Autonomous financial snapshot & priorities for FY {getCurrentFinancialYear()}
          </p>
        </div>

        <div className='flex items-center gap-2 self-start sm:self-auto'>
          <span
            title='DhanAI is actively syncing real-time market NAVs, interest rates, and tax rules.'
            className='rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold px-3 py-1 flex items-center gap-1.5 cursor-help'
          >
            <span className='h-2 w-2 rounded-full bg-emerald-500 animate-pulse' />
            🟢 Real-Time Market Sync
          </span>
        </div>
      </div>

      {/* FIRST SECTION: StatCards (Income, Expenses, Surplus) */}
      <DemoIncomePrompt
        monthlyIncome={monthlyIncome}
        monthlyExpenses={monthlyExpenses}
        surplus={surplus}
        incomesCount={incomes.length}
        expensesCount={expenses.length}
        pendingCount={2}
      />

      {/* Full Net Wealth & Multi-Account Summary Strip matching real dashboard */}
      <div className='glass-card p-5 border border-emerald-200/80 dark:border-emerald-900/60 bg-gradient-to-r from-emerald-50/60 via-white to-blue-50/40 dark:from-gray-900 dark:via-gray-900 dark:to-emerald-950/30 rounded-2xl shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4'>
        <div className='flex items-center gap-3'>
          <div className='p-3 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'>
            <Landmark className='h-6 w-6' />
          </div>
          <div>
            <div className='flex items-center gap-2'>
              <span className='text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider'>
                Total Net Wealth
              </span>
              <span className='rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold px-2 py-0.5'>
                ALL ASSETS
              </span>
            </div>
            <p className='text-2xl font-extrabold font-mono text-gray-900 dark:text-white tracking-tight'>
              {formatINR(totalNetWealth)}
            </p>
          </div>
        </div>

        <div className='flex flex-wrap items-center gap-3 text-xs'>
          <div className='p-2.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 flex items-center gap-2'>
            <Wallet className='h-4 w-4 text-emerald-600 dark:text-emerald-400' />
            <span>
              Liquid Wallet:{' '}
              <strong className='font-mono text-gray-900 dark:text-white'>
                {formatINR(totalLiquidBankBalance)}
              </strong>
            </span>
          </div>
          <div className='p-2.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 flex items-center gap-2'>
            <Building2 className='h-4 w-4 text-blue-600 dark:text-blue-400' />
            <span>
              Investments & FDs:{' '}
              <strong className='font-mono text-gray-900 dark:text-white'>
                {formatINR(totalInvestmentsVal + totalEmergencyVal)}
              </strong>
            </span>
          </div>
          <Link
            href='/demo/wealth'
            className='p-2.5 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-500 transition-all flex items-center gap-1'
          >
            <span>Manage All Wealth</span> <ArrowRight className='h-3.5 w-3.5' />
          </Link>
        </div>
      </div>

      {/* Auto AI Advisory Panel matching real dashboard */}
      <AIInsightsPanel
        user={demoUser}
        incomes={incomes}
        expenses={expenses}
        emergencyFund={emergencyFund}
        taxProfile={taxProfile}
        goals={goals}
      />

      {/* Live Financial News Ticker matching real dashboard */}
      <FinancialNewsTicker />

      {/* Health Score + AI Priority Queue matching real dashboard */}
      <div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
        <HealthScore
          score={healthScore}
          savingsRate={savingsPct}
          emiRatio={emiPct}
          emergencyPct={emergencyCoveragePct}
        />

        {/* Priority Queue matching real dashboard */}
        <div className='glass-card p-6 border border-gray-200/80 dark:border-gray-800/80 shadow-xs flex flex-col justify-between'>
          <div>
            <div className='flex items-center justify-between mb-4'>
              <div className='flex items-center gap-2'>
                <ListTodo className='h-4 w-4 text-indigo-600 dark:text-indigo-400' />
                <h2 className='font-bold text-gray-900 dark:text-white text-base tracking-tight'>
                  AI Money Priority Queue
                </h2>
              </div>
              <span className='text-[10px] font-semibold text-gray-400 uppercase tracking-widest'>
                Immutable Order
              </span>
            </div>

            <div className='space-y-3 text-xs'>
              <div className='flex items-start gap-3 p-2.5 rounded-xl bg-gray-50/80 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800'>
                <div className='mt-0.5 rounded-full p-1 bg-amber-500/10 text-amber-600 dark:text-amber-400'>
                  <ShieldAlert className='h-3.5 w-3.5' />
                </div>
                <div className='flex-1'>
                  <p className='font-medium text-gray-900 dark:text-white'>1. Emergency Baseline</p>
                  <p className='text-gray-500 dark:text-gray-400 text-[11px] mt-0.5'>
                    {emergencyFund
                      ? `Current status: ${formatINR(emergencyFund.currentAmount)} saved`
                      : 'Target unconfigured'}
                  </p>
                </div>
                <span className='font-mono font-bold text-gray-700 dark:text-gray-300'>Priority 1</span>
              </div>

              <div className='flex items-start gap-3 p-2.5 rounded-xl bg-gray-50/80 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800'>
                <div className='mt-0.5 rounded-full p-1 bg-rose-500/10 text-rose-600 dark:text-rose-400'>
                  <AlertCircle className='h-3.5 w-3.5' />
                </div>
                <div className='flex-1'>
                  <p className='font-medium text-gray-900 dark:text-white'>2. Fixed EMIs & Loans</p>
                  <p className='text-gray-500 dark:text-gray-400 text-[11px] mt-0.5'>
                    {emi > 0
                      ? `Active EMI obligations: ${formatINR(emi)} / mo`
                      : 'No active EMI debt obligations'}
                  </p>
                </div>
                <span className='font-mono font-bold text-gray-700 dark:text-gray-300'>Priority 2</span>
              </div>

              <div className='flex items-start gap-3 p-2.5 rounded-xl bg-gray-50/80 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800'>
                <div className='mt-0.5 rounded-full p-1 bg-blue-500/10 text-blue-600 dark:text-blue-400'>
                  <Target className='h-3.5 w-3.5' />
                </div>
                <div className='flex-1'>
                  <p className='font-medium text-gray-900 dark:text-white'>3. Active Financial Goals</p>
                  <p className='text-gray-500 dark:text-gray-400 text-[11px] mt-0.5'>
                    {goals.length
                      ? `${goals.length} active goal SIP(s) tracked`
                      : 'No active goal registered'}
                  </p>
                </div>
                <span className='font-mono font-bold text-gray-700 dark:text-gray-300'>Priority 3</span>
              </div>
            </div>
          </div>

          <div className='mt-4 pt-3 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs'>
            <span className='text-gray-500 flex items-center gap-1.5'>
              <Bell className='h-3.5 w-3.5 text-amber-500' />
              {alerts.length} pending alert action(s)
            </span>
            <Link
              href='/demo/goals'
              className='text-blue-600 dark:text-blue-400 font-semibold hover:underline flex items-center gap-1'
            >
              Manage Priorities <ArrowRight className='h-3 w-3' />
            </Link>
          </div>
        </div>
      </div>

      {/* Today's Financial Activity Stream matching real dashboard */}
      <DailyActivityFeed incomes={incomes} expenses={expenses} />
    </div>
  );
}
