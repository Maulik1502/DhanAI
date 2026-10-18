'use client';

import { useState, useEffect } from 'react';
import { X, Plus, TrendingUp, Loader2, Calendar, Receipt, Landmark, Wallet } from 'lucide-react';

type AddIncomeModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
};

type BankAccount = {
  id: string;
  bankName: string;
  accountAlias: string;
  accountType: string;
  lastFourDigits?: string | null;
};

const INCOME_TYPES = [
  { value: 'SALARY', label: 'Salary (Employment)' },
  { value: 'FREELANCE', label: 'Freelance & Consulting' },
  { value: 'BUSINESS', label: 'Business Profits' },
  { value: 'RENTAL', label: 'Rental Income' },
  { value: 'CAPITAL_GAINS', label: 'Capital Gains' },
  { value: 'DIVIDEND', label: 'Dividends & Bond Interest' },
  { value: 'OTHER', label: 'Other Inflow' },
];

const FREQUENCIES = [
  { value: 'MONTHLY', label: 'Monthly' },
  { value: 'QUARTERLY', label: 'Quarterly' },
  { value: 'YEARLY', label: 'Yearly' },
  { value: 'ONE_TIME', label: 'One-time Bonus' },
];

const TDS_SECTIONS = [
  { value: '', label: 'Select Section (Optional)' },
  { value: '192', label: 'Sec 192 — Salary' },
  { value: '194A', label: 'Sec 194A — FD / Bank Interest' },
  { value: '194C', label: 'Sec 194C — Contractor Payments' },
  { value: '194I', label: 'Sec 194I — Rent' },
  { value: '194J', label: 'Sec 194J — Professional Fees' },
  { value: '194K', label: 'Sec 194K — Mutual Fund / Dividends' },
  { value: 'OTHER', label: 'Other Section' },
];

const CREDIT_DAYS = Array.from({ length: 31 }, (_, i) => i + 1);

