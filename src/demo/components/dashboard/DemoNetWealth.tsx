'use client';

import React from 'react';
import {
  TrendingUp,
  Wallet,
  Receipt,
  ArrowUpRight,
  ArrowDownRight,
  Landmark,
} from 'lucide-react';

export function DemoNetWealth() {
  const stats = [
    {
      title: 'Net Invested Wealth',
      value: '₹34,60,000',
      subtitle: '+27.4% Unrealized Returns',
      icon: Wallet,
      color: 'from-blue-600 to-indigo-600',
      badge: 'Aggregated',
      positive: true,
      cardTheme:
        'bg-gradient-to-br from-blue-50/70 to-blue-100/30 border-blue-200/60 dark:from-blue-950/40 dark:to-blue-900/20 dark:border-blue-900/40',
      iconBg: 'bg-blue-600/10 text-blue-600 dark:bg-blue-400/20 dark:text-blue-400',
    },
    {
      title: 'Liquid Bank Balances',
      value: '₹4,45,000',
      subtitle: 'Barclays, HSBC, Standard Chartered',
      icon: Landmark,
      color: 'from-cyan-600 to-teal-600',
      badge: '3 Accounts',
      positive: true,
      cardTheme:
        'bg-gradient-to-br from-cyan-50/70 to-cyan-100/30 border-cyan-200/60 dark:from-cyan-950/40 dark:to-cyan-900/20 dark:border-cyan-900/40',
      iconBg: 'bg-cyan-600/10 text-cyan-600 dark:bg-cyan-400/20 dark:text-cyan-400',
    },
    {
      title: 'Monthly Surplus',
      value: '₹63,500',
      subtitle: '41.7% Priority Allocation Rate',
      icon: TrendingUp,
      color: 'from-emerald-600 to-teal-600',
      badge: 'Cashflow Safe',
      positive: true,
      cardTheme:
        'bg-gradient-to-br from-emerald-50/70 to-emerald-100/30 border-emerald-200/60 dark:from-emerald-950/40 dark:to-emerald-900/20 dark:border-emerald-900/40',
      iconBg: 'bg-emerald-600/10 text-emerald-600 dark:bg-emerald-400/20 dark:text-emerald-400',
    },
    {
      title: 'Active Liabilities',
      value: '₹38,00,000',
      subtitle: 'Mortgage (194 mo) + Auto (22 mo)',
      icon: Receipt,
      color: 'from-rose-600 to-orange-600',
      badge: 'Managed',
      positive: false,
      cardTheme:
        'bg-gradient-to-br from-rose-50/70 to-rose-100/30 border-rose-200/60 dark:from-rose-950/40 dark:to-rose-900/20 dark:border-rose-900/40',
      iconBg: 'bg-rose-600/10 text-rose-600 dark:bg-rose-400/20 dark:text-rose-400',
    },
  ];

  return (
    <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <div
            key={stat.title}
            className={`rounded-2xl border p-5 shadow-xs backdrop-blur-md transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 flex flex-col justify-between ${stat.cardTheme}`}
          >
            <div className='flex items-center justify-between'>
              <p className='text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400'>
                {stat.title}
              </p>
              <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${stat.iconBg}`}>
                <Icon className='h-4 w-4' />
              </div>
            </div>

            <div className='mt-3 space-y-1.5'>
              <div className='text-2xl font-bold font-mono tracking-tight text-gray-900 dark:text-white'>
                {stat.value}
              </div>
              <div className='flex items-center gap-1 text-[11px] font-medium pt-0.5'>
                {stat.positive ? (
                  <ArrowUpRight className='h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0' />
                ) : (
                  <ArrowDownRight className='h-3.5 w-3.5 text-rose-600 dark:text-rose-400 shrink-0' />
                )}
                <span
                  className={
                    stat.positive
                      ? 'text-emerald-700 dark:text-emerald-300 font-semibold truncate'
                      : 'text-rose-700 dark:text-rose-300 font-semibold truncate'
                  }
                >
                  {stat.subtitle}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
