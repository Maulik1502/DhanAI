'use client';

import { useState } from 'react';
import {
  Clock,
  Play,
  Pause,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  History,
  Check,
  X,
  Loader2,
  Layers,
  Calendar,
  Sparkles,
  Zap,
} from 'lucide-react';

export type TaskRunHistory = {
  id: string;
  taskId: string;
  status: string;
  durationMs: number;
  resultText: string | null;
  triggeredBy: string;
  createdAt: string | Date;
};

export type ScheduledTaskItem = {
  id: string;
  key: string;
  label: string;
  description: string;
  cronExpression: string;
  isEnabled: boolean;
  lastRunAt: string | Date | null;
  lastRunStatus: string | null;
  lastRunDurationMs: number | null;
  lastRunResult: string | null;
  nextRunAt: string | Date | null;
  runCount: number;
  failCount: number;
  history: TaskRunHistory[];
};

type Props = {
  initialTasks: ScheduledTaskItem[];
};

export function AdminSchedulerManager({ initialTasks }: Props) {
  const [tasks, setTasks] = useState<ScheduledTaskItem[]>(initialTasks);
  const [runningKey, setRunningKey] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState('');
  const [selectedTaskHistory, setSelectedTaskHistory] = useState<ScheduledTaskItem | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await fetch('/api/admin/scheduler');
      if (res.ok) {
        const json = await res.json();
        if (json.data?.tasks) {
          setTasks(json.data.tasks);
          showToast('Scheduled tasks and execution logs updated');
        }
      }
    } catch {
      showToast('Failed to refresh tasks');
    } finally {
      setRefreshing(false);
    }
  };

  const handleRunNow = async (taskKey: string) => {
    setRunningKey(taskKey);
    try {
      const res = await fetch('/api/admin/scheduler', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'RUN', taskKey }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        showToast(`Task "${taskKey}" executed successfully in ${json.data.durationMs}ms`);
        await handleRefresh();
      } else {
        showToast(`Execution failed: ${json.error || 'Unknown error'}`);
      }
    } catch {
      showToast('Network error while running task');
    } finally {
      setRunningKey(null);
    }
  };

  const handleToggle = async (task: ScheduledTaskItem) => {
    const updatedStatus = !task.isEnabled;
    try {
      const res = await fetch('/api/admin/scheduler', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'TOGGLE', taskKey: task.key, isEnabled: updatedStatus }),
      });
      if (res.ok) {
        setTasks((prev) =>
          prev.map((t) => (t.key === task.key ? { ...t, isEnabled: updatedStatus } : t))
        );
        showToast(`Task "${task.label}" is now ${updatedStatus ? 'Automated' : 'Paused'}`);
      }
    } catch {
      showToast('Failed to update task state');
    }
  };

  const totalRuns = tasks.reduce((sum, t) => sum + (t.runCount || 0), 0);
  const totalFails = tasks.reduce((sum, t) => sum + (t.failCount || 0), 0);
  const activeCount = tasks.filter((t) => t.isEnabled).length;

  return (
    <div className='space-y-6 pb-12'>
      {/* Toast Notification */}
      {toast && (
        <div className='fixed bottom-6 right-6 z-50 rounded-2xl bg-slate-900 text-white border border-purple-500/40 px-5 py-3.5 text-xs font-semibold shadow-2xl flex items-center gap-2.5 animate-in fade-in slide-in-from-bottom-2 backdrop-blur-xl'>
          <Check className='h-4 w-4 text-emerald-400 shrink-0' />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
        <div>
          <div className='flex items-center gap-2'>
            <span className='rounded-full bg-purple-950/80 text-purple-300 border border-purple-500/30 text-[10px] font-extrabold px-3 py-0.5 inline-flex items-center gap-1.5 uppercase tracking-wider'>
              <Clock className='h-3 w-3 text-purple-400' /> Automation & Recurring Workflows
            </span>
          </div>
          <h1 className='text-2xl sm:text-3xl font-black text-white tracking-tight mt-1.5'>
            Scheduled Tasks & Crons
          </h1>
          <p className='text-xs sm:text-sm text-gray-400 mt-1 max-w-3xl'>
            Manage platform background automation, configure cron triggers, inspect execution health, and trigger on-demand dry runs.
          </p>
        </div>

        <div className='flex items-center gap-2.5'>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className='inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/90 px-3.5 py-2 text-xs font-bold text-gray-300 hover:text-white hover:border-purple-500/40 hover:bg-slate-800 transition-all disabled:opacity-50'
          >
            <RefreshCw className={`h-3.5 w-3.5 text-purple-400 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh Status'}</span>
          </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className='grid grid-cols-2 sm:grid-cols-4 gap-4'>
        <div className='rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-sm backdrop-blur-sm'>
          <span className='text-[10px] font-bold uppercase tracking-wider text-gray-400'>Total Workflows</span>
          <p className='text-2xl font-black text-white mt-1'>{tasks.length}</p>
          <span className='text-[10px] text-gray-400'>Configured automation crons</span>
        </div>

        <div className='rounded-2xl border border-emerald-500/30 bg-emerald-950/15 p-4 shadow-sm'>
          <span className='text-[10px] font-bold uppercase tracking-wider text-emerald-400'>Active (Automated)</span>
          <p className='text-2xl font-black text-emerald-400 mt-1'>{activeCount}</p>
          <span className='text-[10px] text-emerald-300/70'>Running on schedule</span>
        </div>

        <div className='rounded-2xl border border-purple-500/30 bg-purple-950/15 p-4 shadow-sm'>
          <span className='text-[10px] font-bold uppercase tracking-wider text-purple-400'>Lifetime Executions</span>
          <p className='text-2xl font-black text-purple-400 mt-1'>{totalRuns}</p>
          <span className='text-[10px] text-purple-300/70'>Completed cron iterations</span>
        </div>

        <div className='rounded-2xl border border-rose-500/30 bg-rose-950/15 p-4 shadow-sm'>
          <span className='text-[10px] font-bold uppercase tracking-wider text-rose-400'>Failed Executions</span>
          <p className='text-2xl font-black text-rose-400 mt-1'>{totalFails}</p>
          <span className='text-[10px] text-rose-300/70'>Exceptions recorded</span>
        </div>
      </div>

      {/* Task List */}
      <div className='space-y-4'>
        {tasks.map((task) => {
          const isRunning = runningKey === task.key || task.lastRunStatus === 'RUNNING';
          const isFailed = task.lastRunStatus === 'FAILED';
          const isSuccess = task.lastRunStatus === 'SUCCESS';

          let parsedResult: any = null;
          try {
            if (task.lastRunResult) parsedResult = JSON.parse(task.lastRunResult);
          } catch {}

          return (
            <div
              key={task.id}
              className={`rounded-2xl border transition-all p-5 space-y-4 ${
                !task.isEnabled
                  ? 'border-slate-800 bg-slate-950/50 opacity-70'
                  : isFailed
                  ? 'border-rose-500/40 bg-gradient-to-r from-slate-900 via-slate-900 to-rose-950/20'
                  : 'border-slate-800 hover:border-purple-500/40 bg-slate-900/90 shadow-sm'
              }`}
            >
              {/* Top Row: Title, Key, Status badges & Actions */}
              <div className='flex flex-wrap items-center justify-between gap-3'>
                <div className='flex items-center gap-2.5 flex-wrap'>
                  <div className='p-2 rounded-xl bg-purple-950/80 border border-purple-700/60 text-purple-300'>
                    <Zap className='h-4 w-4' />
                  </div>
                  <div>
                    <div className='flex items-center gap-2 flex-wrap'>
                      <h3 className='font-black text-white text-base'>{task.label}</h3>
                      <code className='text-[11px] font-mono text-purple-300 bg-purple-950/60 px-2 py-0.5 rounded-md border border-purple-800/60'>
                        {task.key}
                      </code>
                    </div>
                  </div>
                </div>

                <div className='flex items-center gap-2'>
                  {/* Status Badge */}
                  {task.isEnabled ? (
                    <span className='inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'>
                      <span className='h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse' />
                      SCHEDULED
                    </span>
                  ) : (
                    <span className='px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-800 text-gray-400 border border-slate-700'>
                      PAUSED
                    </span>
                  )}

                  {/* Last Run Status Pill */}
                  {isRunning ? (
                    <span className='inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-500/20 text-blue-400 border border-blue-500/30'>
                      <Loader2 className='h-3 w-3 animate-spin' />
                      RUNNING
                    </span>
                  ) : isSuccess ? (
                    <span className='inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'>
                      <CheckCircle2 className='h-3 w-3' />
                      HEALTHY
                    </span>
                  ) : isFailed ? (
                    <span className='inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-500/20 text-rose-400 border border-rose-500/30'>
                      <AlertTriangle className='h-3 w-3' />
                      FAILED
                    </span>
                  ) : (
                    <span className='px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-800 text-gray-400 border border-slate-700'>
                      STANDBY
                    </span>
                  )}
                </div>
              </div>

              {/* Description */}
              <p className='text-xs text-gray-300'>{task.description}</p>

              {/* Execution Metrics Grid */}
              <div className='grid grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-slate-800/80'>
                {/* Metric 1: Cron Expression */}
                <div className='p-3 rounded-xl bg-slate-950/60 border border-slate-800/80'>
                  <span className='text-[10px] text-gray-400 block font-bold uppercase tracking-wider'>
                    Cron Schedule
                  </span>
                  <div className='mt-1 flex items-center gap-1.5'>
                    <Calendar className='h-3.5 w-3.5 text-purple-400 shrink-0' />
                    <code className='font-mono font-bold text-xs text-purple-200'>
                      {task.cronExpression}
                    </code>
                  </div>
                </div>

                {/* Metric 2: Last Run */}
                <div className='p-3 rounded-xl bg-slate-950/60 border border-slate-800/80'>
                  <span className='text-[10px] text-gray-400 block font-bold uppercase tracking-wider'>
                    Last Run
                  </span>
                  <p className='mt-1 text-xs font-semibold text-white truncate'>
                    {task.lastRunAt ? new Date(task.lastRunAt).toLocaleString('en-IN') : 'Never executed'}
                  </p>
                  {task.lastRunDurationMs !== null && (
                    <span className='text-[10px] text-gray-400 block mt-0.5'>
                      Duration: {task.lastRunDurationMs}ms
                    </span>
                  )}
                </div>

                {/* Metric 3: Next Estimated Run */}
                <div className='p-3 rounded-xl bg-slate-950/60 border border-slate-800/80'>
                  <span className='text-[10px] text-gray-400 block font-bold uppercase tracking-wider'>
                    Next Scheduled Run
                  </span>
                  <p className='mt-1 text-xs font-semibold text-emerald-400 truncate'>
                    {task.nextRunAt ? new Date(task.nextRunAt).toLocaleString('en-IN') : 'Scheduled via cron'}
                  </p>
                </div>

                {/* Metric 4: Iteration Stats */}
                <div className='p-3 rounded-xl bg-purple-950/30 border border-purple-800/50'>
                  <span className='text-[10px] text-purple-300 block font-bold uppercase tracking-wider'>
                    Runs / Failures
                  </span>
                  <p className='mt-1 font-mono text-xs font-extrabold text-white'>
                    {task.runCount || 0} runs <span className='text-gray-400 font-normal'>•</span>{' '}
                    <span className={task.failCount > 0 ? 'text-rose-400' : 'text-emerald-400'}>
                      {task.failCount || 0} failed
                    </span>
                  </p>
                </div>
              </div>

              {/* Recent Result Snippet */}
              {parsedResult && (
                <div className='p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] font-mono text-gray-300 flex items-center justify-between gap-3 overflow-hidden'>
                  <span className='truncate text-gray-400'>
                    <strong>Latest Result:</strong> {parsedResult.message || parsedResult.error || JSON.stringify(parsedResult)}
                  </span>
                  <button
                    onClick={() => setSelectedTaskHistory(task)}
                    className='text-purple-400 hover:text-purple-300 underline font-semibold shrink-0 text-[10px]'
                  >
                    View History ({task.history?.length || 0})
                  </button>
                </div>
              )}

              {/* Bottom Actions Toolbar */}
              <div className='pt-3 border-t border-slate-800/50 flex items-center justify-between gap-3 flex-wrap'>
                <div className='flex items-center gap-2'>
                  <button
                    onClick={() => handleToggle(task)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                      task.isEnabled
                        ? 'border-slate-700 bg-slate-800 text-gray-300 hover:bg-slate-700'
                        : 'border-emerald-500/40 bg-emerald-950/40 text-emerald-300 hover:bg-emerald-900/50'
                    }`}
                  >
                    {task.isEnabled ? (
                      <>
                        <Pause className='h-3.5 w-3.5 text-amber-400' />
                        <span>Pause Automation</span>
                      </>
                    ) : (
                      <>
                        <Play className='h-3.5 w-3.5 text-emerald-400' />
                        <span>Enable Automation</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => setSelectedTaskHistory(task)}
                    className='inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border border-slate-800 bg-slate-900 text-gray-300 hover:bg-slate-800 hover:text-white transition-all'
                  >
                    <History className='h-3.5 w-3.5 text-purple-400' />
                    <span>Run History</span>
                  </button>
                </div>

                <button
                  onClick={() => handleRunNow(task.key)}
                  disabled={isRunning}
                  className='inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-lg shadow-purple-900/30 disabled:opacity-50 transition-all'
                >
                  {isRunning ? (
                    <>
                      <Loader2 className='h-3.5 w-3.5 animate-spin' />
                      <span>Executing...</span>
                    </>
                  ) : (
                    <>
                      <Play className='h-3.5 w-3.5' />
                      <span>Run Now (Manual)</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* History Modal Drawer */}
      {selectedTaskHistory && (
        <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/80 backdrop-blur-md animate-in fade-in duration-200'>
          <div className='relative w-full max-w-2xl bg-slate-900 rounded-3xl shadow-2xl border border-purple-800/60 p-6 space-y-4 max-h-[85vh] overflow-y-auto text-white'>
            <div className='flex items-center justify-between pb-3 border-b border-slate-800'>
              <div className='flex items-center gap-2.5'>
                <div className='p-2 rounded-xl bg-purple-950 text-purple-300 border border-purple-700/50'>
                  <History className='h-4 w-4' />
                </div>
                <div>
                  <h3 className='font-black text-white text-base'>
                    Execution Logs: {selectedTaskHistory.label}
                  </h3>
                  <code className='text-[10px] text-purple-300 font-mono'>
                    {selectedTaskHistory.key}
                  </code>
                </div>
              </div>
              <button
                onClick={() => setSelectedTaskHistory(null)}
                className='p-1.5 rounded-xl text-gray-400 hover:text-white hover:bg-slate-800'
              >
                <X className='h-5 w-5' />
              </button>
            </div>

            {selectedTaskHistory.history && selectedTaskHistory.history.length > 0 ? (
              <div className='space-y-2.5'>
                {selectedTaskHistory.history.map((h) => (
                  <div
                    key={h.id}
                    className='p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 text-xs'
                  >
                    <div className='flex items-center justify-between'>
                      <div className='flex items-center gap-2'>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-black ${
                            h.status === 'SUCCESS'
                              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                              : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                          }`}
                        >
                          {h.status}
                        </span>
                        <span className='text-gray-400 text-[11px] font-mono'>
                          {h.durationMs}ms
                        </span>
                        <span className='px-1.5 py-0.2 rounded text-[10px] bg-slate-800 text-gray-400'>
                          {h.triggeredBy}
                        </span>
                      </div>
                      <span className='text-[10px] text-gray-400 font-mono'>
                        {new Date(h.createdAt).toLocaleString('en-IN')}
                      </span>
                    </div>

                    {h.resultText && (
                      <pre className='p-2 rounded-lg bg-slate-900 border border-slate-800/80 text-[10px] font-mono text-purple-200 overflow-x-auto whitespace-pre-wrap'>
                        {h.resultText}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className='text-xs text-gray-400 text-center py-6'>
                No historical logs recorded for this task yet. Click &quot;Run Now&quot; to execute.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
