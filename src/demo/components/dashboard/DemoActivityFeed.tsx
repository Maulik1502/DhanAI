'use client';

import React from 'react';
import { ArrowDownLeft, ArrowUpRight, Repeat } from 'lucide-react';

export function DemoActivityFeed() {
  const activities = [
    {
      id: 'act-1',
      title: 'Salary Credit: Cloudflare Global UK',
      subtitle: 'Barclays Premier (..4192) • Direct Wire',
      amount: '+₹1,25,000',
      date: 'Yesterday, 09:30 AM',
      type: 'INCOME',
    },
    {
      id: 'act-2',
      title: 'Automated SIP: Vanguard FTSE All-World',
      subtitle: 'HSBC Global (..9021) • Monthly DCA',
      amount: '-₹18,000',
      date: '28 Oct, 08:00 AM',
      type: 'INVESTMENT',
    },
    {
      id: 'act-3',
      title: 'Residential Mortgage Repayment',
      subtitle: 'Barclays Bank Loan Service • Fixed Rate',
      amount: '-₹22,000',
      date: '25 Oct, 11:15 AM',
      type: 'EMI',
    },
    {
      id: 'act-4',
      title: 'Advisory Retainer Fee Credit',
      subtitle: 'Standard Chartered (..8310) • FinTech Board',
      amount: '+₹15,000',
      date: '22 Oct, 02:45 PM',
      type: 'INCOME',
    },
    {
      id: 'act-5',
      title: 'Vanguard All-World Dividend Reinvestment',
      subtitle: 'Royal Mint Vault & HSBC Sweep',
      amount: '+₹14,200',
      date: '18 Oct, 10:00 AM',
      type: 'DIVIDEND',
    },
  ];

  return (
    <div className='glass-card p-6 border border-gray-200/80 dark:border-gray-800/80 shadow-xs rounded-2xl space-y-4'>
      <div className='flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800'>
        <div className='flex items-center gap-2'>
          <div className='p-1.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400'>
            <Repeat className='h-4 w-4' />
          </div>
          <div>
            <h3 className='text-sm sm:text-base font-bold text-gray-900 dark:text-white'>
              Recent Cashflow &amp; SIP Activity
            </h3>
            <p className='text-xs text-gray-500 dark:text-gray-400'>
              Automated audit trail of salary credits, systematic SIPs &amp; debt debits
            </p>
          </div>
        </div>
        <span className='text-[10px] font-bold text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 px-2.5 py-1 rounded-full'>
          Live Ledger Snapshot
        </span>
      </div>

      <div className='divide-y divide-gray-100 dark:divide-gray-800 space-y-0.5'>
        {activities.map((item) => {
          const isCredit = item.amount.startsWith('+');
          return (
            <div key={item.id} className='py-3 flex items-center justify-between gap-3 text-xs'>
              <div className='flex items-center gap-3'>
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-xl font-bold ${
                    isCredit
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                      : 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/20'
                  }`}
                >
                  {isCredit ? (
                    <ArrowDownLeft className='h-4 w-4' />
                  ) : (
                    <ArrowUpRight className='h-4 w-4' />
                  )}
                </div>
                <div>
                  <p className='font-bold text-gray-900 dark:text-white leading-tight'>{item.title}</p>
                  <p className='text-[11px] text-gray-500 dark:text-gray-400 mt-0.5'>{item.subtitle}</p>
                </div>
              </div>

              <div className='text-right shrink-0'>
                <p
                  className={`font-mono font-bold text-sm ${
                    isCredit ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-900 dark:text-gray-100'
                  }`}
                >
                  {item.amount}
                </p>
                <p className='text-[10px] text-gray-400 mt-0.5'>{item.date}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
