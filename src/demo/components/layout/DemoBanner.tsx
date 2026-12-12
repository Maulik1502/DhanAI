'use client';

import React from 'react';
import Link from 'next/link';
import { Sparkles, ArrowRight, ShieldCheck } from 'lucide-react';

export function DemoBanner() {
  return (
    <div className='relative z-50 w-full bg-gradient-to-r from-blue-700 via-indigo-700 to-slate-800 text-white px-4 py-2 text-xs font-semibold shadow-md flex items-center justify-between flex-wrap gap-2'>
      <div className='flex items-center gap-2'>
        <span className='rounded-md bg-amber-400/20 text-amber-300 border border-amber-400/30 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider'>
          Preview Workspace
        </span>
        <span className='text-gray-200'>
          Exploring as Alexander Wright (PRO) • All features displayed with live portfolio simulation
        </span>
      </div>

      <div className='flex items-center gap-3'>
        <Link
          href='/login'
          className='inline-flex items-center gap-1.5 rounded-lg bg-white text-gray-900 hover:bg-gray-100 px-3 py-1 text-[11px] font-bold shadow-xs transition-colors shrink-0'
        >
          <span>Sign In / Create Free Account</span>
          <ArrowRight className='h-3.5 w-3.5' />
        </Link>
      </div>
    </div>
  );
}
