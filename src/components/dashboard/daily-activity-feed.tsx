'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  Calendar,
  CreditCard,
  TrendingUp,
  TrendingDown,
  Clock,
  Plus,
  Trash2,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import { formatINR } from '@/lib/calculators';

type ActivityItem = {
  id: string;
  type: 'INCOME' | 'EXPENSE' | 'BILL' | 'EMI' | 'INTEREST';
  title: string;
  amount: number;
  date: string;
  account: string;
  status: 'COMPLETED' | 'PENDING' | 'DUE_SOON';
  category?: string;
  isCustom?: boolean;
};

type Props = {
  incomes?: any[];
  expenses?: any[];
};

export function DailyActivityFeed({ incomes = [], expenses = [] }: Props) {
  const [extraActivities, setExtraActivities] = useState<ActivityItem[]>([]);
  const [hiddenIds, setHiddenIds] = useState<string[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newType, setNewType] = useState<'EXPENSE' | 'INCOME'>('EXPENSE');
  const [newAccount, setNewAccount] = useState('Cash / Wallet');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Load custom extra activities & hidden items from localStorage
  useEffect(() => {
    try {
      const savedExtras = localStorage.getItem('dhanai_extra_activities');
      if (savedExtras) setExtraActivities(JSON.parse(savedExtras));
      const savedHidden = localStorage.getItem('dhanai_hidden_activities');
      if (savedHidden) setHiddenIds(JSON.parse(savedHidden));
    } catch {}
  }, []);

  const saveExtras = (items: ActivityItem[]) => {
    setExtraActivities(items);
    try {
      localStorage.setItem('dhanai_extra_activities', JSON.stringify(items));
    } catch {}
  };

  const saveHidden = (ids: string[]) => {
    setHiddenIds(ids);
    try {
      localStorage.setItem('dhanai_hidden_activities', JSON.stringify(ids));
    } catch {}
  };

  // Convert real incomes and expenses to activity stream items
  const derivedActivities = useMemo(() => {
    const list: ActivityItem[] = [];

    // Real Incomes
    incomes.forEach((inc: any) => {
      list.push({
        id: `inc-${inc.id}`,
        type: inc.type === 'DIVIDEND' ? 'INTEREST' : 'INCOME',
        title: inc.name,
        amount: inc.amount,
        date: inc.creditDay ? `Monthly on ${inc.creditDay}th` : 'Scheduled Inflow',
        account: inc.creditMode === 'CASH' ? 'Cash / Wallet' : 'Bank Account',
        status: 'COMPLETED',
        category: inc.type,
      });
    });

    // Real Expenses & EMIs
    expenses.forEach((exp: any) => {
      list.push({
        id: `exp-${exp.id}`,
        type: exp.isEMI ? 'EMI' : 'EXPENSE',
        title: exp.name,
        amount: exp.amount,
        date: exp.isEMI ? 'Monthly EMI Debit' : 'Recurring Outflow',
        account: exp.bankName || 'Bank / Card',
        status: exp.isEMI ? 'DUE_SOON' : 'COMPLETED',
        category: exp.category,
      });
    });

    return list;
  }, [incomes, expenses]);

  // Combine derived + manual extra activities, filter out deleted/hidden ones
  const allActivities = useMemo(() => {
    const combined = [...extraActivities, ...derivedActivities];
    return combined.filter((a) => !hiddenIds.includes(a.id));
  }, [extraActivities, derivedActivities, hiddenIds]);

  const handleAddExtra = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(newAmount);
    if (!newTitle.trim() || isNaN(val) || val <= 0) return;

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const item: ActivityItem = {
      id: `custom-${Date.now()}`,
      type: newType,
      title: newTitle.trim(),
      amount: val,
      date: `Today, ${timeStr}`,
      account: newAccount.trim() || 'Cash / Card',
      status: 'COMPLETED',
      isCustom: true,
    };

    saveExtras([item, ...extraActivities]);
    setNewTitle('');
    setNewAmount('');
    setShowAddForm(false);
  };

  const handleDelete = (id: string) => {
    if (id.startsWith('custom-')) {
      // Remove from custom extras
      saveExtras(extraActivities.filter((a) => a.id !== id));
    } else {
      // Hide derived item
      saveHidden([...hiddenIds, id]);
    }
    setConfirmDeleteId(null);
  };

  return (
    <div className='glass-card p-6 border border-gray-200/80 dark:border-gray-800/80 shadow-xs space-y-4 rounded-2xl'>
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-gray-100 dark:border-gray-800'>
        <div className='flex items-center gap-2.5'>
          <div className='p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400'>
            <Clock className='h-5 w-5' />
          </div>
          <div>
            <h2 className='font-bold text-gray-900 dark:text-white text-base tracking-tight'>
              Daily Financial Activity Stream
            </h2>
            <p className='text-xs text-gray-500 dark:text-gray-400'>
              Track your scheduled income credits, EMIs, and record daily out-of-pocket spends
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className='inline-flex items-center gap-1.5 rounded-xl bg-blue-600 text-white px-3.5 py-2 text-xs font-bold shadow-xs hover:bg-blue-500 transition-all self-start sm:self-auto'
        >
          <Plus className='h-3.5 w-3.5' />
          <span>Record Daily Spend / Inflow</span>
        </button>
      </div>

      {/* Quick Add Extra Spend Inline Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddExtra}
          className='p-4 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/50 space-y-3 animate-in fade-in duration-150'
        >
          <div className='grid grid-cols-1 sm:grid-cols-4 gap-3'>
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as any)}
              className='rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-xs font-bold text-gray-900 dark:text-white'
            >
              <option value='EXPENSE'>Daily Expense</option>
              <option value='INCOME'>Quick Inflow</option>
            </select>

            <input
              type='text'
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder='e.g., Groceries, Petrol, Dining out'
              className='sm:col-span-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3.5 py-2 text-xs text-gray-900 dark:text-white placeholder-gray-400'
              required
            />

            <div className='relative'>
              <span className='absolute left-3 top-2 text-xs font-bold text-gray-400'>₹</span>
              <input
                type='number'
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
                placeholder='Amount (₹)'
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 pl-7 pr-3 py-2 text-xs font-mono font-bold text-gray-900 dark:text-white'
                required
              />
            </div>
          </div>

          <div className='flex items-center justify-between pt-1'>
            <input
              type='text'
              value={newAccount}
              onChange={(e) => setNewAccount(e.target.value)}
              placeholder='Account / Mode (e.g. Cash, HDFC Card, UPI)'
              className='rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-1.5 text-xs text-gray-700 dark:text-gray-300 w-64'
            />

            <div className='flex items-center gap-2'>
              <button
                type='button'
                onClick={() => setShowAddForm(false)}
                className='px-3 py-1.5 text-xs text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg'
              >
                Cancel
              </button>
              <button
                type='submit'
                className='rounded-xl bg-blue-600 text-white px-4 py-1.5 text-xs font-bold hover:bg-blue-500'
              >
                Save Activity
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Activity Items List */}
      <div className='space-y-2.5'>
        {allActivities.length === 0 ? (
          <div className='py-10 text-center border border-dashed border-gray-200 dark:border-gray-800 rounded-xl'>
            <Clock className='h-8 w-8 text-gray-300 dark:text-gray-600 mx-auto mb-2' />
            <p className='text-sm font-semibold text-gray-500 dark:text-gray-400'>No activity recorded yet</p>
            <p className='text-xs text-gray-400 mt-1'>
              Your scheduled incomes and EMIs will appear here, or click &quot;Record Daily Spend / Inflow&quot; above.
            </p>
          </div>
        ) : (
          allActivities.map((item) => {
            const isIncome = item.type === 'INCOME' || item.type === 'INTEREST';
            return (
              <div
                key={item.id}
                className='flex items-center justify-between p-3 rounded-xl border border-gray-100 dark:border-gray-800 bg-white/60 dark:bg-gray-800/40 hover:border-gray-200 dark:hover:border-gray-700 transition-all'
              >
                <div className='flex items-center gap-3 min-w-0'>
                  <div
                    className={`p-2 rounded-xl text-xs shrink-0 ${
                      isIncome
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                        : item.type === 'EMI' || item.type === 'BILL'
                        ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                        : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {isIncome ? (
                      <TrendingUp className='h-4 w-4' />
                    ) : item.type === 'EMI' || item.type === 'BILL' ? (
                      <CreditCard className='h-4 w-4' />
                    ) : (
                      <TrendingDown className='h-4 w-4' />
                    )}
                  </div>

                  <div className='min-w-0'>
                    <div className='flex items-center gap-2'>
                      <h3 className='font-bold text-gray-900 dark:text-white text-xs sm:text-sm truncate'>{item.title}</h3>
                      <span className='rounded-md bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 text-[10px] font-medium text-gray-600 dark:text-gray-300 shrink-0'>
                        {item.account}
                      </span>
                    </div>
                    <p className='text-[11px] text-gray-400 flex items-center gap-1 mt-0.5'>
                      <Calendar className='h-3 w-3' /> {item.date}
                    </p>
                  </div>
                </div>

                <div className='flex items-center gap-3 shrink-0'>
                  <div className='text-right'>
                    <span
                      className={`font-mono font-extrabold text-sm ${
                        isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {isIncome ? '+' : '-'}
                      {formatINR(item.amount)}
                    </span>
                    <p className='text-[10px] font-bold text-gray-400 capitalize'>{item.status.replace('_', ' ')}</p>
                  </div>

                  {confirmDeleteId === item.id ? (
                    <div className='flex items-center gap-1 bg-rose-50 dark:bg-rose-950/80 p-1 rounded-lg border border-rose-200 dark:border-rose-900 animate-in fade-in duration-150'>
                      <span className='text-[10px] font-bold text-rose-700 dark:text-rose-300 px-1'>Delete?</span>
                      <button
                        onClick={() => handleDelete(item.id)}
                        className='px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-bold hover:bg-rose-500'
                      >
                        Yes
                      </button>
                      <button
                        onClick={() => setConfirmDeleteId(null)}
                        className='px-2 py-0.5 rounded-md bg-gray-200 dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-[10px] font-medium hover:bg-gray-300'
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmDeleteId(item.id)}
                      className='p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-all'
                      title='Delete / dismiss from stream'
                    >
                      <Trash2 className='h-3.5 w-3.5' />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
