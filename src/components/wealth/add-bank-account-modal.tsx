'use client';

import { useState } from 'react';
import { X, Landmark, Loader2, Plus } from 'lucide-react';
import { BankLogo } from './bank-logo';

type Props = { isOpen: boolean; onClose: () => void; onSuccess: () => void };

const BANK_PRESETS = [
  'HDFC Bank', 'SBI', 'ICICI Bank', 'Axis Bank', 'Kotak Mahindra',
  'Bank of Baroda', 'PNB', 'YES Bank', 'Canara Bank', 'Union Bank',
  'IndusInd Bank', 'IDFC First Bank',
];

const ACCOUNT_TYPES = [
  { value: 'SAVINGS',      label: 'Savings A/c' },
  { value: 'CURRENT',      label: 'Current A/c' },
  { value: 'SALARY',       label: 'Salary A/c' },
  { value: 'ZERO_BALANCE', label: 'Zero Balance' },
];

export function AddBankAccountModal({ isOpen, onClose, onSuccess }: Props) {
  const [bankName,       setBankName]       = useState('');
  const [accountType,    setAccountType]    = useState('SAVINGS');
  const [accountAlias,   setAccountAlias]   = useState('');
  const [lastFour,       setLastFour]       = useState('');
  const [openingBalance, setOpeningBalance] = useState('');
  const [note,           setNote]           = useState('');
  const [loading,        setLoading]        = useState(false);
  const [error,          setError]          = useState('');

  if (!isOpen) return null;

  const reset = () => {
    setBankName(''); setAccountType('SAVINGS'); setAccountAlias('');
    setLastFour(''); setOpeningBalance(''); setNote(''); setError('');
  };

  const handleClose = () => { reset(); onClose(); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!bankName.trim())     { setError('Please select or enter a bank name.'); return; }
    if (!accountAlias.trim()) { setError('Please enter an account alias/label.'); return; }

    setLoading(true);
    try {
      const res = await fetch('/api/bank-accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bankName: bankName.trim(),
          accountType,
          accountAlias: accountAlias.trim(),
          lastFourDigits: lastFour.trim() || undefined,
          openingBalance: parseFloat(openingBalance) || 0,
          note: note.trim() || undefined,
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Failed to add bank account');
      }
      reset();
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/50 backdrop-blur-sm animate-in fade-in duration-200'>
      <div className='relative w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 p-6 max-h-[90vh] overflow-y-auto'>

        {/* Header */}
        <div className='flex items-center justify-between pb-4 border-b border-gray-100 dark:border-gray-800'>
          <div className='flex items-center gap-2.5'>
            <div className='p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400'>
              <Landmark className='h-5 w-5' />
            </div>
            <div>
              <h2 className='font-bold text-gray-900 dark:text-white text-lg tracking-tight'>Add Bank Account</h2>
              <p className='text-xs text-gray-500 dark:text-gray-400'>Link a bank to track income credits & balance</p>
            </div>
          </div>
          <button onClick={handleClose} className='p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all'>
            <X className='h-5 w-5' />
          </button>
        </div>

        {error && (
          <div className='mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 text-xs font-medium'>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className='mt-4 space-y-4'>

          {/* Bank Preset Grid */}
          <div>
            <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2'>
              Select Bank <span className='text-rose-500'>*</span>
            </label>
            <div className='flex flex-wrap gap-2 mb-2'>
              {BANK_PRESETS.map((b) => (
                <button
                  key={b}
                  type='button'
                  onClick={() => setBankName(b)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all ${
                    bankName === b
                      ? 'bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-500/20'
                      : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-blue-300'
                  }`}
                >
                  <BankLogo bankName={b} size='sm' className='h-4 w-4 rounded-xs p-0.5' />
                  <span>{b}</span>
                </button>
              ))}
            </div>
            <div className='relative flex items-center'>
              {bankName && (
                <div className='absolute left-3 flex items-center pointer-events-none'>
                  <BankLogo bankName={bankName} size='sm' className='h-5 w-5 rounded-md p-0.5' />
                </div>
              )}
              <input
                type='text'
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder='Or type a bank name...'
                className={`w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 ${
                  bankName ? 'pl-11' : 'pl-3.5'
                } pr-3.5 py-2 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:border-blue-500 focus:outline-none transition-all`}
              />
            </div>
          </div>

          {/* Account Type */}
          <div>
            <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5'>Account Type</label>
            <div className='flex gap-2 flex-wrap'>
              {ACCOUNT_TYPES.map((t) => (
                <button
                  key={t.value}
                  type='button'
                  onClick={() => setAccountType(t.value)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-all ${
                    accountType === t.value
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:border-emerald-300'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Alias */}
          <div>
            <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1'>
              Account Label / Alias <span className='text-rose-500'>*</span>
            </label>
            <input
              type='text'
              value={accountAlias}
              onChange={(e) => setAccountAlias(e.target.value)}
              placeholder='e.g. My HDFC Salary A/c, SBI Joint A/c'
              className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:border-blue-500 focus:outline-none transition-all'
              required
            />
          </div>

          {/* Last 4 + Opening Balance */}
          <div className='grid grid-cols-2 gap-3'>
            <div>
              <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1'>
                Last 4 Digits <span className='text-gray-400 font-normal'>(Optional)</span>
              </label>
              <input
                type='text'
                maxLength={4}
                value={lastFour}
                onChange={(e) => setLastFour(e.target.value.replace(/\D/g, ''))}
                placeholder='XXXX'
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3.5 py-2.5 text-sm font-mono text-gray-900 dark:text-white placeholder-gray-400 focus:border-blue-500 focus:outline-none transition-all'
              />
            </div>
            <div>
              <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1'>
                Current Balance (₹)
              </label>
              <div className='relative'>
                <span className='absolute left-3 top-2.5 text-gray-400 text-sm font-bold'>₹</span>
                <input
                  type='number'
                  step='any'
                  min='0'
                  value={openingBalance}
                  onChange={(e) => setOpeningBalance(e.target.value)}
                  placeholder='0'
                  className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 pl-7 pr-3.5 py-2.5 text-sm font-mono font-bold text-gray-900 dark:text-white placeholder-gray-400 focus:border-blue-500 focus:outline-none transition-all'
                />
              </div>
            </div>
          </div>

          {/* Note */}
          <div>
            <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1'>Notes (Optional)</label>
            <input
              type='text'
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder='e.g. Primary salary account, joint with spouse'
              className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3.5 py-2 text-xs text-gray-900 dark:text-white placeholder-gray-400 focus:border-blue-500 focus:outline-none transition-all'
            />
          </div>

          {/* Actions */}
          <div className='pt-3 flex items-center justify-end gap-2.5 border-t border-gray-100 dark:border-gray-800'>
            <button type='button' onClick={handleClose} className='rounded-xl px-4 py-2.5 text-xs font-semibold text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all'>
              Cancel
            </button>
            <button
              type='submit'
              disabled={loading}
              className='inline-flex items-center gap-1.5 rounded-xl bg-blue-600 text-white px-5 py-2.5 text-xs font-bold shadow-md shadow-blue-500/20 hover:bg-blue-500 disabled:opacity-50 transition-all'
            >
              {loading ? <><Loader2 className='h-3.5 w-3.5 animate-spin' /><span>Saving...</span></> : <><Plus className='h-3.5 w-3.5' /><span>Add Account</span></>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
