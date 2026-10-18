'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { Coins, Calendar, X, Sparkles, ChevronRight, AlertCircle } from 'lucide-react';
import { useCredits } from '@/hooks/useCredits';

export function UserCreditBadge() {
  const { credits: data } = useCredits();
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Handle Escape key to close modal
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  if (!data) return null;

  const isExhausted = data.balance === 0;
  const isLow = !isExhausted && data.balance <= 1;

  const progressPercent = Math.min(
    100,
    Math.round((data.balance / (data.maxBalance || 1)) * 100)
  );

  return (
    <>
      {/* Trigger Button in Header */}
      <button
        type='button'
        onClick={() => setIsOpen((prev) => !prev)}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all border shadow-xs ${
          isOpen
            ? 'ring-2 ring-purple-500/40 bg-purple-100 dark:bg-purple-900/50 border-purple-400 text-purple-900 dark:text-purple-200'
            : isExhausted
            ? 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20'
            : isLow
            ? 'bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20'
            : 'bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-800/40 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/40'
        }`}
        title={isExhausted ? '0 Credits Remaining - Refreshes on 1st of month' : 'Click to view your AI credits allowance'}
      >
        <Coins className={`h-3.5 w-3.5 ${isExhausted ? 'text-rose-500' : isLow ? 'text-amber-500' : 'text-purple-500'}`} />
        <span className='font-mono font-extrabold'>{data.balance}</span>
        <span className='text-[10px] text-gray-500 dark:text-gray-400'>
          {data.balance === 1 ? 'Credit' : 'Credits'}
        </span>
      </button>

      {/* Modern Centered Modal Dialog (Rendered in document.body to avoid header/nav clipping) */}
      {mounted && isOpen && createPortal(
        <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150'>
          {/* Backdrop click to dismiss */}
          <div
            className='absolute inset-0'
            onClick={() => setIsOpen(false)}
          />

          {/* Modal Card */}
          <div className='relative w-full max-w-sm sm:max-w-md rounded-3xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 sm:p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150 max-h-[88vh] overflow-y-auto z-10'>
            {/* Header */}
            <div className='flex items-center justify-between'>
              <div className='flex items-center gap-2.5'>
                <div className='flex h-9 w-9 items-center justify-center rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20'>
                  <Coins className='h-5 w-5' />
                </div>
                <div>
                  <h3 className='font-bold text-base text-gray-900 dark:text-white tracking-tight'>
                    AI Credit Allowance
                  </h3>
                  <p className='text-xs text-purple-600 dark:text-purple-400 font-semibold'>
                    {data.plan} Tier Membership
                  </p>
                </div>
              </div>
              <button
                type='button'
                onClick={() => setIsOpen(false)}
                className='rounded-xl p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors'
                title='Close'
              >
                <X className='h-4 w-4' />
              </button>
            </div>

            {/* Available Balance Card */}
            <div className='rounded-2xl border border-purple-200/80 dark:border-purple-900/50 bg-gradient-to-br from-purple-50 to-indigo-50/50 dark:from-purple-950/40 dark:to-slate-900 p-4 space-y-2 shadow-xs'>
              <div className='flex items-center justify-between'>
                <span className='text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider'>
                  Available Balance
                </span>
                <span className='font-mono font-black text-3xl text-purple-700 dark:text-purple-300'>
                  {data.balance} <span className='text-sm text-gray-500 dark:text-gray-400 font-semibold'>{data.balance === 1 ? 'Credit' : 'Credits'}</span>
                </span>
              </div>

              <div className='flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400 pt-1.5 border-t border-purple-100 dark:border-purple-900/40'>
                <span>Plan: <strong>{data.plan}</strong></span>
                <span>Max allowed: <strong>{data.maxBalance}</strong></span>
              </div>
            </div>

            {/* Scheduled Top-up Card */}
            <div className='flex items-start gap-3 p-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800/80 text-xs text-gray-600 dark:text-gray-300'>
              <Calendar className='h-4 w-4 text-purple-500 shrink-0 mt-0.5' />
              <div className='space-y-0.5'>
                <p className='font-bold text-gray-900 dark:text-white text-xs'>
                  Automated Monthly Top-Up
                </p>
                <p className='text-xs text-gray-500 dark:text-gray-400 leading-snug'>
                  Credits stack automatically on the 1st of every month (next: <strong>{data.nextTopUpDate}</strong>).
                </p>
              </div>
            </div>

            {/* Cost per AI Service List */}
            <div className='space-y-2'>
              <span className='text-[10px] font-bold uppercase text-gray-400 tracking-wider block'>
                Cost per AI Service
              </span>
              <div className='divide-y divide-gray-100 dark:divide-gray-800 rounded-2xl border border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30 px-3.5 text-xs max-h-40 overflow-y-auto'>
                {(data.useCases || []).map((uc) => (
                  <div key={uc.key} className='py-2.5 flex items-center justify-between gap-2'>
                    <span className='text-gray-700 dark:text-gray-200 font-medium text-xs truncate'>
                      {uc.label}
                    </span>
                    <span className='font-mono font-bold text-purple-600 dark:text-purple-400 text-xs bg-purple-50 dark:bg-purple-950/60 px-2 py-0.5 rounded-lg border border-purple-200 dark:border-purple-800/40 shrink-0'>
                      {uc.creditCost} pt
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer Actions */}
            <div className='pt-1 space-y-2'>
              <Link
                href='/profile'
                onClick={() => setIsOpen(false)}
                className='w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-md shadow-purple-500/20 transition-all'
              >
                <Sparkles className='h-3.5 w-3.5' />
                <span>Manage Plan & View Quotas</span>
                <ChevronRight className='h-3.5 w-3.5' />
              </Link>
              <button
                type='button'
                onClick={() => setIsOpen(false)}
                className='w-full py-2.5 rounded-xl border border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 font-semibold text-xs transition-colors'
              >
                Close
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
