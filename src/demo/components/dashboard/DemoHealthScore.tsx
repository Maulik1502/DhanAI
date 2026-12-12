'use client';

import React from 'react';
import { ShieldCheck, TrendingUp, Sparkles } from 'lucide-react';

interface DemoHealthScoreProps {
  score?: number;
}

export function DemoHealthScore({ score = 74 }: DemoHealthScoreProps) {
  const pillars = [
    { name: 'Income Stability', score: 95, status: 'Optimal', color: 'bg-emerald-500' },
    { name: 'Tax Efficiency', score: 82, status: 'Good (Switch to Old)', color: 'bg-blue-500' },
    { name: 'Goal Funding Pace', score: 78, status: 'On Track', color: 'bg-indigo-500' },
    { name: 'Insurance Coverage', score: 65, status: 'Marginal Health', color: 'bg-amber-500' },
    { name: 'Emergency Liquidity', score: 60, status: 'Needs ₹2.2L Buffer', color: 'bg-rose-500' },
  ];

  return (
    <div className='glass-card p-6 border border-gray-200/80 dark:border-gray-800/80 shadow-xs rounded-2xl space-y-4'>
      <div className='flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800'>
        <div className='flex items-center gap-2'>
          <div className='p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'>
            <ShieldCheck className='h-5 w-5' />
          </div>
          <div>
            <h3 className='text-sm sm:text-base font-bold text-gray-900 dark:text-white'>
              DhanAI Financial Health Score
            </h3>
            <p className='text-xs text-gray-500 dark:text-gray-400'>
              Holistic cashflow, debt safety, goal funding & liquidity radar
            </p>
          </div>
        </div>
        <span className='text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/80'>
          Rank: Top 15%
        </span>
      </div>

      <div className='grid grid-cols-1 md:grid-cols-12 gap-5 items-center'>
        {/* Big circular score badge */}
        <div className='md:col-span-4 flex flex-col items-center justify-center p-4 rounded-xl bg-gradient-to-br from-blue-50/80 via-white to-blue-50/40 dark:from-blue-950/40 dark:via-gray-900 dark:to-slate-900 border border-blue-200/80 dark:border-blue-500/20 text-center'>
          <div className='relative flex items-center justify-center h-28 w-28'>
            <svg className='h-full w-full -rotate-90' viewBox='0 0 36 36'>
              <path
                className='text-gray-100 dark:text-gray-800'
                strokeWidth='3.5'
                stroke='currentColor'
                fill='none'
                d='M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831'
              />
              <path
                className='text-blue-500 dark:text-blue-400 transition-all duration-1000 stroke-current'
                strokeDasharray={`${score}, 100`}
                strokeWidth='3.5'
                strokeLinecap='round'
                fill='none'
                d='M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831'
              />
            </svg>
            <div className='absolute flex flex-col items-center'>
              <span className='text-2xl font-black text-gray-900 dark:text-white tracking-tight'>{score}</span>
              <span className='text-[10px] font-bold text-gray-400'>/ 100</span>
            </div>
          </div>
          <p className='text-xs font-bold text-blue-600 dark:text-blue-300 mt-2'>Solid Financial Foundation</p>
          <p className='text-[10px] text-gray-500 dark:text-gray-400 mt-0.5'>Address 2 gap alerts to cross 85</p>
        </div>

        {/* 5 Pillar Progress bars */}
        <div className='md:col-span-8 space-y-2.5'>
          {pillars.map((pillar) => (
            <div key={pillar.name} className='space-y-1 text-xs'>
              <div className='flex items-center justify-between text-gray-700 dark:text-gray-300'>
                <span className='font-medium'>{pillar.name}</span>
                <div className='flex items-center gap-2'>
                  <span className='text-[10px] text-gray-400'>{pillar.status}</span>
                  <span className='font-bold text-gray-900 dark:text-white'>{pillar.score}%</span>
                </div>
              </div>
              <div className='h-2 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden'>
                <div
                  className={`h-full rounded-full ${pillar.color} transition-all duration-500`}
                  style={{ width: `${pillar.score}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
