'use client';

import { useState } from 'react';
import { Landmark, TrendingUp } from 'lucide-react';
import { BankAccountView } from './bank-account-view';
import { FullWealthManager } from './full-wealth-manager';

export function WealthTabsView({ initialCustomAccounts }: { initialCustomAccounts?: any[] }) {
  const [activeTab, setActiveTab] = useState<'bank' | 'portfolio'>('bank');

  return (
    <div className='space-y-6'>
      {/* Tab Switcher */}
      <div className='inline-flex p-1 rounded-xl bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700'>
        <button
          onClick={() => setActiveTab('bank')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'bank'
              ? 'bg-white dark:bg-gray-900 text-blue-600 dark:text-blue-400 shadow-xs'
              : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          <Landmark className='h-4 w-4' />
          Bank Accounts & Balances
        </button>
        <button
          onClick={() => setActiveTab('portfolio')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'portfolio'
              ? 'bg-white dark:bg-gray-900 text-emerald-600 dark:text-emerald-400 shadow-xs'
              : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          <TrendingUp className='h-4 w-4' />
          Overall Net Wealth Breakdown
        </button>
      </div>

      {activeTab === 'bank' ? (
        <BankAccountView />
      ) : (
        <FullWealthManager initialAccounts={initialCustomAccounts} />
      )}
    </div>
  );
}
