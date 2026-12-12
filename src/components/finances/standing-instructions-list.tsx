'use client';

import { useState } from 'react';
import {
  Clock,
  Landmark,
  Power,
  Edit2,
  Trash2,
  Calendar,
  AlertCircle,
  Check,
  X,
  Loader2,
  TrendingUp,
  TrendingDown,
  PauseCircle,
  PlayCircle,
} from 'lucide-react';
import { formatINR } from '@/lib/calculators';
import type { StandingInstruction } from '@/lib/finances/si-engine';

type Props = {
  instructions: StandingInstruction[];
  type: 'INCOME' | 'EXPENSE';
  onUpdated?: () => void;
  bankAccounts?: Array<{ id: string; bankName: string; accountAlias: string; balance?: number }>;
};

export function StandingInstructionsList({
  instructions,
  type,
  onUpdated,
  bankAccounts = [],
}: Props) {
  const filtered = instructions.filter((i) => i.type === type);

  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [editingSi, setEditingSi] = useState<StandingInstruction | null>(null);
  const [editName, setEditName] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editDueDay, setEditDueDay] = useState('1');
  const [editBankId, setEditBankId] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [modalError, setModalError] = useState('');

  const handleToggle = async (si: StandingInstruction) => {
    setLoadingId(si.id);
    try {
      const res = await fetch('/api/finances/standing-instructions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'TOGGLE_STATUS',
          id: si.id,
          type: si.type,
          isActive: !si.isActive,
        }),
      });
      if (res.ok && onUpdated) onUpdated();
    } catch {}
    setLoadingId(null);
  };

  const handleDelete = async (si: StandingInstruction) => {
    setLoadingId(si.id);
    try {
      const res = await fetch(`/api/finances/standing-instructions?id=${si.id}&type=${si.type}`, {
        method: 'DELETE',
      });
      if (res.ok && onUpdated) onUpdated();
    } catch {}
    setLoadingId(null);
    setConfirmDeleteId(null);
  };

  const handleSaveRule = async () => {
    if (!editingSi) return;
    setModalError('');
    const num = parseFloat(editAmount);
    if (isNaN(num) || num <= 0) {
      setModalError('Please enter a valid amount');
      return;
    }
    const day = parseInt(editDueDay, 10);
    if (isNaN(day) || day < 1 || day > 31) {
      setModalError('Please enter a valid day between 1 and 31');
      return;
    }

    setLoadingId(editingSi.id);
    try {
      const res = await fetch('/api/finances/standing-instructions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'UPDATE_RULE',
          id: editingSi.id,
          type: editingSi.type,
          name: editName.trim() || undefined,
          amount: num,
          dueDay: day,
          bankAccountId: editBankId || null,
        }),
      });
      if (res.ok) {
        setEditingSi(null);
        if (onUpdated) onUpdated();
      }
    } catch {}
    setLoadingId(null);
  };

  if (filtered.length === 0) {
    return (
      <div className='p-8 text-center border border-dashed border-gray-200 dark:border-gray-800 rounded-2xl text-gray-400 text-xs space-y-1.5'>
        <Clock className='h-8 w-8 mx-auto text-gray-300 dark:text-gray-700' />
        <p className='font-bold text-gray-700 dark:text-gray-300'>
          No {type === 'INCOME' ? 'Income' : 'Expense'} Standing Instructions configured.
        </p>
        <p className='text-[11px] text-gray-400 max-w-sm mx-auto'>
          Recurring entries (Monthly/Quarterly/Yearly) will appear here as Standing Instructions and will ask for your confirmation on each scheduled cycle.
        </p>
      </div>
    );
  }

  return (
    <div className='space-y-3'>
      {filtered.map((si) => {
        const isBusy = loadingId === si.id;

        return (
          <div
            key={si.id}
            className={`p-4 rounded-2xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
              si.isActive
                ? 'border-gray-200/80 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-xs'
                : 'border-dashed border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-900/30 opacity-70'
            }`}
          >
            <div className='flex items-start gap-3.5'>
              <div
                className={`p-2.5 rounded-xl shrink-0 mt-0.5 ${
                  si.type === 'INCOME'
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                }`}
              >
                {si.type === 'INCOME' ? <TrendingUp className='h-4 w-4' /> : <TrendingDown className='h-4 w-4' />}
              </div>

              <div>
                <div className='flex items-center gap-2 flex-wrap'>
                  <h4 className='font-bold text-gray-900 dark:text-white text-sm'>
                    {si.name}
                  </h4>
                  <span className='px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'>
                    {si.category.replaceAll('_', ' ')}
                  </span>
                  <span className='rounded-full bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-[10px] font-bold px-2 py-0.5'>
                    {si.frequency}
                  </span>
                  {!si.isActive && (
                    <span className='rounded-full bg-gray-200 dark:bg-gray-800 text-gray-600 dark:text-gray-400 text-[10px] font-bold px-2 py-0.5'>
                      PAUSED
                    </span>
                  )}
                </div>

                <div className='mt-1.5 flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400 flex-wrap'>
                  <span className='font-extrabold text-gray-900 dark:text-white text-sm'>
                    {formatINR(si.amount)}
                  </span>
                  <span>•</span>
                  <span className='flex items-center gap-1 font-medium'>
                    <Calendar className='h-3 w-3 text-blue-500' />
                    {si.type === 'INCOME' ? 'Credits on' : 'Debits on'} {si.dueDay}th of month
                  </span>
                  {si.bankAccount && (
                    <>
                      <span>•</span>
                      <span className='flex items-center gap-1 text-[11px] text-gray-600 dark:text-gray-300 font-medium'>
                        <Landmark className='h-3 w-3 text-gray-400' />
                        {si.bankAccount.bankName} ({si.bankAccount.accountAlias}) • Bal: {formatINR(si.bankAccount.balance)}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className='flex items-center gap-2 self-start md:self-center shrink-0'>
              <button
                onClick={() => handleToggle(si)}
                disabled={isBusy}
                className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold border transition-all ${
                  si.isActive
                    ? 'border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 hover:bg-amber-100'
                    : 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100'
                }`}
                title={si.isActive ? 'Pause standing instruction' : 'Resume standing instruction'}
              >
                {si.isActive ? <PauseCircle className='h-3.5 w-3.5' /> : <PlayCircle className='h-3.5 w-3.5' />}
                <span>{si.isActive ? 'Pause' : 'Resume'}</span>
              </button>

              <button
                onClick={() => {
                  setEditingSi(si);
                  setEditName(si.name);
                  setEditAmount(String(si.amount));
                  setEditDueDay(String(si.dueDay));
                  setEditBankId(si.bankAccountId || '');
                }}
                disabled={isBusy}
                className='p-2 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                title='Edit SI Rule'
              >
                <Edit2 className='h-3.5 w-3.5' />
              </button>

              {confirmDeleteId === si.id ? (
                <div className='flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/80 p-1 rounded-lg border border-rose-200 dark:border-rose-900 animate-in fade-in duration-150'>
                  <span className='text-[10px] font-bold text-rose-700 dark:text-rose-300 px-1'>Delete?</span>
                  <button
                    onClick={() => handleDelete(si)}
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
                  onClick={() => setConfirmDeleteId(si.id)}
                  disabled={isBusy}
                  className='p-2 rounded-xl text-gray-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-all'
                  title='Delete / Stop SI'
                >
                  <Trash2 className='h-3.5 w-3.5' />
                </button>
              )}
            </div>
          </div>
        );
      })}

      {/* Edit SI Rule Modal */}
      {editingSi && (
        <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/60 backdrop-blur-sm animate-in fade-in duration-150'>
          <div className='relative w-full max-w-md bg-white dark:bg-gray-900 rounded-3xl shadow-2xl border border-gray-100 dark:border-gray-800 p-6 space-y-4'>
            <div className='flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800'>
              <div className='flex items-center gap-2'>
                <Edit2 className='h-4 w-4 text-blue-500' />
                <h4 className='font-bold text-gray-900 dark:text-white text-base'>
                  Edit Standing Instruction Rule
                </h4>
              </div>
              <button
                onClick={() => setEditingSi(null)}
                className='p-1 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
              >
                <X className='h-4 w-4' />
              </button>
            </div>

            <div className='space-y-3'>
              <div>
                <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1'>
                  Name / Description
                </label>
                <input
                  type='text'
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-white focus:outline-none focus:border-blue-500'
                />
              </div>

              <div className='grid grid-cols-2 gap-3'>
                <div>
                  <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1'>
                    Scheduled Amount (₹)
                  </label>
                  <input
                    type='number'
                    value={editAmount}
                    onChange={(e) => setEditAmount(e.target.value)}
                    className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-sm font-bold font-mono text-gray-900 dark:text-white focus:outline-none focus:border-blue-500'
                  />
                </div>
                <div>
                  <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1'>
                    {editingSi.type === 'INCOME' ? 'Credit Day (1-31)' : 'Debit Day (1-31)'}
                  </label>
                  <input
                    type='number'
                    min='1'
                    max='31'
                    value={editDueDay}
                    onChange={(e) => setEditDueDay(e.target.value)}
                    className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-sm font-mono text-gray-900 dark:text-white focus:outline-none focus:border-blue-500'
                  />
                </div>
              </div>

              <div>
                <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1'>
                  Linked Bank Account
                </label>
                <select
                  value={editBankId}
                  onChange={(e) => setEditBankId(e.target.value)}
                  className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-xs text-gray-900 dark:text-white focus:outline-none focus:border-blue-500'
                >
                  <option value=''>No Bank Linked</option>
                  {bankAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.bankName} - {acc.accountAlias} {typeof acc.balance === 'number' ? `(₹${acc.balance.toLocaleString('en-IN')})` : ''}
                    </option>
                  ))}
                </select>
              </div>
              {modalError && (
                <div className='p-2 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-xs text-rose-600 dark:text-rose-400 font-medium'>
                  {modalError}
                </div>
              )}
            </div>

            <div className='pt-2 flex items-center justify-end gap-2 border-t border-gray-100 dark:border-gray-800'>
              <button
                type='button'
                onClick={() => setEditingSi(null)}
                className='rounded-xl px-4 py-2 text-xs font-semibold text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
              >
                Cancel
              </button>
              <button
                type='button'
                onClick={handleSaveRule}
                disabled={loadingId === editingSi.id}
                className='rounded-xl bg-blue-600 text-white px-4 py-2 text-xs font-bold shadow-md shadow-blue-500/20 hover:bg-blue-500 disabled:opacity-50'
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
