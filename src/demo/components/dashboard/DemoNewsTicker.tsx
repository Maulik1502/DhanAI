'use client';

import React from 'react';
import { demoIndices } from '@/demo/data/market';
import { TrendingUp, TrendingDown, Radio } from 'lucide-react';

export function DemoNewsTicker() {
  return (
    <div className='w-full overflow-hidden rounded-xl bg-white/80 dark:bg-gray-900/90 border border-gray-200/80 dark:border-gray-800/80 shadow-xs p-2.5 flex items-center gap-3 text-xs backdrop-blur-md'>
      {/* Live Badge */}
      <div className='flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 font-bold text-[10px] uppercase shrink-0 border border-rose-500/20'>
        <Radio className='h-3 w-3 animate-pulse text-rose-500' />
        <span>Market Live</span>
      </div>

      {/* Indices horizontal ticker strip */}
      <div className='flex items-center gap-6 overflow-x-auto no-scrollbar scroll-smooth whitespace-nowrap text-[11px] py-0.5'>
        {demoIndices.map((idx) => {
          const isUp = idx.change >= 0;
          return (
            <div key={idx.symbol} className='flex items-center gap-2 shrink-0'>
              <span className='font-bold text-gray-700 dark:text-gray-300'>{idx.name}</span>
              <span className='font-mono font-semibold text-gray-900 dark:text-white'>
                {idx.currentValue.toLocaleString()}
              </span>
              <span
                className={`flex items-center gap-0.5 font-bold ${
                  isUp ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {isUp ? <TrendingUp className='h-3 w-3' /> : <TrendingDown className='h-3 w-3' />}
                <span>
                  {isUp ? '+' : ''}
                  {idx.changePct}%
                </span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
