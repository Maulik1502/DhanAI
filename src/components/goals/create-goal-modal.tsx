'use client';

import { useState, useMemo } from 'react';
import {
  X,
  Target,
  Sparkles,
  Calendar,
  TrendingUp,
  Loader2,
  Check,
  AlertCircle,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { formatINR, getGoalInstrument, sipRequired } from '@/lib/calculators';
import type { RiskLevel } from '@/types';

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newGoal: any) => void;
  userRiskLevel?: RiskLevel;
};

const PRESET_GOALS = [
  { emoji: '🏠', name: 'Dream Home Down Payment', target: 2500000, years: 5 },
  { emoji: '🚗', name: 'New Car / Vehicle', target: 800000, years: 2 },
  { emoji: '🎓', name: 'Higher Education', target: 1500000, years: 4 },
  { emoji: '✈️', name: 'Family Vacation Tour', target: 350000, years: 1 },
  { emoji: '💍', name: 'Wedding & Ceremony', target: 1000000, years: 3 },
  { emoji: '💰', name: 'Retirement Corpus', target: 10000000, years: 10 },
];

const HORIZON_PILLS = [
  { label: '6 Mos', months: 6 },
  { label: '1 Year', months: 12 },
  { label: '2 Years', months: 24 },
  { label: '3 Years', months: 36 },
  { label: '5 Years', months: 60 },
  { label: '10 Years', months: 120 },
];