export function AddIncomeModal({ isOpen, onClose, onSuccess }: AddIncomeModalProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState('SALARY');
  const [amount, setAmount] = useState('');
  const [frequency, setFrequency] = useState('MONTHLY');
  const [tdsDeducted, setTdsDeducted] = useState('');
  const [tdsSection, setTdsSection] = useState('');
  const [creditDay, setCreditDay] = useState('');
  const [creditMode, setCreditMode] = useState<'BANK' | 'CASH'>('BANK');
  const [bankAccountId, setBankAccountId] = useState('');
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Fetch bank accounts on open
  useEffect(() => {
    if (!isOpen) return;
    fetch('/api/bank-accounts')
      .then((r) => r.json())
      .then((d) => {
        const accs = d.data?.accounts || [];
        setBankAccounts(accs);
        if (accs.length > 0 && !bankAccountId) {
          setBankAccountId(accs[0].id);
        }
      })
      .catch(() => {});
  }, [isOpen]);

  if (!isOpen) return null;

  const numAmount = parseFloat(amount) || 0;
  const numTds = parseFloat(tdsDeducted) || 0;
  const netInHand = numAmount - numTds;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) { setError('Please enter an income source name.'); return; }
    if (isNaN(numAmount) || numAmount <= 0) { setError('Please enter a valid gross amount.'); return; }
    if (numTds < 0 || numTds > numAmount) { setError('TDS deducted cannot exceed the gross amount.'); return; }

    setLoading(true);
    try {
      const res = await fetch('/api/finances', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'income',
          name: name.trim(),
          type,
          amount: numAmount,
          frequency,
          tdsDeducted: numTds,
          tdsSection: tdsSection || undefined,
          creditDay: creditDay ? parseInt(creditDay) : undefined,
          creditMode,
          bankAccountId: creditMode === 'BANK' && bankAccountId ? bankAccountId : undefined,
          note: note.trim() || undefined,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to add income stream');
      }

      // Reset form
      setName(''); setAmount(''); setTdsDeducted(''); setTdsSection('');
      setCreditDay(''); setCreditMode('BANK'); setBankAccountId(''); setNote('');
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
      <div className='relative w-full max-w-lg bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 p-6 max-h-[92vh] overflow-y-auto'>
        {/* Header */}
        <div className='flex items-center justify-between pb-4 border-b border-gray-100 dark:border-gray-800'>
          <div className='flex items-center gap-2.5'>
            <div className='p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'>
              <TrendingUp className='h-5 w-5' />
            </div>
            <div>
              <h2 className='font-bold text-gray-900 dark:text-white text-lg tracking-tight'>Add Income Source</h2>
              <p className='text-xs text-gray-500 dark:text-gray-400'>Record gross amount, TDS cut & destination account</p>
            </div>
          </div>
          <button onClick={onClose} className='p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all'>
            <X className='h-5 w-5' />
          </button>
        </div>

        {error && (
          <div className='mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 text-xs font-medium'>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className='mt-4 space-y-4'>

          {/* Name */}
          <div>
            <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1'>
              Income Title / Employer Name <span className='text-rose-500'>*</span>
            </label>
            <input
              type='text'
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder='e.g., TechCorp Salary, HDFC FD Interest, Rent - Flat 202'
              className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:border-emerald-500 focus:bg-white focus:outline-none dark:focus:bg-gray-800 transition-all'
              required
            />
          </div>

          {/* Type + Frequency */}
          <div className='grid grid-cols-2 gap-3'>
            <div>
              <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1'>Income Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2.5 text-xs font-medium text-gray-900 dark:text-white focus:border-emerald-500 focus:outline-none transition-all'
              >
                {INCOME_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div>
              <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1'>Frequency</label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value)}
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2.5 text-xs font-medium text-gray-900 dark:text-white focus:border-emerald-500 focus:outline-none transition-all'
              >
                {FREQUENCIES.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
              </select>
            </div>
          </div>

          {/* Gross Amount */}
          <div>
            <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1'>
              Gross Amount (₹) <span className='text-rose-500'>*</span>
              <span className='text-gray-400 font-normal ml-1'>— full amount before TDS cut</span>
            </label>
            <div className='relative'>
              <span className='absolute left-3.5 top-2.5 font-bold text-gray-400 text-sm'>₹</span>
              <input
                type='number'
                step='any'
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder='125000'
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 pl-8 pr-3.5 py-2.5 text-sm font-mono font-bold text-gray-900 dark:text-white placeholder-gray-400 focus:border-emerald-500 focus:bg-white focus:outline-none dark:focus:bg-gray-800 transition-all'
                required
              />
            </div>
          </div>

          {/* TDS Section */}
          <div className='p-4 rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/60 dark:bg-amber-950/20 space-y-3'>
            <div className='flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300'>
              <Receipt className='h-3.5 w-3.5' />
              TDS Already Deducted at Source
            </div>

            <div className='grid grid-cols-2 gap-3'>
              <div>
                <label className='block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1'>
                  TDS Amount Cut (₹) <span className='text-gray-400 font-normal'>— enter 0 if none</span>
                </label>
                <div className='relative'>
                  <span className='absolute left-3 top-2 font-bold text-amber-500 text-sm'>₹</span>
                  <input
                    type='number'
                    step='any'
                    min='0'
                    value={tdsDeducted}
                    onChange={(e) => setTdsDeducted(e.target.value)}
                    placeholder='0'
                    className='w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 pl-7 pr-3 py-2 text-xs font-mono font-bold text-gray-900 dark:text-white focus:border-amber-400 focus:outline-none transition-all'
                  />
                </div>
              </div>

              <div>
                <label className='block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1'>
                  Tax Section <span className='text-gray-400 font-normal'>(Optional)</span>
                </label>
                <select
                  value={tdsSection}
                  onChange={(e) => setTdsSection(e.target.value)}
                  className='w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-2.5 py-2 text-[11px] font-bold text-gray-900 dark:text-white focus:border-amber-400 focus:outline-none transition-all'
                >
                  {TDS_SECTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </div>
            </div>

            {/* Net In-Hand Preview */}
            {numAmount > 0 && (
              <div className='flex items-center justify-between p-2.5 rounded-lg bg-white dark:bg-gray-800 border border-amber-200/60 dark:border-amber-900/40 text-xs font-mono'>
                <span className='text-gray-500'>Net credited:</span>
                <span className={`font-extrabold text-sm ${netInHand < 0 ? 'text-rose-600' : 'text-emerald-600 dark:text-emerald-400'}`}>
                  ₹{netInHand.toLocaleString('en-IN')}
                </span>
              </div>
            )}
          </div>

          {/* Credit Routing: Cash vs Bank Account */}
          <div className='p-4 rounded-xl border border-blue-200 dark:border-blue-900/50 bg-blue-50/50 dark:bg-blue-950/20 space-y-3'>
            <label className='block text-xs font-bold text-blue-900 dark:text-blue-200'>
              Credit Destination
            </label>
            <div className='grid grid-cols-2 gap-2'>
              <button
                type='button'
                onClick={() => setCreditMode('BANK')}
                className={`flex items-center justify-center gap-2 p-2.5 rounded-xl border text-xs font-bold transition-all ${
                  creditMode === 'BANK'
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-blue-300'
                }`}
              >
                <Landmark className='h-4 w-4' /> Bank Account
              </button>
              <button
                type='button'
                onClick={() => setCreditMode('CASH')}
                className={`flex items-center justify-center gap-2 p-2.5 rounded-xl border text-xs font-bold transition-all ${
                  creditMode === 'CASH'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-emerald-300'
                }`}
              >
                <Wallet className='h-4 w-4' /> Cash (Wallet)
              </button>
            </div>

            {/* If Bank Account selected */}
            {creditMode === 'BANK' && (
              <div>
                <label className='block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1'>
                  Select Bank Account
                </label>
                {bankAccounts.length === 0 ? (
                  <div className='text-[11px] text-gray-500 dark:text-gray-400 bg-white dark:bg-gray-800 p-2.5 rounded-lg border border-gray-200 dark:border-gray-700'>
                    No bank accounts linked yet. Add one from the Wealth / Bank Accounts page, or select Cash.
                  </div>
                ) : (
                  <select
                    value={bankAccountId}
                    onChange={(e) => setBankAccountId(e.target.value)}
                    className='w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-xs font-semibold text-gray-900 dark:text-white focus:border-blue-500 focus:outline-none transition-all'
                  >
                    {bankAccounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.accountAlias} ({acc.bankName} - {acc.accountType}) {acc.lastFourDigits ? `••${acc.lastFourDigits}` : ''}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}
          </div>

          {/* Credit Date */}
          <div>
            <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1 flex items-center gap-1.5'>
              <Calendar className='h-3.5 w-3.5 text-blue-500' />
              Credit Date (Day of Month) <span className='text-gray-400 font-normal'>— e.g. 8 for salary credited on 8th</span>
            </label>
            <select
              value={creditDay}
              onChange={(e) => setCreditDay(e.target.value)}
              className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2.5 text-xs font-medium text-gray-900 dark:text-white focus:border-blue-500 focus:outline-none transition-all'
            >
              <option value=''>Select day (optional)</option>
              {CREDIT_DAYS.map((d) => (
                <option key={d} value={d}>
                  {d}{d === 1 ? 'st' : d === 2 ? 'nd' : d === 3 ? 'rd' : 'th'} of every month
                </option>
              ))}
            </select>
          </div>

          {/* Note */}
          <div>
            <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1'>Notes (Optional)</label>
            <input
              type='text'
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder='e.g., HDFC savings credited, Form 16 available'
              className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3.5 py-2 text-xs text-gray-900 dark:text-white placeholder-gray-400 focus:border-emerald-500 focus:outline-none transition-all'
            />
          </div>

          {/* Actions */}
          <div className='pt-3 flex items-center justify-end gap-2.5 border-t border-gray-100 dark:border-gray-800'>
            <button
              type='button'
              onClick={onClose}
              className='rounded-xl px-4 py-2.5 text-xs font-semibold text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all'
            >
              Cancel
            </button>
            <button
              type='submit'
              disabled={loading}
              className='inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 text-white px-5 py-2.5 text-xs font-bold shadow-md shadow-emerald-500/20 hover:bg-emerald-500 disabled:opacity-50 transition-all'
            >
              {loading ? (
                <><Loader2 className='h-3.5 w-3.5 animate-spin' /><span>Saving...</span></>
              ) : (
                <><Plus className='h-3.5 w-3.5' /><span>Save Income</span></>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
