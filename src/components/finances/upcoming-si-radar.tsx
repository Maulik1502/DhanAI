'use client';

import { useState } from 'react';
import {
  Bell,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Landmark,
  Settings2,
  ShieldAlert,
  ArrowDownRight,
  TrendingDown,
  ChevronRight,
  Loader2,
} from 'lucide-react';
import { formatINR } from '@/lib/calculators';
import type { UpcomingSiAlert } from '@/lib/finances/si-engine';

type Props = {
  alerts: UpcomingSiAlert[];
  reminderDays: number;
  onSettingsUpdated?: () => void;
};

export function UpcomingSiRadar({
  alerts,
  reminderDays: initialReminderDays,
  onSettingsUpdated,
}: Props) {
  const [reminderDays, setReminderDays] = useState(initialReminderDays);
  const [isUpdatingSettings, setIsUpdatingSettings] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const totalUpcoming = alerts.reduce((s, a) => s + a.amount, 0);
  const shortfallCount = alerts.filter((a) => a.healthStatus === 'SHORTFALL').length;
  const totalShortfall = alerts.reduce((s, a) => s + a.shortfallAmount, 0);

  const handleUpdateReminderDays = async (days: number) => {
    setIsUpdatingSettings(true);
    setReminderDays(days);
    try {
      const res = await fetch('/api/finances/standing-instructions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'UPDATE_SETTINGS',
          reminderDays: days,
        }),
      });
      if (res.ok && onSettingsUpdated) {
        onSettingsUpdated();
      }
    } catch {}
    setIsUpdatingSettings(false);
    setIsSettingsOpen(false);
  };

  return (
    <div className='glass-card p-5 border border-gray-200/80 dark:border-gray-800/80 shadow-xs rounded-2xl space-y-4'>
      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-gray-100 dark:border-gray-800'>
        <div className='flex items-center gap-2.5'>
          <div className='p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400'>
            <Bell className='h-4 w-4' />
          </div>
          <div>
            <div className='flex items-center gap-2 flex-wrap'>
              <h3 className='font-bold text-gray-900 dark:text-white text-base tracking-tight'>
                Advance Standing Instruction Radar
              </h3>
              <span className='rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-[10px] font-extrabold px-2 py-0.5 border border-blue-200/50 dark:border-blue-900/50'>
                Next {reminderDays} Days
              </span>
              {shortfallCount > 0 && (
                <span className='rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-[10px] font-extrabold px-2 py-0.5 border border-rose-200/50 dark:border-rose-900/50 animate-pulse flex items-center gap-1'>
                  <AlertTriangle className='h-3 w-3' />
                  {shortfallCount} Balance Shortfall
                </span>
              )}
            </div>
            <p className='text-xs text-gray-500 dark:text-gray-400 mt-0.5'>
              Automated advance warning before debits occur, cross-checking linked bank account balances.
            </p>
          </div>
        </div>

        {/* Settings Toggle Button */}
        <div className='relative'>
          <button
            onClick={() => setIsSettingsOpen(!isSettingsOpen)}
            className='inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-1.5 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all shadow-xs'
          >
            <Settings2 className='h-3.5 w-3.5 text-gray-500' />
            <span>Alert Window: {reminderDays}d</span>
          </button>

          {/* Settings Dropdown Popover */}
          {isSettingsOpen && (
            <div className='absolute right-0 mt-2 z-20 w-56 rounded-2xl bg-white dark:bg-gray-900 shadow-xl border border-gray-100 dark:border-gray-800 p-3 space-y-2 animate-in fade-in duration-100'>
              <p className='text-[11px] font-bold text-gray-700 dark:text-gray-300'>
                Advance Notification Window:
              </p>
              <div className='grid grid-cols-4 gap-1.5'>
                {[1, 3, 7, 14].map((d) => (
                  <button
                    key={d}
                    type='button'
                    onClick={() => handleUpdateReminderDays(d)}
                    disabled={isUpdatingSettings}
                    className={`py-1.5 rounded-lg text-xs font-bold transition-all ${
                      reminderDays === d
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200'
                    }`}
                  >
                    {d}d
                  </button>
                ))}
              </div>
              <p className='text-[10px] text-gray-400 leading-tight'>
                Choose how many days prior to debit you want advance notifications & balance checks.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Critical Shortfall Summary Banner if shortfalls exist */}
      {shortfallCount > 0 && (
        <div className='p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs flex items-start gap-2.5'>
          <ShieldAlert className='h-5 w-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5' />
          <div>
            <span className='font-bold text-rose-800 dark:text-rose-200'>
              Attention: Total Bank Balance Shortfall of {formatINR(totalShortfall)} Detected
            </span>
            <p className='text-rose-700 dark:text-rose-300 mt-0.5'>
              One or more bank accounts do not have sufficient funds for upcoming scheduled standing instructions. Please transfer funds before the due date to avoid EMI bounce fees and penalty charges.
            </p>
          </div>
        </div>
      )}

      {/* Alerts List */}
      {alerts.length === 0 ? (
        <div className='p-6 text-center border border-dashed border-gray-200 dark:border-gray-800 rounded-xl space-y-1 text-gray-400 text-xs'>
          <p className='font-semibold text-gray-700 dark:text-gray-300'>No standing instructions due in the next {reminderDays} days.</p>
          <p className='text-[11px] text-gray-400'>All scheduled outflows are beyond this notification window.</p>
        </div>
      ) : (
        <div className='space-y-2.5'>
          {alerts.map((item) => {
            const isShortfall = item.healthStatus === 'SHORTFALL';
            const isSafe = item.healthStatus === 'SUFFICIENT';

            return (
              <div
                key={item.siId}
                className={`p-3.5 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isShortfall
                    ? 'border-rose-200 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20'
                    : 'border-gray-200/70 dark:border-gray-800 bg-white/60 dark:bg-gray-900/40'
                }`}
              >
                <div className='flex items-start gap-3'>
                  <div
                    className={`p-2 rounded-xl mt-0.5 shrink-0 ${
                      isShortfall
                        ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                        : 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                    }`}
                  >
                    {isShortfall ? <AlertTriangle className='h-4 w-4' /> : <TrendingDown className='h-4 w-4' />}
                  </div>

                  <div>
                    <div className='flex items-center gap-2 flex-wrap'>
                      <h4 className='font-bold text-gray-900 dark:text-white text-sm'>
                        {item.name}
                      </h4>
                      <span className='px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'>
                        {item.category.replaceAll('_', ' ')}
                      </span>
                      <span className='text-[11px] font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1'>
                        <Clock className='h-3 w-3' />
                        {item.daysUntilDue === 0
                          ? 'Due Today'
                          : item.daysUntilDue === 1
                          ? 'Due Tomorrow'
                          : `Due in ${item.daysUntilDue} days (${item.dueDay}th)`}
                      </span>
                    </div>

                    <div className='mt-1 flex items-center gap-3 text-xs flex-wrap'>
                      <span className='font-bold text-gray-900 dark:text-white'>
                        Scheduled Debit: {formatINR(item.amount)}
                      </span>

                      {item.bankAccount ? (
                        <span className='inline-flex items-center gap-1 text-[11px] text-gray-600 dark:text-gray-300'>
                          <Landmark className='h-3 w-3 text-gray-400' />
                          {item.bankAccount.bankName} ({item.bankAccount.accountAlias}) • Balance: {formatINR(item.bankAccount.balance)}
                        </span>
                      ) : (
                        <span className='text-[11px] text-amber-600 dark:text-amber-400 font-medium'>
                          No bank account linked
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Health Badge */}
                <div className='self-start sm:self-center shrink-0'>
                  {isShortfall && (
                    <div className='px-3 py-1 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-1.5'>
                      <AlertTriangle className='h-3.5 w-3.5 text-rose-600 shrink-0' />
                      <span>Shortfall: {formatINR(item.shortfallAmount)}</span>
                    </div>
                  )}

                  {isSafe && (
                    <div className='px-3 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-1.5'>
                      <CheckCircle2 className='h-3.5 w-3.5 text-emerald-600 shrink-0' />
                      <span>Sufficient Balance</span>
                    </div>
                  )}

                  {item.healthStatus === 'NO_BANK_LINKED' && (
                    <span className='text-[11px] text-gray-400'>
                      Link bank to check balance
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Footer Total */}
      {alerts.length > 0 && (
        <div className='pt-2 flex items-center justify-between text-xs border-t border-gray-100 dark:border-gray-800 text-gray-500'>
          <span>Total committed debits in next {reminderDays} days:</span>
          <span className='font-extrabold text-gray-900 dark:text-white text-sm'>
            {formatINR(totalUpcoming)}
          </span>
        </div>
      )}
    </div>
  );
}
