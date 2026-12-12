'use client';

import React from 'react';
import Link from 'next/link';
import { Sparkles, ArrowRight, AlertTriangle, ShieldCheck, Target, CheckCircle2 } from 'lucide-react';

export function DemoAIInsightsPanel() {
  const insights = [
    {
      priority: 'HIGH',
      icon: ShieldCheck,
      title: 'Emergency Liquidity Buffer Below 6-Month Baseline',
      description:
        'Liquid reserve is at 54% of required ₹4,80,000 target. With active residential mortgage debt, direct ₹15,000/month of surplus to overnight liquid funds first.',
      actionText: 'Manage Emergency Fund',
      actionUrl: '/demo/emergency',
      badge: 'Action Required',
      color:
        'border-amber-200/80 bg-amber-50/60 dark:border-amber-900/60 dark:bg-amber-950/20 text-amber-900 dark:text-amber-200',
      badgeColor: 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300',
      iconColor: 'text-amber-600 dark:text-amber-400',
      actionColor: 'text-amber-700 hover:text-amber-800 dark:text-amber-400 dark:hover:text-amber-300',
    },
    {
      priority: 'OPPORTUNITY',
      icon: Target,
      title: 'Optimal Tax Strategy: Old Tax Regime Saves ₹49,500',
      description:
        'Because of your ₹2.0L Section 24b mortgage interest and 80C contributions, the Old Tax Regime cuts your liability by ₹49,500 compared to New Regime.',
      actionText: 'Review Tax Comparison',
      actionUrl: '/demo/tax',
      badge: 'Immediate Savings',
      color:
        'border-blue-200/80 bg-blue-50/60 dark:border-blue-900/60 dark:bg-blue-950/20 text-blue-900 dark:text-blue-200',
      badgeColor: 'bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-300',
      iconColor: 'text-blue-600 dark:text-blue-400',
      actionColor: 'text-blue-700 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300',
    },
    {
      priority: 'ADVISORY',
      icon: AlertTriangle,
      title: 'University Education Trust SIP Shortfall',
      description:
        'Current ₹8,000/month allocation will face a projected ₹10.2L shortfall by 2035. Step up by +₹6,000/month from surplus to fully fund Cambridge/Oxford tuition.',
      actionText: 'Adjust Goal SIP',
      actionUrl: '/demo/goals',
      badge: 'Goal Pacing',
      color:
        'border-indigo-200/80 bg-indigo-50/60 dark:border-indigo-900/60 dark:bg-indigo-950/20 text-indigo-900 dark:text-indigo-200',
      badgeColor: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-300',
      iconColor: 'text-indigo-600 dark:text-indigo-400',
      actionColor: 'text-indigo-700 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300',
    },
    {
      priority: 'POSITIVE',
      icon: CheckCircle2,
      title: 'Healthy Monthly Cashflow & Retirement Pace',
      description:
        'You have an estimated monthly surplus of ₹63,500 (41.7% savings rate). Compounding at 12% p.a., your 2050 retirement capital reaches ₹6.85 Cr against your ₹5.0 Cr target.',
      actionText: 'View Corpus Projections',
      actionUrl: '/demo/corpus',
      badge: 'On Track',
      color:
        'border-emerald-200/80 bg-emerald-50/60 dark:border-emerald-900/60 dark:bg-emerald-950/20 text-emerald-900 dark:text-emerald-200',
      badgeColor: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300',
      iconColor: 'text-emerald-600 dark:text-emerald-400',
      actionColor: 'text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300',
    },
  ];

  return (
    <div className='glass-card p-6 border border-gray-200/80 dark:border-gray-800/80 shadow-xs rounded-2xl space-y-4'>
      <div className='flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800 flex-wrap gap-2'>
        <div className='flex items-center gap-2.5'>
          <div className='flex h-8 w-8 items-center justify-center rounded-xl bg-dhan-gradient text-white shadow-md shadow-blue-500/20'>
            <Sparkles className='h-4 w-4' />
          </div>
          <div>
            <h3 className='text-sm sm:text-base font-bold text-gray-900 dark:text-white'>
              AI Financial Insights &amp; Cashflow Radar
            </h3>
            <p className='text-xs text-gray-500 dark:text-gray-400'>
              Automated multi-factor evaluation of your financial priority order
            </p>
          </div>
        </div>

        <span className='text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200/80 dark:border-emerald-800/80 px-2.5 py-1 rounded-full'>
          Rule-Engine Active • FY 2026-27
        </span>
      </div>

      <div className='grid grid-cols-1 md:grid-cols-2 gap-3.5'>
        {insights.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className={`rounded-2xl border p-4 sm:p-5 flex flex-col justify-between space-y-3 transition-all hover:shadow-md ${item.color}`}
            >
              <div className='space-y-1.5'>
                <div className='flex items-center justify-between text-xs gap-2'>
                  <span className='font-bold flex items-center gap-1.5 text-gray-900 dark:text-white'>
                    <Icon className={`h-4 w-4 shrink-0 ${item.iconColor}`} />
                    {item.title}
                  </span>
                  <span className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full shrink-0 ${item.badgeColor}`}>
                    {item.badge}
                  </span>
                </div>
                <p className='text-xs text-gray-600 dark:text-gray-300 leading-relaxed'>{item.description}</p>
              </div>

              <div className='pt-1'>
                <Link
                  href={item.actionUrl}
                  className={`inline-flex items-center gap-1 text-xs font-bold transition-all ${item.actionColor}`}
                >
                  <span>{item.actionText}</span>
                  <ArrowRight className='h-3 w-3' />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
