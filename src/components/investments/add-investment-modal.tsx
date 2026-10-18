'use client';

import { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Loader2,
  TrendingUp,
  Landmark,
  ShieldCheck,
  Coins,
  Sparkles,
  PieChart,
  Calendar,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  Target,
} from 'lucide-react';
import { formatINR } from '@/lib/calculators';

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newInv: any) => void;
  goals?: Array<{ id: string; name: string; emoji: string }>;
  prefill?: {
    type?: string;
    name?: string;
    amount?: number;
    currentValue?: number;
    schemeCode?: string;
    symbol?: string;
  } | null;
};

const ASSET_TYPES = [
  { value: 'MUTUAL_FUND', label: 'Mutual Fund', icon: TrendingUp },
  { value: 'STOCK', label: 'Direct Stock', icon: PieChart },
  { value: 'FD', label: 'Fixed Deposit (FD)', icon: Landmark },
  { value: 'PPF', label: 'PPF / EPF', icon: ShieldCheck },
  { value: 'SGB', label: 'Gold / SGB', icon: Coins },
  { value: 'NPS', label: 'NPS (Retirement)', icon: Layers },
  { value: 'ELSS', label: 'ELSS (Tax Saver)', icon: Sparkles },
  { value: 'BOND', label: 'Bonds / G-Sec', icon: Landmark },
  { value: 'RD', label: 'Recurring Deposit', icon: Landmark },
  { value: 'OTHER', label: 'Other Asset', icon: Layers },
];

const PRESETS: Record<string, string[]> = {
  MUTUAL_FUND: [
    'Parag Parikh Flexi Cap Fund Direct-Growth',
    'UTI Nifty 50 Index Fund Direct-Growth',
    'HDFC Mid-Cap Opportunities Fund Direct',
    'Tata Arbitrage Fund Direct-Growth',
    'Mirae Asset Large Cap Fund Direct',
  ],
  STOCK: [
    'Reliance Industries Ltd',
    'HDFC Bank Ltd',
    'Tata Consultancy Services',
    'Infosys Ltd',
    'ICICI Bank Ltd',
  ],
  FD: [
    'IDFC FIRST Bank FD (7.5% p.a.)',
    'HDFC Bank Multi-Currency FD (7.1% p.a.)',
    'Kotak Mahindra Bank FD (7.2% p.a.)',
    'SBI Multi Option Deposit (6.8% p.a.)',
  ],
  PPF: ['Public Provident Fund (PPF @ 7.1% Tax Free)', 'Voluntary Provident Fund (VPF @ 8.25%)'],
  SGB: ['RBI Sovereign Gold Bond 2.5% p.a.', 'Nippon India Gold ETF (Direct)'],
  NPS: ['NPS Tier 1 - Corporate Debt & Equity (Scheme E & C)'],
  ELSS: ['Mirae Asset ELSS Tax Saver Direct', 'Quant ELSS Tax Saver Direct'],
};

