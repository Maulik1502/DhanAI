'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Coins, Sparkles, ArrowRight, ShieldAlert, Calendar } from 'lucide-react';
import Link from 'next/link';

type Props = {
  isOpen: boolean;
  onClose: () => void;
  balance?: number;
  nextTopUpDate?: string;
  plan?: string;
};

export function CreditExhaustedModal({
  isOpen,
  onClose,
  balance = 0,
  nextTopUpDate = 'the 1st of next month',
  plan = 'FREE',
}: Props) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div className='fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-200'>
      {/* Backdrop Tap to Close */}
      <div className='absolute inset-0' onClick={onClose} />

      <div className='relative w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-gray-900 border-t sm:border border-gray-200 dark:border-gray-800 p-6 pt-4 sm:pt-6 shadow-2xl space-y-5 animate-in slide-in-from-bottom sm:zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto z-10'>
        {/* Mobile Pull Handle Indicator */}
        <div className='w-12 h-1.5 bg-gray-300 dark:bg-gray-700 rounded-full mx-auto mb-1 sm:hidden shrink-0' />

        {/* Close Button */}
        <button
          onClick={onClose}
          className='absolute right-4 top-4 rounded-xl p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors'
          title='Close'
        >
          <X className='h-4 w-4' />
        </button>

        {/* Header Icon */}
        <div className='flex flex-col items-center text-center space-y-2'>
          <div className='flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500 shadow-sm'>
            <Coins className='h-7 w-7' />
          </div>
          <h2 className='text-xl font-black text-gray-900 dark:text-white tracking-tight'>
            AI Credits Exhausted
          </h2>
          <p className='text-xs text-gray-500 dark:text-gray-400 max-w-xs leading-relaxed'>
            You have used all available AI credits ({balance} remaining). All AI analysis and diagnostic models are temporarily locked.
          </p>
        </div>

        {/* Scheduled Top-up Banner */}
        <div className='rounded-2xl bg-purple-50/80 dark:bg-purple-950/40 border border-purple-200/80 dark:border-purple-800/60 p-4 space-y-1.5 text-left'>
          <div className='flex items-center gap-2 text-purple-700 dark:text-purple-300 font-bold text-xs'>
            <Calendar className='h-4 w-4 shrink-0' />
            <span>Automatic Monthly Refill</span>
          </div>
          <p className='text-xs text-gray-600 dark:text-gray-300 leading-snug'>
            Your credits will automatically stack on <strong>{nextTopUpDate}</strong> on the 1st day of the month up to your plan limit.
          </p>
        </div>

        {/* Tier Limits Overview */}
        <div className='space-y-2 text-left'>
          <span className='text-[10px] font-bold uppercase text-gray-400 tracking-wider block'>
            Plan Allowances
          </span>
          <div className='grid grid-cols-3 gap-2 text-center text-xs'>
            <div className={`p-2.5 rounded-xl border ${plan === 'FREE' ? 'border-purple-500/50 bg-purple-500/5 ring-1 ring-purple-500/20' : 'border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/40'}`}>
              <span className='text-[10px] font-extrabold text-gray-500 uppercase'>FREE</span>
              <p className='font-mono font-black text-gray-900 dark:text-white text-sm mt-0.5'>10 max</p>
              <span className='text-[10px] text-gray-400'>+3 / mo</span>
            </div>
            <div className={`p-2.5 rounded-xl border ${plan === 'PRO' ? 'border-blue-500/50 bg-blue-500/5 ring-1 ring-blue-500/20' : 'border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/40'}`}>
              <span className='text-[10px] font-extrabold text-blue-600 uppercase'>PRO</span>
              <p className='font-mono font-black text-gray-900 dark:text-white text-sm mt-0.5'>20 max</p>
              <span className='text-[10px] text-blue-500 font-semibold'>+5 / mo</span>
            </div>
            <div className={`p-2.5 rounded-xl border ${plan === 'ELITE' ? 'border-amber-500/50 bg-amber-500/5 ring-1 ring-amber-500/20' : 'border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/40'}`}>
              <span className='text-[10px] font-extrabold text-amber-600 uppercase'>ELITE</span>
              <p className='font-mono font-black text-gray-900 dark:text-white text-sm mt-0.5'>50 max</p>
              <span className='text-[10px] text-amber-500 font-semibold'>+7 / mo</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className='space-y-2 pt-1'>
          <Link
            href='/profile'
            onClick={onClose}
            className='w-full inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white py-3.5 text-xs font-bold shadow-md shadow-purple-500/20 transition-all'
          >
            <Sparkles className='h-4 w-4' />
            <span>Manage Plan & View Quotas</span>
            <ArrowRight className='h-3.5 w-3.5' />
          </Link>
          <button
            type='button'
            onClick={onClose}
            className='w-full py-3 rounded-xl border border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 text-xs font-semibold transition-colors'
          >
            I'll wait for the next refill
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
