'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Bot,
  Sliders,
  Save,
  RotateCcw,
  Loader2,
  Check,
  ArrowLeft,
  ShieldCheck,
} from 'lucide-react';
import {
  type InsuranceCopilotConfig,
  DEFAULT_COPILOT_CONFIG,
} from '@/lib/insurance/copilot-config';

type Props = {
  initialConfig: InsuranceCopilotConfig;
};

export function AdminInsuranceCopilotManager({ initialConfig }: Props) {
  const [copilotConfig, setCopilotConfig] = useState<InsuranceCopilotConfig>(
    initialConfig || DEFAULT_COPILOT_CONFIG
  );
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handleSaveCopilotConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingConfig(true);
    try {
      const res = await fetch('/api/admin/insurance-copilot-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(copilotConfig),
      });
      if (res.ok) {
        showToast('Insurance Co-Pilot quota & prompt template saved successfully!');
      } else {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || 'Failed to save configuration');
      }
    } catch {
      showToast('Network error while saving');
    } finally {
      setIsSavingConfig(false);
    }
  };

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
        <div>
          <div className='flex items-center gap-2'>
            <Link
              href='/admin/insurance'
              className='inline-flex items-center gap-1 text-xs font-bold text-gray-500 hover:text-purple-600 transition-colors'
            >
              <ArrowLeft className='h-3.5 w-3.5' />
              <span>Back to Insurance Deals</span>
            </Link>
            <span className='text-gray-300 dark:text-gray-700'>/</span>
            <span className='rounded-full bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 text-[10px] font-extrabold px-2.5 py-0.5'>
              AI ACTUARY & QUOTAS
            </span>
          </div>
          <h1 className='text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white mt-1'>
            Protection Co-Pilot Configuration
          </h1>
          <p className='text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5'>
            Manage monthly check allocations per subscription tier and customize the AI Actuary prompt
          </p>
        </div>
      </div>

      {toast && (
        <div className='p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold animate-in fade-in duration-150 flex items-center gap-2'>
          <Check className='h-4 w-4 text-emerald-600' />
          <span>{toast}</span>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSaveCopilotConfig} className='space-y-6'>
        {/* Plan Quota Card */}
        <div className='glass-card rounded-2xl border border-gray-200/80 dark:border-gray-800/80 p-5 sm:p-6 shadow-xs space-y-4'>
          <div className='flex items-center gap-2.5 pb-3 border-b border-gray-100 dark:border-gray-800'>
            <div className='p-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400'>
              <Sliders className='h-5 w-5' />
            </div>
            <div>
              <h3 className='font-bold text-gray-900 dark:text-white text-base'>
                Monthly Check Limits per Account Plan Tier
              </h3>
              <p className='text-xs text-gray-500'>
                Define how many times users on each plan can run the AI Protection Co-pilot per 30-day window
              </p>
            </div>
          </div>

          <div className='grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2'>
            {/* Free Plan Limit */}
            <div className='p-4 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-200/60 dark:border-gray-700/60 space-y-2'>
              <div className='flex items-center justify-between'>
                <span className='px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300'>
                  FREE PLAN
                </span>
                <span className='text-[10px] text-gray-400'>Default: 1/mo</span>
              </div>
              <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300'>
                Checks Allowed (per 30 days)
              </label>
              <input
                type='number'
                min='0'
                max='50'
                value={copilotConfig.freeMonthlyLimit}
                onChange={(e) =>
                  setCopilotConfig((prev) => ({
                    ...prev,
                    freeMonthlyLimit: parseInt(e.target.value) || 0,
                  }))
                }
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm font-bold text-gray-900 dark:text-white focus:outline-none focus:border-purple-500'
                required
              />
              <p className='text-[11px] text-gray-500'>
                Free users will be restricted once this count is exhausted within 30 days.
              </p>
            </div>

            {/* Pro Plan Limit */}
            <div className='p-4 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-200/60 dark:border-gray-700/60 space-y-2'>
              <div className='flex items-center justify-between'>
                <span className='px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'>
                  PRO PLAN
                </span>
                <span className='text-[10px] text-gray-400'>Default: 10/mo</span>
              </div>
              <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300'>
                Checks Allowed (per 30 days)
              </label>
              <input
                type='number'
                min='1'
                max='500'
                value={copilotConfig.proMonthlyLimit}
                onChange={(e) =>
                  setCopilotConfig((prev) => ({
                    ...prev,
                    proMonthlyLimit: parseInt(e.target.value) || 1,
                  }))
                }
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm font-bold text-gray-900 dark:text-white focus:outline-none focus:border-purple-500'
                required
              />
              <p className='text-[11px] text-gray-500'>
                Higher allocation for paying subscribers looking for frequent reviews.
              </p>
            </div>

            {/* Elite Plan Limit */}
            <div className='p-4 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-200/60 dark:border-gray-700/60 space-y-2'>
              <div className='flex items-center justify-between'>
                <span className='px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300'>
                  ELITE PLAN
                </span>
                <span className='text-[10px] text-gray-400'>Unlimited (999)</span>
              </div>
              <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300'>
                Checks Allowed (per 30 days)
              </label>
              <input
                type='number'
                min='1'
                max='9999'
                value={copilotConfig.eliteMonthlyLimit}
                onChange={(e) =>
                  setCopilotConfig((prev) => ({
                    ...prev,
                    eliteMonthlyLimit: parseInt(e.target.value) || 999,
                  }))
                }
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm font-bold text-gray-900 dark:text-white focus:outline-none focus:border-purple-500'
                required
              />
              <p className='text-[11px] text-gray-500'>
                Set to 999 for unlimited fair use for VIP / Family office users.
              </p>
            </div>
          </div>
        </div>

        {/* Prompt Template & Guidelines Card */}
        <div className='glass-card rounded-2xl border border-gray-200/80 dark:border-gray-800/80 p-5 sm:p-6 shadow-xs space-y-4'>
          <div className='flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800'>
            <div className='flex items-center gap-2.5'>
              <div className='p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400'>
                <Bot className='h-5 w-5' />
              </div>
              <div>
                <h3 className='font-bold text-gray-900 dark:text-white text-base'>
                  AI Protection Actuary Prompt Template & Instructions
                </h3>
                <p className='text-xs text-gray-500'>
                  Customize instructions given to the multi-AI engine when advising users on insurance gaps
                </p>
              </div>
            </div>

            <button
              type='button'
              onClick={() =>
                setCopilotConfig((prev) => ({
                  ...prev,
                  systemPromptTemplate: DEFAULT_COPILOT_CONFIG.systemPromptTemplate,
                }))
              }
              className='inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 px-2.5 py-1 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50'
            >
              <RotateCcw className='h-3 w-3' />
              <span>Reset to Default</span>
            </button>
          </div>

          <div className='space-y-2'>
            <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300'>
              System Prompt Template
            </label>
            <textarea
              rows={12}
              value={copilotConfig.systemPromptTemplate}
              onChange={(e) =>
                setCopilotConfig((prev) => ({
                  ...prev,
                  systemPromptTemplate: e.target.value,
                }))
              }
              className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-3.5 text-xs font-mono text-gray-800 dark:text-gray-200 leading-relaxed focus:outline-none focus:border-purple-500'
              required
            />
            <p className='text-[11px] text-gray-400'>
              The AI combines this prompt template with the user's demographic profile (age, city, dependents, income, loans, and existing policies).
            </p>
          </div>
        </div>

        {/* Action Bar */}
        <div className='flex items-center justify-end gap-3 pt-2'>
          <button
            type='submit'
            disabled={isSavingConfig}
            className='inline-flex items-center gap-2 rounded-xl bg-purple-600 text-white px-5 py-2.5 text-xs font-bold shadow-md shadow-purple-500/20 hover:bg-purple-500 disabled:opacity-50 transition-all'
          >
            {isSavingConfig ? (
              <>
                <Loader2 className='h-4 w-4 animate-spin' />
                <span>Saving Configuration...</span>
              </>
            ) : (
              <>
                <Save className='h-4 w-4' />
                <span>Save Configuration</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
