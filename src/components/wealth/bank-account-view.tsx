'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Landmark, Plus, Trash2, ArrowUpRight, ArrowDownRight,
  Loader2, Wallet, TrendingUp, CreditCard, Sparkles,
} from 'lucide-react';
import { AddBankAccountModal } from './add-bank-account-modal';
import { BalanceAdvisor } from './balance-advisor';
import { BankLogo } from './bank-logo';

function formatINR(n: number) {
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  return sign + '₹' + abs.toLocaleString('en-IN', { maximumFractionDigits: 0 });
}

const ACCOUNT_TYPE_COLORS: Record<string, { bg: string; text: string }> = {
  SAVINGS:      { bg: 'bg-emerald-50 dark:bg-emerald-950/60', text: 'text-emerald-700 dark:text-emerald-300' },
  CURRENT:      { bg: 'bg-blue-50 dark:bg-blue-950/60',      text: 'text-blue-700 dark:text-blue-300' },
  SALARY:       { bg: 'bg-purple-50 dark:bg-purple-950/60',  text: 'text-purple-700 dark:text-purple-300' },
  ZERO_BALANCE: { bg: 'bg-gray-50 dark:bg-gray-800',         text: 'text-gray-700 dark:text-gray-300' },
};

const BANK_ABBR: Record<string, string> = {
  'HDFC Bank': 'HDFC', 'SBI': 'SBI', 'ICICI Bank': 'ICICI', 'Axis Bank': 'AXIS',
  'Kotak Mahindra': 'KOTAK', 'Bank of Baroda': 'BOB', 'PNB': 'PNB', 'YES Bank': 'YES',
  'Canara Bank': 'CAN', 'Union Bank': 'UBI', 'IndusInd Bank': 'INDUS', 'IDFC First Bank': 'IDFC',
};

type Account = {
  id: string;
  bankName: string;
  accountType: string;
  accountAlias: string;
  lastFourDigits?: string | null;
  openingBalance: number;
  balance: number;
  monthlyCredits: number;
  monthlyDebits: number;
  note?: string | null;
};