export function AddInvestmentModal({ isOpen, onClose, onSuccess, goals = [], prefill }: Props) {
  const [type, setType] = useState<string>('MUTUAL_FUND');
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [currentValue, setCurrentValue] = useState('');
  const [units, setUnits] = useState('');
  const [buyPrice, setBuyPrice] = useState('');
  const [symbol, setSymbol] = useState('');
  const [schemeCode, setSchemeCode] = useState('');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [maturityDate, setMaturityDate] = useState('');
  const [goalId, setGoalId] = useState('');
  const [isCorpus, setIsCorpus] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Systematic SIP State
  const [isSIP, setIsSIP] = useState(false);
  const [sipAmount, setSipAmount] = useState('');
  const [sipDay, setSipDay] = useState('5');
  const [bankAccountId, setBankAccountId] = useState('');
  const [bankAccounts, setBankAccounts] = useState<Array<{ id: string; bankName: string; accountAlias: string; balance: number }>>([]);

  // Fetch bank accounts for SIP linking
  useEffect(() => {
    if (isOpen) {
      fetch('/api/bank-accounts')
        .then((r) => r.json())
        .then((d) => {
          if (d.data?.accounts && Array.isArray(d.data.accounts)) {
            setBankAccounts(d.data.accounts);
            if (d.data.accounts.length > 0 && !bankAccountId) {
              setBankAccountId(d.data.accounts[0].id);
            }
          }
        })
        .catch(() => {});
    }
  }, [isOpen]);

  // Apply prefill when opened
  useEffect(() => {
    if (prefill) {
      if (prefill.type) setType(prefill.type);
      if (prefill.name) setName(prefill.name);
      if (prefill.amount) setAmount(String(prefill.amount));
      if (prefill.currentValue) setCurrentValue(String(prefill.currentValue));
      if (prefill.symbol) setSymbol(prefill.symbol);
      if (prefill.schemeCode) setSchemeCode(prefill.schemeCode);
    }
  }, [prefill]);

  if (!isOpen) return null;

  const numInvested = parseFloat(amount) || 0;
  const numCurrent = parseFloat(currentValue) || 0;
  const pnl = numCurrent - numInvested;
  const pnlPercent = numInvested > 0 ? ((pnl / numInvested) * 100).toFixed(1) : '0';

  const reset = () => {
    setName('');
    setAmount('');
    setCurrentValue('');
    setUnits('');
    setBuyPrice('');
    setSymbol('');
    setSchemeCode('');
    setMaturityDate('');
    setGoalId('');
    setIsCorpus(false);
    setIsSIP(false);
    setSipAmount('');
    setSipDay('5');
    setError('');
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleMatchCurrentValue = () => {
    if (amount) setCurrentValue(amount);
  };

  const handleUnitsChange = (val: string) => {
    setUnits(val);
    const u = parseFloat(val);
    const p = parseFloat(buyPrice);
    if (!isNaN(u) && !isNaN(p) && u > 0 && p > 0) {
      setAmount(String(Math.round(u * p)));
    }
  };

  const handlePriceChange = (val: string) => {
    setBuyPrice(val);
    const p = parseFloat(val);
    const u = parseFloat(units);
    if (!isNaN(u) && !isNaN(p) && u > 0 && p > 0) {
      setAmount(String(Math.round(u * p)));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Please enter an investment name or scheme title.');
      return;
    }
    if (numInvested <= 0) {
      setError('Please enter a valid invested amount greater than 0.');
      return;
    }

    setLoading(true);
    try {
      let notePayload = '';
      if (isSIP) {
        const sAmount = parseFloat(sipAmount) || numInvested;
        const sDay = parseInt(sipDay, 10) || 5;
        notePayload = `isSIP:true sipAmount:${sAmount} sipDay:${sDay}${bankAccountId ? ` bankAccountId:${bankAccountId}` : ''}`;
      }

      const res = await fetch('/api/investments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          name: name.trim(),
          amount: numInvested,
          currentValue: numCurrent > 0 ? numCurrent : numInvested,
          units: parseFloat(units) || undefined,
          buyPrice: parseFloat(buyPrice) || undefined,
          symbol: symbol.trim() || undefined,
          schemeCode: schemeCode.trim() || undefined,
          startDate: startDate ? new Date(startDate).toISOString() : undefined,
          maturityDate: maturityDate ? new Date(maturityDate).toISOString() : undefined,
          goalId: goalId || undefined,
          isCorpus,
          note: notePayload || undefined,
        }),
      });

      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Failed to add investment');
      }

      const json = await res.json();
      reset();
      onSuccess(json.data);
      onClose();
    } catch (err: any) {
      setError(err.message || 'An error occurred while adding investment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/60 backdrop-blur-sm animate-in fade-in duration-200'>
      <div className='relative w-full max-w-xl bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 p-6 max-h-[92vh] overflow-y-auto'>
        {/* Header */}
        <div className='flex items-center justify-between pb-4 border-b border-gray-100 dark:border-gray-800'>
          <div className='flex items-center gap-2.5'>
            <div className='p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'>
              <TrendingUp className='h-5 w-5' />
            </div>
            <div>
              <h2 className='font-bold text-gray-900 dark:text-white text-lg tracking-tight'>
                Add Portfolio Investment
              </h2>
              <p className='text-xs text-gray-500 dark:text-gray-400'>
                Track current holdings, new SIPs, fixed deposits, and govt schemes
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className='p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all'
          >
            <X className='h-5 w-5' />
          </button>
        </div>

        {error && (
          <div className='mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 text-xs font-medium'>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className='mt-4 space-y-4'>
          {/* Asset Category Selector */}
          <div>
            <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5'>
              Asset Class / Instrument Type
            </label>
            <div className='grid grid-cols-2 sm:grid-cols-4 gap-2'>
              {ASSET_TYPES.slice(0, 8).map((t) => {
                const Icon = t.icon;
                const isSelected = type === t.value;
                return (
                  <button
                    key={t.value}
                    type='button'
                    onClick={() => {
                      setType(t.value);
                      setError('');
                    }}
                    className={`p-2 rounded-xl border text-left transition-all flex items-center gap-2 ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-bold shadow-xs'
                        : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:border-gray-300'
                    }`}
                  >
                    <Icon className={`h-3.5 w-3.5 shrink-0 ${isSelected ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-400'}`} />
                    <span className='text-xs truncate'>{t.label.split(' ')[0]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Presets for Selected Type */}
          {PRESETS[type] && (
            <div>
              <label className='block text-[11px] font-semibold text-gray-500 mb-1.5'>
                Popular Indian Presets
              </label>
              <div className='flex flex-wrap gap-1.5'>
                {PRESETS[type].map((preset) => (
                  <button
                    key={preset}
                    type='button'
                    onClick={() => setName(preset)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] border transition-all truncate max-w-full ${
                      name === preset
                        ? 'bg-emerald-600 text-white border-emerald-600 font-semibold shadow-xs'
                        : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-emerald-400'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Holding Name */}
          <div>
            <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1'>
              Scheme / Asset Name <span className='text-rose-500'>*</span>
            </label>
            <input
              type='text'
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder='e.g. Parag Parikh Flexi Cap, HDFC Bank FD, SGB 2024'
              className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3.5 py-2.5 text-sm font-semibold text-gray-900 dark:text-white placeholder-gray-400 focus:border-emerald-500 focus:outline-none transition-all'
            />
          </div>

          {/* Amount Invested & Current Value */}
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
            <div>
              <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1'>
                Invested Amount (₹) <span className='text-rose-500'>*</span>
              </label>
              <div className='relative'>
                <span className='absolute left-3.5 top-2.5 font-bold text-gray-400 text-sm'>₹</span>
                <input
                  type='number'
                  step='any'
                  min='1'
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder='e.g. 100000'
                  className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 pl-8 pr-3.5 py-2.5 text-sm font-mono font-bold text-gray-900 dark:text-white focus:border-emerald-500 focus:outline-none'
                />
              </div>
            </div>

            <div>
              <div className='flex items-center justify-between mb-1'>
                <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300'>
                  Current Market Value (₹)
                </label>
                {amount && (
                  <button
                    type='button'
                    onClick={handleMatchCurrentValue}
                    className='text-[10px] text-emerald-600 hover:underline font-bold'
                  >
                    Same as Invested
                  </button>
                )}
              </div>
              <div className='relative'>
                <span className='absolute left-3.5 top-2.5 font-bold text-gray-400 text-sm'>₹</span>
                <input
                  type='number'
                  step='any'
                  min='0'
                  value={currentValue}
                  onChange={(e) => setCurrentValue(e.target.value)}
                  placeholder={amount || 'Current valuation'}
                  className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 pl-8 pr-3.5 py-2.5 text-sm font-mono font-bold text-gray-900 dark:text-white focus:border-emerald-500 focus:outline-none'
                />
              </div>
            </div>
          </div>

          {/* Optional: Units & Buy Price (Stocks & Mutual Funds) */}
          {(type === 'MUTUAL_FUND' || type === 'STOCK' || type === 'SGB') && (
            <div className='grid grid-cols-2 gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800'>
              <div>
                <label className='block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1'>
                  Quantity / Units
                </label>
                <input
                  type='number'
                  step='any'
                  value={units}
                  onChange={(e) => handleUnitsChange(e.target.value)}
                  placeholder='e.g. 245.5'
                  className='w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-1.5 text-xs font-mono text-gray-900 dark:text-white focus:outline-none'
                />
              </div>
              <div>
                <label className='block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1'>
                  Avg Buy Price / NAV (₹)
                </label>
                <input
                  type='number'
                  step='any'
                  value={buyPrice}
                  onChange={(e) => handlePriceChange(e.target.value)}
                  placeholder='e.g. 61.2'
                  className='w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-1.5 text-xs font-mono text-gray-900 dark:text-white focus:outline-none'
                />
              </div>
            </div>
          )}

          {/* Live P&L Gain Preview */}
          {numInvested > 0 && numCurrent > 0 && (
            <div className={`p-3 rounded-xl border flex items-center justify-between text-xs font-bold ${
              pnl >= 0
                ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800 dark:bg-emerald-950/30 dark:border-emerald-900/40 dark:text-emerald-300'
                : 'bg-rose-50/70 border-rose-200 text-rose-800 dark:bg-rose-950/30 dark:border-rose-900/40 dark:text-rose-300'
            }`}>
              <span className='flex items-center gap-1.5'>
                {pnl >= 0 ? <ArrowUpRight className='h-4 w-4 text-emerald-600' /> : <ArrowDownRight className='h-4 w-4 text-rose-600' />}
                <span>Unrealized Gain / Loss:</span>
              </span>
              <span className='font-mono text-sm font-extrabold'>
                {pnl >= 0 ? '+' : ''}{formatINR(pnl)} ({pnlPercent}%)
              </span>
            </div>
          )}

          {/* Dates & Goals */}
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
            <div>
              <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1'>
                Investment Start Date
              </label>
              <input
                type='date'
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-xs font-semibold text-gray-900 dark:text-white focus:outline-none'
              />
            </div>

            <div>
              <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1'>
                Maturity Date <span className='text-gray-400 font-normal'>(For FD/Bonds/SGB)</span>
              </label>
              <input
                type='date'
                value={maturityDate}
                onChange={(e) => setMaturityDate(e.target.value)}
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-xs font-semibold text-gray-900 dark:text-white focus:outline-none'
              />
            </div>
          </div>

          {/* Goal Linkage & Corpus Switch */}
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1'>
            {goals.length > 0 && (
              <div>
                <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1 flex items-center gap-1'>
                  <Target className='h-3 w-3 text-blue-500' /> Link to Financial Goal
                </label>
                <select
                  value={goalId}
                  onChange={(e) => setGoalId(e.target.value)}
                  className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-xs font-semibold text-gray-900 dark:text-white focus:outline-none'
                >
                  <option value=''>None (General Portfolio)</option>
                  {goals.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.emoji} {g.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className='flex items-center gap-2 self-end pb-2'>
              <label className='flex items-center gap-2 cursor-pointer'>
                <input
                  type='checkbox'
                  checked={isCorpus}
                  onChange={(e) => setIsCorpus(e.target.checked)}
                  className='rounded text-emerald-600 h-4 w-4'
                />
                <span className='text-xs font-semibold text-gray-700 dark:text-gray-300'>
                  Tag as Core Retirement Corpus
                </span>
              </label>
            </div>
          </div>

          {/* Systematic SIP Standing Instruction Option */}
          <div className='p-3.5 rounded-xl border border-violet-200/80 dark:border-violet-900/60 bg-violet-50/40 dark:bg-violet-950/20 space-y-3'>
            <div className='flex items-center justify-between'>
              <div className='flex items-center gap-2'>
                <div className='p-1.5 rounded-lg bg-violet-500/10 text-violet-600 dark:text-violet-400'>
                  <Sparkles className='h-4 w-4' />
                </div>
                <div>
                  <h4 className='text-xs font-bold text-gray-900 dark:text-white'>
                    Systematic Investment Plan (Monthly SIP)
                  </h4>
                  <p className='text-[11px] text-gray-500 dark:text-gray-400'>
                    Enable monthly standing instruction with debit verification & bank balance deduction
                  </p>
                </div>
              </div>
              <label className='relative inline-flex items-center cursor-pointer'>
                <input
                  type='checkbox'
                  checked={isSIP}
                  onChange={(e) => {
                    setIsSIP(e.target.checked);
                    if (e.target.checked && !sipAmount && amount) {
                      setSipAmount(amount);
                    }
                  }}
                  className='sr-only peer'
                />
                <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-violet-600"></div>
              </label>
            </div>

            {isSIP && (
              <div className='pt-2 border-t border-violet-100 dark:border-violet-900/40 space-y-3 animate-in fade-in'>
                <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
                  <div>
                    <label className='block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1'>
                      Monthly SIP Amount (₹) <span className='text-rose-500'>*</span>
                    </label>
                    <div className='relative'>
                      <span className='absolute left-3 top-2 text-gray-400 text-xs font-bold'>₹</span>
                      <input
                        type='number'
                        step='any'
                        min='1'
                        value={sipAmount || amount}
                        onChange={(e) => setSipAmount(e.target.value)}
                        placeholder='e.g. 5000'
                        className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 pl-7 pr-3 py-1.5 text-xs font-bold font-mono text-gray-900 dark:text-white focus:outline-none focus:border-violet-500'
                      />
                    </div>
                  </div>

                  <div>
                    <label className='block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1'>
                      Monthly Debit Day (1–31)
                    </label>
                    <div className='relative'>
                      <Calendar className='absolute left-3 top-2 h-3.5 w-3.5 text-gray-400' />
                      <input
                        type='number'
                        min='1'
                        max='31'
                        value={sipDay}
                        onChange={(e) => setSipDay(e.target.value)}
                        placeholder='5'
                        className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 pl-8 pr-3 py-1.5 text-xs font-bold text-gray-900 dark:text-white focus:outline-none focus:border-violet-500'
                      />
                    </div>
                  </div>
                </div>

                {bankAccounts.length > 0 && (
                  <div>
                    <div className='flex items-center justify-between mb-1'>
                      <label className='block text-[11px] font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1'>
                        <Landmark className='h-3 w-3 text-blue-500' /> Auto-Debit Bank Account
                      </label>
                      {bankAccounts.find((b) => b.id === bankAccountId) && (
                        <span className='text-[10px] text-emerald-600 dark:text-emerald-400 font-bold'>
                          Live Balance: {formatINR(bankAccounts.find((b) => b.id === bankAccountId)?.balance || 0)}
                        </span>
                      )}
                    </div>
                    <select
                      value={bankAccountId}
                      onChange={(e) => setBankAccountId(e.target.value)}
                      className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-xs font-semibold text-gray-900 dark:text-white focus:outline-none focus:border-violet-500'
                    >
                      <option value=''>Select Bank Account...</option>
                      {bankAccounts.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.bankName} ({b.accountAlias}) • Balance: {formatINR(b.balance)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className='pt-3 flex items-center justify-end gap-2.5 border-t border-gray-100 dark:border-gray-800'>
            <button
              type='button'
              onClick={handleClose}
              className='rounded-xl px-4 py-2 text-xs font-semibold text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all'
            >
              Cancel
            </button>
            <button
              type='submit'
              disabled={loading}
              className='inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 text-white px-5 py-2 text-xs font-bold shadow-md shadow-emerald-500/20 hover:bg-emerald-500 disabled:opacity-50 transition-all'
            >
              {loading ? (
                <>
                  <Loader2 className='h-3.5 w-3.5 animate-spin' />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Plus className='h-3.5 w-3.5' />
                  <span>Add to Portfolio</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
