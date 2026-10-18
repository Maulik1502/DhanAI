import { Activity, ShieldCheck, Sparkles, TrendingUp, AlertCircle, Shield } from 'lucide-react';

export function HealthScore({
  score,
  savingsRate = 0,
  emiRatio = 0,
  emergencyPct = 0,
}: {
  score: number;
  savingsRate?: number;
  emiRatio?: number;
  emergencyPct?: number;
}) {
  const grade =
    score >= 80
      ? { label: 'Excellent', color: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-400', badgeBg: 'from-emerald-500 to-teal-600' }
      : score >= 65
      ? { label: 'Good', color: 'bg-blue-500/10 text-blue-600 border-blue-500/20 dark:text-blue-400', badgeBg: 'from-blue-500 to-indigo-600' }
      : score >= 45
      ? { label: 'Average', color: 'bg-amber-500/10 text-amber-600 border-amber-500/20 dark:text-amber-400', badgeBg: 'from-amber-500 to-orange-600' }
      : score >= 25
      ? { label: 'Needs Attention', color: 'bg-orange-500/10 text-orange-600 border-orange-500/20 dark:text-orange-400', badgeBg: 'from-orange-500 to-rose-600' }
      : { label: 'Critical', color: 'bg-rose-500/10 text-rose-600 border-rose-500/20 dark:text-rose-400', badgeBg: 'from-rose-600 to-red-700' };

  const strokeDashoffset = 283 - (283 * Math.min(100, Math.max(0, score))) / 100;

  return (
    <div className='glass-card p-6 border border-gray-200/80 dark:border-gray-800/80 shadow-xs transition-all duration-200 hover:shadow-md rounded-2xl flex flex-col justify-between space-y-5'>
      {/* Header */}
      <div className='flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800'>
        <div className='flex items-center gap-2.5'>
          <div className='p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400'>
            <Activity className='h-4 w-4' />
          </div>
          <div>
            <h2 className='font-bold text-gray-900 dark:text-white text-base tracking-tight'>Financial Health Index</h2>
            <p className='text-[11px] text-gray-500 dark:text-gray-400'>Real-time cashflow, debt load & liquid reserve evaluation</p>
          </div>
        </div>
        <span className={`rounded-full border px-3 py-1 text-xs font-bold ${grade.color}`}>{grade.label}</span>
      </div>

      {/* Main Meter + Sub Breakdown */}
      <div className='grid grid-cols-1 sm:grid-cols-12 gap-6 items-center'>
        {/* SVG Radial Gauge */}
        <div className='sm:col-span-5 flex flex-col items-center justify-center relative'>
          <div className='relative flex items-center justify-center shrink-0'>
            <svg className='h-32 w-32 -rotate-90 transform' viewBox='0 0 100 100'>
              <defs>
                <linearGradient id='healthGradient' x1='0%' y1='0%' x2='100%' y2='100%'>
                  <stop offset='0%' stopColor={score >= 65 ? '#10b981' : score >= 45 ? '#f59e0b' : '#ef4444'} />
                  <stop offset='100%' stopColor={score >= 65 ? '#3b82f6' : score >= 45 ? '#f97316' : '#b91c1c'} />
                </linearGradient>
              </defs>
              <circle cx='50' cy='50' r='45' className='stroke-gray-100 dark:stroke-gray-800/80' strokeWidth='8' fill='none' />
              <circle
                cx='50'
                cy='50'
                r='45'
                stroke='url(#healthGradient)'
                strokeWidth='8'
                strokeDasharray='283'
                strokeDashoffset={strokeDashoffset}
                strokeLinecap='round'
                fill='none'
                className='transition-all duration-1000 ease-out'
              />
            </svg>
            <div className='absolute flex flex-col items-center justify-center text-center'>
              <span className='font-mono text-3xl font-black text-gray-900 dark:text-white tracking-tight'>{score}</span>
              <span className='text-[10px] font-bold text-gray-400 uppercase tracking-widest'>/ 100</span>
            </div>
          </div>
          <span className='mt-2 text-[11px] font-extrabold text-gray-600 dark:text-gray-300 uppercase tracking-wider flex items-center gap-1'>
            <ShieldCheck className='h-3.5 w-3.5 text-emerald-500' /> Health Rating: {grade.label}
          </span>
        </div>

        {/* Sub Metrics Breakdown */}
        <div className='sm:col-span-7 space-y-3 text-xs'>
          {/* Savings Rate Bar */}
          <div className='space-y-1.5 p-2.5 rounded-xl bg-gray-50/80 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800'>
            <div className='flex items-center justify-between text-gray-700 dark:text-gray-300 font-medium'>
              <span className='flex items-center gap-1.5 text-[11px] font-bold'>
                <TrendingUp className='h-3.5 w-3.5 text-emerald-500' /> Savings Ratio
              </span>
              <span className='font-mono font-bold text-emerald-600 dark:text-emerald-400'>
                {Math.round(savingsRate)}%
              </span>
            </div>
            <div className='w-full h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden'>
              <div
                className='h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-500'
                style={{ width: `${Math.min(100, Math.max(0, savingsRate))}%` }}
              />
            </div>
          </div>

          {/* EMI Debt Ratio Bar */}
          <div className='space-y-1.5 p-2.5 rounded-xl bg-gray-50/80 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800'>
            <div className='flex items-center justify-between text-gray-700 dark:text-gray-300 font-medium'>
              <span className='flex items-center gap-1.5 text-[11px] font-bold'>
                <AlertCircle className={`h-3.5 w-3.5 ${emiRatio > 35 ? 'text-amber-500' : 'text-blue-500'}`} /> EMI Burden
              </span>
              <span className={`font-mono font-bold ${emiRatio > 35 ? 'text-amber-600 dark:text-amber-400' : 'text-blue-600 dark:text-blue-400'}`}>
                {Math.round(emiRatio)}% <span className='text-[10px] text-gray-400 font-normal'>(Max 35%)</span>
              </span>
            </div>
            <div className='w-full h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden'>
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  emiRatio > 35 ? 'bg-gradient-to-r from-amber-500 to-rose-500' : 'bg-gradient-to-r from-blue-500 to-indigo-500'
                }`}
                style={{ width: `${Math.min(100, Math.max(0, (emiRatio / 50) * 100))}%` }}
              />
            </div>
          </div>

          {/* Emergency Coverage Bar */}
          <div className='space-y-1.5 p-2.5 rounded-xl bg-gray-50/80 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800'>
            <div className='flex items-center justify-between text-gray-700 dark:text-gray-300 font-medium'>
              <span className='flex items-center gap-1.5 text-[11px] font-bold'>
                <Shield className='h-3.5 w-3.5 text-indigo-500' /> Emergency Cushion
              </span>
              <span className='font-mono font-bold text-indigo-600 dark:text-indigo-400'>
                {Math.round(emergencyPct)}%
              </span>
            </div>
            <div className='w-full h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden'>
              <div
                className='h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-500'
                style={{ width: `${Math.min(100, Math.max(0, emergencyPct))}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Footer Sparkle Note */}
      <div className='pt-2 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-[11px] text-gray-500'>
        <span className='flex items-center gap-1 text-blue-600 dark:text-blue-400 font-semibold'>
          <Sparkles className='h-3.5 w-3.5' /> AI Cashflow Engine Active
        </span>
        <span className='text-gray-400'>SEBI Aligned Metrics</span>
      </div>
    </div>
  );
}
