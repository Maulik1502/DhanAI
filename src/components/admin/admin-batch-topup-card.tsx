'use client';

import { useState, useEffect } from 'react';
import {
  RefreshCw,
  Bell,
  CheckCircle2,
  AlertTriangle,
  Play,
  Zap,
  Users,
  Timer,
  Layers,
  Sparkles,
} from 'lucide-react';

export function AdminBatchTopUpCard({ canEdit }: { canEdit: boolean }) {
  const [stats, setStats] = useState<{
    totalUsers: number;
    toppedUpThisMonth: number;
    pendingThisMonth: number;
    usersWithCredits: number;
    currentMonth: string;
  } | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isRunningBatch, setIsRunningBatch] = useState(false);
  const [dryRun, setDryRun] = useState(false);
  const [batchResult, setBatchResult] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/admin/credits/monthly-topup');
      const data = await res.json();
      if (res.ok && data.success) {
        setStats(data.data);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch status');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const handleRunBatch = async () => {
    if (!canEdit || isRunningBatch) return;

    setIsRunningBatch(true);
    setError(null);
    setBatchResult(null);

    try {
      const res = await fetch('/api/admin/credits/monthly-topup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ batchSize: 500, dryRun }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to run batch');
      }

      setBatchResult(data.data);
      fetchStats();
    } catch (err: any) {
      setError(err.message || 'Batch execution failed');
    } finally {
      setIsRunningBatch(false);
    }
  };

  return (
    <div className='rounded-2xl border border-purple-800/50 bg-gradient-to-br from-slate-900 via-purple-950/30 to-slate-900 p-6 shadow-xl'>
      <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-purple-900/40'>
        <div className='flex items-center gap-3'>
          <div className='h-10 w-10 rounded-xl bg-purple-600/30 border border-purple-500/40 flex items-center justify-center text-purple-300'>
            <Zap className='h-5 w-5 text-amber-400' />
          </div>
          <div>
            <div className='flex items-center gap-2'>
              <h3 className='font-bold text-white text-base'>
                1M+ Chunked Batch Top-Up & Notifications Dispatcher
              </h3>
              <span className='px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30'>
                Zero Bottleneck
              </span>
            </div>
            <p className='text-xs text-gray-400 mt-0.5'>
              Cursor-based chunking (500 users/chunk) with bulk in-app alerts (<code>db.alert.createMany</code>) & JIT fallback.
            </p>
          </div>
        </div>

        <button
          onClick={fetchStats}
          disabled={isLoading}
          className='inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-gray-300 transition-colors self-start sm:self-auto'
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh Stats
        </button>
      </div>

      {/* Metrics Row */}
      <div className='grid grid-cols-2 sm:grid-cols-4 gap-3 my-4'>
        <div className='p-3 rounded-xl bg-slate-800/60 border border-slate-700/50'>
          <div className='text-[10px] uppercase font-bold text-gray-400'>Current Month</div>
          <div className='text-sm font-bold text-white mt-0.5'>{stats?.currentMonth || '—'}</div>
        </div>
        <div className='p-3 rounded-xl bg-slate-800/60 border border-slate-700/50'>
          <div className='text-[10px] uppercase font-bold text-gray-400'>Platform Users</div>
          <div className='text-sm font-bold text-white mt-0.5'>
            {stats?.totalUsers.toLocaleString('en-IN') ?? '—'}
          </div>
        </div>
        <div className='p-3 rounded-xl bg-slate-800/60 border border-slate-700/50'>
          <div className='text-[10px] uppercase font-bold text-emerald-400'>Topped Up (This Month)</div>
          <div className='text-sm font-bold text-emerald-400 mt-0.5'>
            {stats?.toppedUpThisMonth.toLocaleString('en-IN') ?? '—'}
          </div>
        </div>
        <div className='p-3 rounded-xl bg-slate-800/60 border border-slate-700/50'>
          <div className='text-[10px] uppercase font-bold text-amber-400'>Pending Top-Up</div>
          <div className='text-sm font-bold text-amber-400 mt-0.5'>
            {stats?.pendingThisMonth.toLocaleString('en-IN') ?? '—'}
          </div>
        </div>
      </div>

      {/* Execution Results Banner */}
      {batchResult && (
        <div className='mb-4 p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-200 text-xs space-y-1.5'>
          <div className='flex items-center gap-2 font-bold text-emerald-300'>
            <CheckCircle2 className='h-4 w-4' />
            {batchResult.isDryRun ? 'Dry-Run Simulation Succeeded' : 'Batch Monthly Top-Up & Alerts Dispatched!'}
          </div>
          <div className='grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 font-mono text-[11px] text-emerald-300/80'>
            <div>Processed: <strong>{batchResult.totalUsers}</strong> users</div>
            <div>Topped Up: <strong>{batchResult.toppedUpCount}</strong></div>
            <div>Alerts Generated: <strong>{batchResult.alertsCreated}</strong></div>
            <div>Duration: <strong>{batchResult.durationMs}ms</strong></div>
          </div>
        </div>
      )}

      {error && (
        <div className='mb-4 p-3 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2'>
          <AlertTriangle className='h-4 w-4 shrink-0' />
          <span>{error}</span>
        </div>
      )}

      {/* Action Controls */}
      <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-purple-900/30'>
        <label className='flex items-center gap-2 text-xs text-gray-300 cursor-pointer select-none'>
          <input
            type='checkbox'
            checked={dryRun}
            onChange={(e) => setDryRun(e.target.checked)}
            className='rounded border-slate-700 text-purple-600 focus:ring-purple-500'
          />
          <span>Dry-Run Simulation (calculates eligible users without modifying database)</span>
        </label>

        <button
          onClick={handleRunBatch}
          disabled={!canEdit || isRunningBatch}
          className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs text-white shadow-lg transition-all ${
            dryRun
              ? 'bg-amber-600 hover:bg-amber-500 shadow-amber-900/30'
              : 'bg-purple-600 hover:bg-purple-500 shadow-purple-900/30'
          } disabled:opacity-40`}
        >
          {isRunningBatch ? (
            <>
              <RefreshCw className='h-4 w-4 animate-spin' />
              <span>Processing Chunks (500/batch)...</span>
            </>
          ) : (
            <>
              <Play className='h-4 w-4' />
              <span>{dryRun ? 'Simulate Monthly Top-Up' : 'Dispatch Top-Up & Bell Notifications'}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
