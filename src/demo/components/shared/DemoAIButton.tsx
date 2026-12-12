'use client';

import React, { useState } from 'react';
import { Sparkles, Loader2, Bot, CheckCircle } from 'lucide-react';

interface DemoAIButtonProps {
  label?: string;
  response: string;
  title?: string;
  className?: string;
}

export function DemoAIButton({
  label = 'Run AI Copilot Audit',
  response,
  title = 'DhanAI Financial Copilot Verdict',
  className = '',
}: DemoAIButtonProps) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const handleRun = () => {
    setLoading(true);
    setResult(null);
    setTimeout(() => {
      setLoading(false);
      setResult(response);
    }, 1400);
  };

  return (
    <div className='space-y-3'>
      <button
        type='button'
        onClick={handleRun}
        disabled={loading}
        className={`inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold text-xs shadow-md shadow-blue-500/20 transition-all active:scale-[0.98] disabled:opacity-60 cursor-pointer ${className}`}
      >
        {loading ? (
          <>
            <Loader2 className='h-3.5 w-3.5 animate-spin text-blue-200' />
            <span>Analyzing Portfolio Data...</span>
          </>
        ) : (
          <>
            <Sparkles className='h-3.5 w-3.5 text-blue-200' />
            <span>{label}</span>
          </>
        )}
      </button>

      {result && (
        <div className='p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-blue-50/90 via-indigo-50/50 to-white dark:from-blue-950/60 dark:via-indigo-950/40 dark:to-slate-900 border border-blue-200/80 dark:border-blue-500/30 shadow-xs space-y-2 animate-in fade-in slide-in-from-top-2 duration-300'>
          <div className='flex items-center justify-between text-xs'>
            <div className='flex items-center gap-2 font-bold text-blue-700 dark:text-blue-300'>
              <Bot className='h-4 w-4 text-blue-600 dark:text-blue-400' />
              <span>{title}</span>
            </div>
            <span className='text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/30 px-2 py-0.5 rounded-full font-bold'>
              AI Verified
            </span>
          </div>
          <p className='text-xs text-gray-700 dark:text-gray-200 leading-relaxed'>{result}</p>
          <div className='flex items-center gap-1.5 text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold pt-1'>
            <CheckCircle className='h-3 w-3' />
            <span>Multi-factor rule assessment complete</span>
          </div>
        </div>
      )}
    </div>
  );
}