export function CreateGoalModal({ isOpen, onClose, onSuccess, userRiskLevel = 'MODERATE' }: Props) {
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('🎯');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('0');
  const [deadline, setDeadline] = useState(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 3);
    return d.toISOString().split('T')[0];
  });
  const [priority, setPriority] = useState<number>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Calculate Reverse SIP in real-time
  const { months, instrument, expectedReturn, monthlySIP, remaining } = useMemo(() => {
    const target = parseFloat(targetAmount) || 0;
    const current = parseFloat(currentAmount) || 0;
    const deadlineDate = new Date(deadline);
    const m = Math.max(1, Math.ceil((deadlineDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24 * 30)));
    const inst = getGoalInstrument(m, userRiskLevel);
    const rem = Math.max(0, target - current);
    const sip = Math.ceil(sipRequired(rem, inst.expectedReturn, m));

    return {
      months: m,
      instrument: inst.instrument,
      expectedReturn: inst.expectedReturn,
      monthlySIP: sip,
      remaining: rem,
    };
  }, [targetAmount, currentAmount, deadline, userRiskLevel]);

  if (!isOpen) return null;

  const handleSelectPreset = (preset: typeof PRESET_GOALS[number]) => {
    setName(preset.name);
    setEmoji(preset.emoji);
    setTargetAmount(String(preset.target));
    const d = new Date();
    d.setFullYear(d.getFullYear() + preset.years);
    setDeadline(d.toISOString().split('T')[0]);
    setError('');
  };

  const handleSelectHorizonMonths = (m: number) => {
    const d = new Date();
    d.setMonth(d.getMonth() + m);
    setDeadline(d.toISOString().split('T')[0]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const targetNum = parseFloat(targetAmount);
    const currentNum = parseFloat(currentAmount) || 0;

    if (!name.trim()) {
      setError('Please enter a goal name.');
      return;
    }
    if (isNaN(targetNum) || targetNum <= 0) {
      setError('Please enter a valid target amount greater than 0.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/goals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          emoji: emoji || '🎯',
          targetAmount: targetNum,
          currentAmount: currentNum,
          deadline: new Date(deadline).toISOString(),
          priority,
        }),
      });

      const json = await res.json();

      if (!res.ok) {
        if (json.data && json.data.affordable === false) {
          setError(
            `Goal requires ${formatINR(json.data.monthlySIP)}/month SIP which exceeds your estimated monthly surplus of ${formatINR(json.data.surplus)}. Consider extending the timeline.`
          );
        } else {
          setError(json.error || 'Failed to create goal');
        }
        return;
      }

      onSuccess(json.data);
      onClose();
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred');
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
            <div className='p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400'>
              <Target className='h-5 w-5' />
            </div>
            <div>
              <h2 className='font-bold text-gray-900 dark:text-white text-lg tracking-tight'>
                Create Financial Goal
              </h2>
              <p className='text-xs text-gray-500 dark:text-gray-400'>
                Auto-calculated reverse SIP with optimal asset selection
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className='p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all'
          >
            <X className='h-5 w-5' />
          </button>
        </div>

        {error && (
          <div className='mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 text-xs font-medium flex items-start gap-2'>
            <AlertCircle className='h-4 w-4 shrink-0 mt-0.5' />
            <span>{error}</span>
          </div>
        )}

        {/* Quick Goal Presets */}
        <div className='mt-4'>
          <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2'>
            Quick Presets
          </label>
          <div className='flex flex-wrap gap-2'>
            {PRESET_GOALS.map((p) => (
              <button
                key={p.name}
                type='button'
                onClick={() => handleSelectPreset(p)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-all flex items-center gap-1.5 ${
                  name === p.name
                    ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                    : 'bg-gray-50 dark:bg-gray-800/80 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-blue-400'
                }`}
              >
                <span>{p.emoji}</span>
                <span>{p.name.split(' ')[0]}</span>
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className='mt-4 space-y-4'>
          {/* Goal Name & Emoji */}
          <div className='grid grid-cols-4 gap-3'>
            <div>
              <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1'>
                Icon / Emoji
              </label>
              <input
                type='text'
                maxLength={4}
                value={emoji}
                onChange={(e) => setEmoji(e.target.value)}
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2.5 text-center text-xl focus:border-blue-500 focus:outline-none'
              />
            </div>
            <div className='col-span-3'>
              <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1'>
                Goal Title <span className='text-rose-500'>*</span>
              </label>
              <input
                type='text'
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder='e.g. Dream Home Down Payment, New SUV'
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-blue-500 focus:outline-none'
              />
            </div>
          </div>

          {/* Target Amount & Already Saved */}
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
            <div>
              <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1'>
                Target Goal Corpus (₹) <span className='text-rose-500'>*</span>
              </label>
              <div className='relative'>
                <span className='absolute left-3.5 top-2.5 font-bold text-gray-400 text-sm'>₹</span>
                <input
                  type='number'
                  min='1'
                  step='any'
                  required
                  value={targetAmount}
                  onChange={(e) => setTargetAmount(e.target.value)}
                  placeholder='e.g. 2500000'
                  className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 pl-8 pr-3.5 py-2.5 text-sm font-mono font-bold text-gray-900 dark:text-white focus:border-blue-500 focus:outline-none'
                />
              </div>
            </div>

            <div>
              <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1'>
                Already Saved Today (₹) <span className='text-gray-400 font-normal'>(Optional)</span>
              </label>
              <div className='relative'>
                <span className='absolute left-3.5 top-2.5 font-bold text-gray-400 text-sm'>₹</span>
                <input
                  type='number'
                  min='0'
                  step='any'
                  value={currentAmount}
                  onChange={(e) => setCurrentAmount(e.target.value)}
                  placeholder='0'
                  className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 pl-8 pr-3.5 py-2.5 text-sm font-mono font-semibold text-gray-900 dark:text-white focus:border-blue-500 focus:outline-none'
                />
              </div>
            </div>
          </div>

          {/* Target Deadline & Quick Timeline Buttons */}
          <div>
            <div className='flex items-center justify-between mb-1.5'>
              <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300'>
                Target Horizon / Date <span className='text-rose-500'>*</span>
              </label>
              <span className='text-[11px] font-bold text-blue-600 dark:text-blue-400'>
                {months >= 12
                  ? `${(months / 12).toFixed(1)} Years (${months} months)`
                  : `${months} Months`}
              </span>
            </div>

            <div className='flex flex-wrap gap-1.5 mb-2'>
              {HORIZON_PILLS.map((h) => (
                <button
                  key={h.label}
                  type='button'
                  onClick={() => handleSelectHorizonMonths(h.months)}
                  className='px-2.5 py-1 rounded-lg text-[11px] font-medium border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:border-blue-400 transition-all'
                >
                  +{h.label}
                </button>
              ))}
            </div>

            <div className='relative'>
              <input
                type='date'
                required
                min={new Date().toISOString().split('T')[0]}
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3.5 py-2.5 text-xs font-semibold text-gray-900 dark:text-white focus:border-blue-500 focus:outline-none'
              />
            </div>
          </div>

          {/* Priority */}
          <div>
            <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5'>
              Goal Priority
            </label>
            <div className='grid grid-cols-3 gap-2'>
              {[
                { val: 1, label: 'High Priority', desc: 'Must achieve' },
                { val: 2, label: 'Medium Priority', desc: 'Standard goal' },
                { val: 3, label: 'Low / Flexible', desc: 'Aspirational' },
              ].map((p) => (
                <button
                  key={p.val}
                  type='button'
                  onClick={() => setPriority(p.val)}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    priority === p.val
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-100 shadow-xs'
                      : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-gray-600 dark:text-gray-400'
                  }`}
                >
                  <p className='text-xs font-bold'>{p.label}</p>
                  <p className='text-[10px] text-gray-500 mt-0.5'>{p.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* REAL-TIME REVERSE SIP ENGINE PREVIEW */}
          {parseFloat(targetAmount) > 0 && (
            <div className='p-4 rounded-2xl bg-gradient-to-br from-blue-500/10 via-indigo-500/5 to-emerald-500/10 border border-blue-200/80 dark:border-blue-900/60 space-y-2.5'>
              <div className='flex items-center justify-between'>
                <div className='flex items-center gap-1.5'>
                  <Sparkles className='h-4 w-4 text-blue-600 dark:text-blue-400' />
                  <span className='text-xs font-bold text-gray-900 dark:text-white'>
                    AI Reverse SIP Calculation
                  </span>
                </div>
                <span className='text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'>
                  {expectedReturn}% Expected Return
                </span>
              </div>

              <div className='flex items-baseline justify-between pt-1'>
                <div>
                  <span className='text-[10px] text-gray-500 uppercase tracking-wider font-semibold block'>
                    Required Monthly SIP
                  </span>
                  <span className='font-mono font-extrabold text-2xl text-emerald-600 dark:text-emerald-400'>
                    {formatINR(monthlySIP)}
                  </span>
                  <span className='text-xs text-gray-500 dark:text-gray-400 ml-1'>/ month</span>
                </div>

                <div className='text-right'>
                  <span className='text-[10px] text-gray-500 uppercase tracking-wider font-semibold block'>
                    Recommended Asset
                  </span>
                  <span className='font-bold text-xs text-blue-700 dark:text-blue-300'>
                    {instrument}
                  </span>
                </div>
              </div>

              <p className='text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed pt-1 border-t border-blue-100 dark:border-blue-900/40'>
                Targeting <strong className='text-gray-900 dark:text-white'>{formatINR(parseFloat(targetAmount))}</strong> in <strong className='text-gray-900 dark:text-white'>{months} months</strong> with {expectedReturn}% annualized compounding.
              </p>
            </div>
          )}

          {/* Actions */}
          <div className='pt-3 flex items-center justify-between border-t border-gray-100 dark:border-gray-800'>
            <div className='flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-semibold'>
              <Sparkles className='h-3.5 w-3.5' />
              <span>AI Real-time SIP Optimizer Active</span>
            </div>

            <div className='flex items-center gap-2.5'>
              <button
                type='button'
                onClick={onClose}
                className='rounded-xl px-4 py-2 text-xs font-semibold text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all'
              >
                Cancel
              </button>
              <button
                type='submit'
                disabled={loading}
                className='inline-flex items-center gap-1.5 rounded-xl bg-blue-600 text-white px-5 py-2 text-xs font-bold shadow-md shadow-blue-500/20 hover:bg-blue-500 disabled:opacity-50 transition-all'
              >
                {loading ? (
                  <>
                    <Loader2 className='h-3.5 w-3.5 animate-spin' />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Check className='h-3.5 w-3.5' />
                    <span>Save Goal</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
