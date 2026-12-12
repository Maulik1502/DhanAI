'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  ArrowRight,
  Clock,
} from 'lucide-react';
import { formatINR } from '@/lib/calculators';
import { StatCard } from '@/components/shared/stat-card';

type DemoIncomePromptProps = {
  monthlyIncome: number;
  monthlyExpenses: number;
  surplus: number;
  incomesCount: number;
  expensesCount: number;
  pendingCount?: number;
};

export function DemoIncomePrompt({
  monthlyIncome,
  monthlyExpenses,
  surplus,
  incomesCount,
  expensesCount,
  pendingCount = 2,
}: DemoIncomePromptProps) {
  return (
    <div className='space-y-4'>
      {/* 1. Primary StatCards (Income, Expenses, Surplus) */}
      <div className='grid grid-cols-1 gap-4 md:grid-cols-3'>
        <Link href='/demo/income' className='block group transition-transform hover:-translate-y-0.5'>
          <StatCard
            label='Monthly Income'
            value={formatINR(monthlyIncome)}
            tone='green'
            icon={TrendingUp}
            helper={incomesCount > 0 ? `${incomesCount} active source(s)` : 'No income added yet'}
          />
        </Link>
        <Link href='/demo/expenses' className='block group transition-transform hover:-translate-y-0.5'>
          <StatCard
            label='Monthly Expenses'
            value={formatINR(monthlyExpenses)}
            tone='red'
            icon={TrendingDown}
            helper={expensesCount > 0 ? `${expensesCount} active outflow(s)` : 'No expenses added yet'}
          />
        </Link>
        <Link href='/demo/wealth' className='block group transition-transform hover:-translate-y-0.5'>
          <StatCard
            label='Monthly Surplus'
            value={formatINR(surplus)}
            tone={surplus >= 0 ? 'blue' : 'amber'}
            icon={Wallet}
            helper='Available for priority allocation'
          />
        </Link>
      </div>

      {/* 2. Pending SI Confirmations Callout Card with DEMO-SAFE LINKS */}
      {pendingCount > 0 && (
        <div className='p-4 sm:p-5 rounded-2xl border border-amber-300/80 dark:border-amber-900/70 bg-gradient-to-r from-amber-50/90 via-orange-50/40 to-amber-50/80 dark:from-amber-950/30 dark:via-gray-900 dark:to-gray-900 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-in fade-in duration-200'>
          <div className='flex items-center gap-3'>
            <div className='p-3 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0'>
              <Clock className='h-6 w-6' />
            </div>
            <div>
              <div className='flex items-center gap-2 flex-wrap'>
                <h3 className='font-extrabold text-gray-900 dark:text-white text-base tracking-tight'>
                  {pendingCount} Standing Instruction{pendingCount > 1 ? 's' : ''} Awaiting Confirmation
                </h3>
                <span className='rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 text-[10px] font-bold px-2.5 py-0.5'>
                  VERIFICATION DUE
                </span>
              </div>
              <p className='text-xs text-gray-600 dark:text-gray-300 mt-0.5'>
                Confirm scheduled salary credits or expense debits to keep your actual bank balances accurate.
              </p>
            </div>
          </div>

          <div className='flex items-center gap-2 shrink-0 self-start sm:self-auto flex-wrap'>
            <Link
              href='/demo/expenses?tab=si'
              className='inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white px-3.5 py-2 text-xs font-bold shadow-md shadow-amber-500/20 transition-all active:scale-95'
            >
              <span>Review Debits</span>
              <ArrowRight className='h-3.5 w-3.5' />
            </Link>
            <Link
              href='/demo/income?tab=si'
              className='inline-flex items-center gap-1.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-gray-800 text-amber-900 dark:text-amber-200 hover:bg-amber-50 dark:hover:bg-amber-950/50 px-3.5 py-2 text-xs font-bold shadow-xs transition-all active:scale-95'
            >
              <span>Review Credits</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
