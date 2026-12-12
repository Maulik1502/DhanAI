'use client';

import React from 'react';
import Link from 'next/link';
import { Sparkles, ArrowRight, X, ShieldCheck, CheckCircle2 } from 'lucide-react';

interface DemoSignupModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
}

export function DemoSignupModal({
  open,
  onClose,
  title = 'Save Changes to Your Account',
  description = 'To link your active bank accounts, save customized goals, and track your actual net wealth in real-time, sign in to your free DhanAI account.',
}: DemoSignupModalProps) {
  if (!open) return null;

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200'>
      <div
        className='relative w-full max-w-md rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-white/15 p-6 shadow-2xl text-gray-900 dark:text-white space-y-5 animate-in zoom-in-95 duration-200'
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className='absolute top-4 right-4 p-1.5 rounded-lg text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/10 transition-colors cursor-pointer'
          aria-label='Close'
        >
          <X className='h-4 w-4' />
        </button>

        {/* Modal Header */}
        <div className='space-y-2 text-center'>
          <div className='inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 text-white shadow-lg shadow-blue-500/30 mx-auto'>
            <Sparkles className='h-6 w-6' />
          </div>
          <h3 className='text-lg font-bold text-gray-900 dark:text-white tracking-tight'>{title}</h3>
          <p className='text-xs text-gray-600 dark:text-gray-300 leading-relaxed px-2'>{description}</p>
        </div>

        {/* Feature Highlights */}
        <div className='p-3.5 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200/80 dark:border-white/10 space-y-2 text-xs text-gray-700 dark:text-gray-200'>
          <div className='flex items-center gap-2'>
            <CheckCircle2 className='h-4 w-4 text-emerald-500 shrink-0' />
            <span>Connect your actual bank accounts & mutual funds</span>
          </div>
          <div className='flex items-center gap-2'>
            <CheckCircle2 className='h-4 w-4 text-emerald-500 shrink-0' />
            <span>Real-time Old vs New tax regime optimization</span>
          </div>
          <div className='flex items-center gap-2'>
            <CheckCircle2 className='h-4 w-4 text-emerald-500 shrink-0' />
            <span>Full AI financial reasoning advisor with live market feeds</span>
          </div>
        </div>

        {/* Actions */}
        <div className='space-y-2 pt-1'>
          <Link
            href='/login'
            className='w-full h-11 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25 transition-all hover:scale-[1.01] active:scale-[0.99]'
          >
            <span>Sign In / Create Free Account</span>
            <ArrowRight className='h-4 w-4' />
          </Link>
          <button
            onClick={onClose}
            className='w-full h-10 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700/80 text-gray-700 dark:text-gray-300 font-medium text-xs transition-colors cursor-pointer'
          >
            Continue Browsing
          </button>
        </div>

        <div className='flex items-center justify-center gap-1.5 text-[10px] text-gray-500 dark:text-gray-400 pt-1 border-t border-gray-100 dark:border-white/10'>
          <ShieldCheck className='h-3.5 w-3.5 text-blue-500' />
          <span>Zero Password Required • Instant Access</span>
        </div>
      </div>
    </div>
  );
}
