'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  Landmark,
  Edit2,
  Check,
  X,
  Loader2,
  Calendar,
  Sparkles,
} from 'lucide-react';
import { formatINR } from '@/lib/calculators';
import type { PendingConfirmation } from '@/lib/finances/si-engine';

type Props = {
  pendingList: PendingConfirmation[];
  onConfirmed?: () => void;
  filterType?: 'INCOME' | 'EXPENSE' | 'INVESTMENT';
};

export function PendingConfirmationBanner({
  pendingList,
  onConfirmed,
  filterType,
}: Props) {
  const filtered = filterType
    ? pendingList.filter((p) => p.type === filterType)
    : pendingList;

  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<PendingConfirmation | null>(null);
  const [editAmount, setEditAmount] = useState('');
  const [editNote, setEditNote] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  if (filtered.length === 0) return null;

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const handleConfirm = async (item: PendingConfirmation, customAmount?: number, note?: string) => {
    setLoadingId(item.siId);
    try {
      const res = await fetch('/api/finances/standing-instructions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'CONFIRM',
          siId: item.siId,
          type: item.type,
          actualAmount: customAmount || item.amount,
          bankAccountId: item.bankAccountId,
          cycleKey: item.cycleKey,
          note: note || undefined,
        }),
      });

      if (!res.ok) {
        const json = await res.json();
        throw new Error(json.error || 'Failed to confirm');
      }

      if (item.type === 'INVESTMENT') {
        showToast(
          `Confirmed: ₹${(customAmount || item.amount).toLocaleString('en-IN')} SIP paid! Added to Investment, logged in Expenses, and balance debited.`
        );
      } else if (item.type === 'INCOME') {
        showToast(
          `Confirmed: ₹${(customAmount || item.amount).toLocaleString('en-IN')} credited to ${item.bankAccount?.bankName || 'bank account'}!`
        );
      } else {
        showToast(
          `Confirmed: ₹${(customAmount || item.amount).toLocaleString('en-IN')} debited from ${item.bankAccount?.bankName || 'bank account'}!`
        );
      }
      setEditingItem(null);
      if (onConfirmed) onConfirmed();
    } catch (err: any) {
      showToast(err.message || 'Confirmation failed');
    } finally {
      setLoadingId(null);
    }
  };

  const handleSkip = async (item: PendingConfirmation) => {
    setLoadingId(item.siId);
    try {
      const res = await fetch('/api/finances/standing-instructions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'SKIP',
          siId: item.siId,
          cycleKey: item.cycleKey,
        }),
      });

      if (!res.ok) throw new Error('Failed to skip');
      showToast(`Skipped ${item.name} for this month.`);
      if (onConfirmed) onConfirmed();
    } catch (err: any) {
      showToast(err.message || 'Skip failed');
    } finally {
      setLoadingId(null);
    }
  };

  const isInvestmentOnly = filterType === 'INVESTMENT';

  return (
    <div className={`rounded-2xl border p-4 sm:p-5 shadow-xs space-y-3.5 animate-in fade-in duration-200 ${
      isInvestmentOnly
        ? 'border-violet-300/80 dark:border-violet-900/70 bg-gradient-to-r from-violet-50/90 via-purple-50/40 to-violet-50/80 dark:from-violet-950/30 dark:via-gray-900 dark:to-gray-900'
        : 'border-amber-300/80 dark:border-amber-900/70 bg-gradient-to-r from-amber-50/90 via-orange-50/40 to-amber-50/80 dark:from-amber-950/30 dark:via-gray-900 dark:to-gray-900'
    }`}>
      {/* Toast */}
      {toastMsg && (
        <div className='fixed bottom-6 right-6 z-50 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 px-4 py-3 text-xs font-semibold shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2'>
          <Check className='h-4 w-4 text-emerald-400 dark:text-emerald-600' />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Banner Header */}
      <div className={`flex items-center justify-between gap-3 border-b pb-2.5 ${
        isInvestmentOnly ? 'border-violet-200/60 dark:border-violet-900/50' : 'border-amber-200/60 dark:border-amber-900/50'
      }`}>
        <div className='flex items-center gap-2'>
          <div className={`p-1.5 rounded-lg ${
            isInvestmentOnly
              ? 'bg-violet-500/10 text-violet-600 dark:text-violet-400'
              : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
          }`}>
            <AlertCircle className='h-4 w-4' />
          </div>
          <div>
            <h3 className='font-bold text-gray-900 dark:text-white text-sm tracking-tight flex items-center gap-2'>
              <span>{isInvestmentOnly ? 'Systematic SIP Verification Required' : 'Standing Instruction Verification Required'}</span>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold border ${
                isInvestmentOnly
                  ? 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20'
                  : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
              }`}>
                {filtered.length} Pending
              </span>
            </h3>
            <p className='text-[11px] text-gray-500 dark:text-gray-400'>
              {isInvestmentOnly
                ? 'Confirm if your scheduled SIP debited from bank today to update portfolio holdings, log expense, and manage bank balance.'
                : 'Confirm if scheduled credits or debits took place to keep actual account balances accurate.'}
            </p>
          </div>
        </div>
      </div>

      {/* Pending Items List */}
      <div className='space-y-2.5'>
        {filtered.map((item) => {
          const isIncome = item.type === 'INCOME';
          const isInvestment = item.type === 'INVESTMENT';
          const isBusy = loadingId === item.siId;

          return (
            <div
              key={item.siId}
              className='p-3.5 rounded-xl border border-white/80 dark:border-gray-800 bg-white/90 dark:bg-gray-900/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3'
            >
              <div className='flex items-start gap-3'>
                <div
                  className={`p-2 rounded-xl mt-0.5 shrink-0 ${
                    isInvestment
                      ? 'bg-violet-500/10 text-violet-600 dark:text-violet-400'
                      : isIncome
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {isInvestment ? (
                    <Sparkles className='h-4 w-4' />
                  ) : isIncome ? (
                    <ArrowUpRight className='h-4 w-4' />
                  ) : (
                    <ArrowDownRight className='h-4 w-4' />
                  )}
                </div>

                <div>
                  <div className='flex items-center gap-2 flex-wrap'>
                    <h4 className='font-bold text-gray-900 dark:text-white text-sm'>
                      {item.name}
                    </h4>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                        isInvestment
                          ? 'bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300'
                          : isIncome
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                          : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {isInvestment ? 'SIP Investment' : item.category.replaceAll('_', ' ')}
                    </span>
                    {item.isOverdue && (
                      <span className='rounded-md bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 px-1.5 py-0.5 text-[10px] font-bold'>
                        Scheduled on {item.dueDay}th
                      </span>
                    )}
                  </div>

                  <p className='text-xs text-gray-500 dark:text-gray-400 mt-0.5 flex items-center gap-2 flex-wrap'>
                    <span className='font-extrabold text-gray-900 dark:text-white'>
                      {formatINR(item.amount)}
                    </span>
                    {item.bankAccount ? (
                      <span className='inline-flex items-center gap-1 text-[11px] text-gray-600 dark:text-gray-300'>
                        <Landmark className='h-3 w-3 text-blue-500' />
                        {item.bankAccount.bankName} ({item.bankAccount.accountAlias}) • Balance: {formatINR(item.bankAccount.balance)}
                      </span>
                    ) : (
                      <span className='text-[11px] text-gray-400'>No bank linked</span>
                    )}
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className='flex items-center gap-2 self-start md:self-center shrink-0 flex-wrap'>
                <button
                  onClick={() => handleConfirm(item)}
                  disabled={isBusy}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white shadow-xs transition-all disabled:opacity-50 ${
                    isInvestment
                      ? 'bg-violet-600 hover:bg-violet-500 shadow-violet-500/20'
                      : isIncome
                      ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-500/20'
                      : 'bg-rose-600 hover:bg-rose-500 shadow-rose-500/20'
                  }`}
                >
                  {isBusy ? (
                    <Loader2 className='h-3.5 w-3.5 animate-spin' />
                  ) : (
                    <Check className='h-3.5 w-3.5' />
                  )}
                  <span>{isInvestment ? 'Confirm SIP Paid' : isIncome ? 'Confirm Credited' : 'Confirm Debited'}</span>
                </button>

                <button
                  onClick={() => {
                    setEditingItem(item);
                    setEditAmount(String(item.amount));
                    setEditNote('');
                  }}
                  disabled={isBusy}
                  className='inline-flex items-center gap-1 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-all'
                >
                  <Edit2 className='h-3 w-3 text-gray-500' />
                  <span>Edit Amount</span>
                </button>

                <button
                  onClick={() => handleSkip(item)}
                  disabled={isBusy}
                  className='rounded-xl px-2.5 py-2 text-xs font-medium text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all'
                  title='Skip this occurrence'
                >
                  Skip
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit & Confirm Dialog */}
      {editingItem && (
        <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/60 backdrop-blur-sm animate-in fade-in duration-150'>
          <div className='relative w-full max-w-sm bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 p-5 space-y-4'>
            <div className='flex items-center justify-between pb-2 border-b border-gray-100 dark:border-gray-800'>
              <div className='flex items-center gap-2'>
                <Edit2 className='h-4 w-4 text-blue-500' />
                <h4 className='font-bold text-gray-900 dark:text-white text-sm'>
                  Edit Actual {editingItem.type === 'INCOME' ? 'Credit' : 'Debit'} Amount
                </h4>
              </div>
              <button
                onClick={() => setEditingItem(null)}
                className='p-1 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
              >
                <X className='h-4 w-4' />
              </button>
            </div>

            <p className='text-xs text-gray-500 dark:text-gray-400'>
              If the actual amount differed from the scheduled {formatINR(editingItem.amount)} (e.g. bonus, tax, bill variance), enter it below:
            </p>

            <div className='space-y-3'>
              <div>
                <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1'>
                  Actual Amount (₹)
                </label>
                <div className='relative'>
                  <span className='absolute left-3 top-2.5 text-gray-400 text-sm font-bold'>₹</span>
                  <input
                    type='number'
                    value={editAmount}
                    onChange={(e) => setEditAmount(e.target.value)}
                    className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 pl-7 pr-3 py-2 text-sm font-bold font-mono text-gray-900 dark:text-white focus:outline-none focus:border-blue-500'
                    placeholder='0'
                  />
                </div>
              </div>

              <div>
                <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1'>
                  Note / Reference (Optional)
                </label>
                <input
                  type='text'
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  placeholder='e.g. Added quarterly bonus, utility bill variation'
                  className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-xs text-gray-900 dark:text-white focus:outline-none focus:border-blue-500'
                />
              </div>
            </div>

            <div className='pt-2 flex items-center justify-end gap-2 border-t border-gray-100 dark:border-gray-800'>
              <button
                type='button'
                onClick={() => setEditingItem(null)}
                className='rounded-xl px-3.5 py-2 text-xs font-semibold text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
              >
                Cancel
              </button>
              <button
                type='button'
                onClick={() => {
                  const num = parseFloat(editAmount);
                  if (isNaN(num) || num <= 0) {
                    showToast('Please enter a valid amount');
                    return;
                  }
                  handleConfirm(editingItem, num, editNote);
                }}
                disabled={loadingId === editingItem.siId}
                className='rounded-xl bg-blue-600 text-white px-4 py-2 text-xs font-bold shadow-md shadow-blue-500/20 hover:bg-blue-500 disabled:opacity-50'
              >
                Confirm & Record
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