export function BankAccountView() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [totalBalance, setTotalBalance] = useState(0);
  const [monthlyExpenses, setMonthlyExpenses] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [baRes, finRes] = await Promise.all([
        fetch('/api/bank-accounts'),
        fetch('/api/finances'),
      ]);
      if (baRes.ok) {
        const d = await baRes.json();
        setAccounts(d.data?.accounts ?? []);
        setTotalBalance(d.data?.totalBalance ?? 0);
      }
      if (finRes.ok) {
        const d = await finRes.json();
        setMonthlyExpenses(d.data?.summary?.monthlyExpenses ?? 0);
      }
    } catch { /* ignore */ }
    setLoading(false);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleDelete = async (id: string) => {
    setDeleting(id);
    setAccounts((prev) => prev.filter((a) => a.id !== id));
    await fetch('/api/bank-accounts', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    }).catch(() => {});
    setDeleting(null);
    loadData();
  };

  const totalMonthlyIn = accounts.reduce((s, a) => s + a.monthlyCredits, 0);
  const totalMonthlyOut = accounts.reduce((s, a) => s + a.monthlyDebits, 0);

  return (
    <div className='space-y-6'>

      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
        <div>
          <span className='rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-[10px] font-bold px-2.5 py-0.5 inline-flex items-center gap-1'>
            <Landmark className='h-3 w-3' /> BANK ACCOUNTS
          </span>
          <h2 className='text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight mt-1'>
            Bank Accounts & Balance Tracker
          </h2>
          <p className='text-xs text-gray-500 dark:text-gray-400 mt-0.5'>
            Track balances across all accounts — income credits, expense debits & idle fund suggestions
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className='inline-flex items-center gap-1.5 rounded-xl bg-blue-600 text-white px-4 py-2.5 text-xs font-bold shadow-md shadow-blue-500/20 hover:bg-blue-500 transition-all self-start sm:self-auto'
        >
          <Plus className='h-4 w-4' /> Add Bank Account
        </button>
      </div>

      {/* Stat Cards */}
      <div className='grid grid-cols-2 sm:grid-cols-4 gap-4'>
        {[
          { label: 'Total Bank Balance', value: formatINR(totalBalance), icon: Landmark, color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-500/10' },
          { label: 'Monthly Credits',    value: formatINR(totalMonthlyIn),  icon: ArrowUpRight,   color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-500/10' },
          { label: 'Monthly Debits',     value: formatINR(totalMonthlyOut), icon: ArrowDownRight,  color: 'text-rose-600 dark:text-rose-400',    bg: 'bg-rose-500/10'   },
          { label: 'Accounts Linked',    value: String(accounts.length),    icon: CreditCard,      color: 'text-purple-600 dark:text-purple-400', bg: 'bg-purple-500/10' },
        ].map((c) => (
          <div key={c.label} className='glass-card p-4 rounded-2xl border border-gray-200/80 dark:border-gray-800/80 shadow-xs'>
            <div className={`p-2 rounded-lg w-fit mb-2 ${c.bg}`}>
              <c.icon className={`h-4 w-4 ${c.color}`} />
            </div>
            <p className='text-[11px] text-gray-500 dark:text-gray-400 font-medium'>{c.label}</p>
            <p className={`text-lg font-extrabold font-mono mt-0.5 ${c.color}`}>{c.value}</p>
          </div>
        ))}
      </div>

      {/* Account Cards */}
      <div className='glass-card p-5 border border-gray-200/80 dark:border-gray-800/80 shadow-xs rounded-2xl space-y-3'>
        <div className='flex items-center justify-between pb-2 border-b border-gray-100 dark:border-gray-800'>
          <h3 className='font-bold text-gray-900 dark:text-white text-sm flex items-center gap-2'>
            <Wallet className='h-4 w-4 text-blue-500' /> Your Accounts
          </h3>
          <span className='text-[11px] text-gray-400'>{accounts.length} linked</span>
        </div>

        {loading ? (
          <div className='flex items-center justify-center py-10 text-gray-400 gap-2 text-xs'>
            <Loader2 className='h-4 w-4 animate-spin' /> Loading accounts...
          </div>
        ) : accounts.length === 0 ? (
          <div className='py-10 text-center border border-dashed border-gray-200 dark:border-gray-800 rounded-xl'>
            <Landmark className='h-8 w-8 text-gray-300 mx-auto mb-2' />
            <p className='text-sm font-semibold text-gray-400'>No bank accounts yet</p>
            <p className='text-xs text-gray-400 mt-1'>Click "+ Add Bank Account" to start tracking your balances</p>
          </div>
        ) : (
          accounts.map((acc) => {
            const typeColor = ACCOUNT_TYPE_COLORS[acc.accountType] ?? ACCOUNT_TYPE_COLORS.SAVINGS;
            const abbr = BANK_ABBR[acc.bankName] ?? acc.bankName.slice(0, 4).toUpperCase();
            const isNeg = acc.balance < 0;

            return (
              <div
                key={acc.id}
                className='group rounded-xl border border-gray-100 dark:border-gray-800 bg-white/60 dark:bg-gray-800/40 p-4 transition-all hover:border-blue-200 hover:shadow-xs'
              >
                <div className='flex items-center justify-between gap-3'>
                  {/* Left */}
                  <div className='flex items-center gap-3 min-w-0'>
                    {/* Bank Logo */}
                    <BankLogo bankName={acc.bankName} size='md' />
                    <div className='min-w-0'>
                      <p className='font-bold text-gray-900 dark:text-white text-sm truncate'>{acc.accountAlias}</p>
                      <div className='flex items-center gap-2 mt-0.5'>
                        <span className='text-[10px] text-gray-400'>{acc.bankName}</span>
                        <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${typeColor.bg} ${typeColor.text}`}>
                          {acc.accountType.replace('_', ' ')}
                        </span>
                        {acc.lastFourDigits && (
                          <span className='text-[10px] text-gray-400 font-mono'>••••{acc.lastFourDigits}</span>
                        )}
                      </div>
                      <div className='flex gap-3 mt-1 text-[10px]'>
                        <span className='text-emerald-600 dark:text-emerald-400 font-semibold'>
                          +{formatINR(acc.monthlyCredits)}/mo in
                        </span>
                        <span className='text-rose-500 font-semibold'>
                          -{formatINR(acc.monthlyDebits)}/mo out
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: balance + delete */}
                  <div className='flex items-center gap-3 shrink-0'>
                    <div className='text-right'>
                      <p className='text-[10px] text-gray-400 uppercase font-bold'>Balance</p>
                      <p className={`font-mono font-extrabold text-lg ${isNeg ? 'text-rose-600' : 'text-blue-600 dark:text-blue-400'}`}>
                        {formatINR(acc.balance)}
                      </p>
                    </div>
                    {confirmDeleteId === acc.id ? (
                      <div className='flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/80 p-1 rounded-lg border border-rose-200 dark:border-rose-900 animate-in fade-in duration-150'>
                        <span className='text-[10px] font-bold text-rose-700 dark:text-rose-300 px-1'>Delete?</span>
                        <button
                          onClick={() => {
                            setConfirmDeleteId(null);
                            handleDelete(acc.id);
                          }}
                          disabled={deleting === acc.id}
                          className='px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-bold hover:bg-rose-500 disabled:opacity-50'
                        >
                          {deleting === acc.id ? <Loader2 className='h-3 w-3 animate-spin' /> : 'Yes'}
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
                        onClick={() => setConfirmDeleteId(acc.id)}
                        className='p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-all'
                        title='Delete account'
                      >
                        <Trash2 className='h-4 w-4' />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* AI Advisor */}
      <BalanceAdvisor accounts={accounts} monthlyExpenses={monthlyExpenses} />

      <AddBankAccountModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={loadData}
      />
    </div>
  );
}
