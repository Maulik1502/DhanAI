'use client';

import { useState, useEffect } from 'react';
import {
  Target,
  Sparkles,
  Plus,
  CheckCircle2,
  TrendingUp,
  Clock,
  Layers,
  Calendar,
  Check,
  Loader2,
  AlertTriangle,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { formatINR } from '@/lib/calculators';
import { GoalCard } from '@/components/goals/goal-card';
import { EmptyState } from '@/components/shared/empty-state';
import { CreateGoalModal } from '@/components/goals/create-goal-modal';
import { AIGoalCheckCard } from '@/components/goals/ai-goal-check-card';
import type { GoalCheckReport } from '@/app/api/goals/ai-check/route';
import type { RiskLevel } from '@/types';

type Goal = {
  id: string;
  emoji: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline: Date | string;
  monthlySIP: number;
  instrument: string;
  status?: string;
  expectedReturn?: number;
  priority?: number;
};

type Props = {
  initialGoals: Goal[];
  userRiskLevel?: RiskLevel;
};

export function GoalsView({ initialGoals, userRiskLevel = 'MODERATE' }: Props) {
  const [goals, setGoals] = useState<Goal[]>(initialGoals);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [filter, setFilter] = useState<'ALL' | 'ACTIVE' | 'COMPLETED'>('ALL');
  const [toast, setToast] = useState('');

  // AI Goal SIP Advisor In-Place State
  const [goalCheckReport, setGoalCheckReport] = useState<GoalCheckReport | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [remainingChecks, setRemainingChecks] = useState<number | null>(null);
  const [monthlyLimit, setMonthlyLimit] = useState<number>(2);
  const [userPlan, setUserPlan] = useState<string>('FREE');
  const [resetAt, setResetAt] = useState<number | null>(null);
  const [limitModal, setLimitModal] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Load cached goal check report on mount
  useEffect(() => {
    fetch('/api/goals/ai-check')
      .then((res) => res.json())
      .then((json) => {
        if (json.data) {
          if (json.data.report) setGoalCheckReport(json.data.report);
          setRemainingChecks(json.data.remaining);
          if (json.data.limit) setMonthlyLimit(json.data.limit);
          if (json.data.plan) setUserPlan(json.data.plan);
          if (json.data.resetAt) setResetAt(json.data.resetAt);
        }
      })
      .catch(() => {});
  }, []);

  const handleRunGoalCheck = async () => {
    if (remainingChecks === 0 && userPlan === 'FREE') {
      setLimitModal(true);
      return;
    }

    setIsChecking(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/goals/ai-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      const json = await res.json();
      if (res.status === 429) {
        setRemainingChecks(0);
        if (json.resetAt) setResetAt(json.resetAt);
        setLimitModal(true);
        return;
      }

      if (!res.ok) {
        throw new Error(json.error || 'Failed to analyze goal SIPs');
      }

      if (json.data?.report) {
        setGoalCheckReport(json.data.report);
        setRemainingChecks(json.data.remaining);
        if (json.data.limit) setMonthlyLimit(json.data.limit);
        if (json.data.plan) setUserPlan(json.data.plan);
        if (json.data.resetAt) setResetAt(json.data.resetAt);
        showToast('AI Goal SIP analysis complete!');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Something went wrong');
    } finally {
      setIsChecking(false);
    }
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handleGoalCreated = (newGoal: Goal) => {
    setGoals((prev) => [newGoal, ...prev]);
    showToast(`Goal "${newGoal.name}" created successfully!`);
  };

  const activeGoals = goals.filter((g) => g.status !== 'COMPLETED' && g.status !== 'CANCELLED');
  const completedGoals = goals.filter((g) => g.status === 'COMPLETED');

  const displayedGoals = filter === 'ACTIVE'
    ? activeGoals
    : filter === 'COMPLETED'
    ? completedGoals
    : goals.filter((g) => g.status !== 'CANCELLED');

  const totalTarget = activeGoals.reduce((sum, g) => sum + (g.targetAmount || 0), 0);
  const totalSaved = activeGoals.reduce((sum, g) => sum + (g.currentAmount || 0), 0);
  const totalMonthlySIP = activeGoals.reduce((sum, g) => sum + (g.monthlySIP || 0), 0);
  const overallProgress = totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;

  return (
    <div className='space-y-6 pb-12'>
      {/* Toast Notification */}
      {toast && (
        <div className='fixed bottom-6 right-6 z-50 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 px-4 py-3 text-xs font-semibold shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2'>
          <Check className='h-4 w-4 text-emerald-400 dark:text-emerald-600' />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
        <div>
          <span className='rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-[10px] font-bold px-2.5 py-0.5 inline-flex items-center gap-1'>
            <Target className='h-3 w-3' /> FINANCIAL ROADMAP
          </span>
          <h1 className='text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight mt-1'>
            User Financial Goals
          </h1>
          <p className='text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1 flex items-center gap-1.5'>
            <Sparkles className='h-3.5 w-3.5 text-blue-500' />
            Goal-based investing with reverse SIP calculation and instrument selection
          </p>
        </div>

        <div className='flex items-center gap-2.5 flex-nowrap shrink-0'>
          <button
            onClick={() => setIsCreateOpen(true)}
            className='inline-flex items-center gap-2 rounded-xl bg-blue-600 text-white px-4 py-2.5 text-xs font-bold shadow-md shadow-blue-500/20 hover:bg-blue-500 transition-all whitespace-nowrap shrink-0'
          >
            <Plus className='h-4 w-4' />
            <span>Create New Goal</span>
          </button>

          {monthlyLimit !== null && (
            <span className='hidden sm:inline-flex text-[11px] font-semibold text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 px-2.5 py-2 rounded-xl border border-gray-200/60 dark:border-gray-700/60 items-center gap-1.5 whitespace-nowrap shrink-0'>
              {userPlan === 'FREE' ? (
                remainingChecks === 0 ? (
                  <span className='text-rose-600 dark:text-rose-400 font-bold'>0/{monthlyLimit} left</span>
                ) : (
                  <span>Free: {remainingChecks}/{monthlyLimit} left</span>
                )
              ) : (
                <span>{userPlan} Plan</span>
              )}
            </span>
          )}

          <button
            onClick={handleRunGoalCheck}
            disabled={isChecking}
            className='inline-flex items-center gap-1.5 rounded-xl bg-dhan-gradient px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-500/20 hover:opacity-95 disabled:opacity-50 transition-all whitespace-nowrap shrink-0'
          >
            {isChecking ? (
              <>
                <Loader2 className='h-3.5 w-3.5 animate-spin' />
                <span>Analyzing Goals...</span>
              </>
            ) : (
              <>
                <Sparkles className='h-3.5 w-3.5 text-amber-300' />
                <span>AI Goal SIP Advisor</span>
                {userPlan === 'FREE' && remainingChecks !== null && (
                  <span className='ml-1 px-1.5 py-0.5 rounded-md bg-white/20 text-[10px] font-bold'>
                    {remainingChecks}/{monthlyLimit ?? 2}
                  </span>
                )}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Error Banner */}
      {errorMsg && (
        <div className='p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold animate-in fade-in duration-150 flex items-center justify-between gap-2'>
          <div className='flex items-center gap-2'>
            <AlertTriangle className='h-4 w-4 text-rose-600 shrink-0' />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg(null)} className='text-rose-500 hover:text-rose-700'>
            <X className='h-4 w-4' />
          </button>
        </div>
      )}

      {/* In-Place AI Goal SIP Advisor Diagnostic Card */}
      {goalCheckReport && (
        <AIGoalCheckCard
          report={goalCheckReport}
          onRefresh={handleRunGoalCheck}
          onClose={() => setGoalCheckReport(null)}
          isRefreshing={isChecking}
          remainingChecks={remainingChecks ?? undefined}
          limit={monthlyLimit}
          plan={userPlan}
        />
      )}

      {/* Portfolio Goals Summary Metrics */}
      {goals.length > 0 && (
        <div className='grid grid-cols-2 sm:grid-cols-4 gap-4'>
          <div className='glass-card p-4 rounded-2xl border border-gray-200/80 dark:border-gray-800/80 shadow-xs'>
            <span className='text-[10px] font-bold uppercase tracking-wider text-gray-400'>Total Target Corpus</span>
            <p className='text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white mt-1'>
              {formatINR(totalTarget)}
            </p>
            <span className='text-[10px] text-gray-500'>{activeGoals.length} active goals</span>
          </div>

          <div className='glass-card p-4 rounded-2xl border border-blue-200/60 dark:border-blue-950/60 shadow-xs bg-blue-50/20 dark:bg-blue-950/10'>
            <span className='text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400'>Total Saved Today</span>
            <p className='text-xl sm:text-2xl font-extrabold text-blue-600 dark:text-blue-400 mt-1'>
              {formatINR(totalSaved)}
            </p>
            <span className='text-[10px] text-gray-500'>{overallProgress}% of aggregate target</span>
          </div>

          <div className='glass-card p-4 rounded-2xl border border-emerald-200/60 dark:border-emerald-950/60 shadow-xs bg-emerald-50/20 dark:bg-emerald-950/10'>
            <span className='text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400'>Monthly SIP Required</span>
            <p className='text-xl sm:text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1'>
              {formatINR(totalMonthlySIP)}
            </p>
            <span className='text-[10px] text-gray-500'>Across all active goals</span>
          </div>

          <div className='glass-card p-4 rounded-2xl border border-gray-200/80 dark:border-gray-800/80 shadow-xs'>
            <span className='text-[10px] font-bold uppercase tracking-wider text-gray-400'>Overall Completion</span>
            <div className='flex items-center gap-2 mt-1'>
              <p className='text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white'>
                {overallProgress}%
              </p>
              {completedGoals.length > 0 && (
                <span className='text-[10px] font-bold text-emerald-600 dark:text-emerald-400'>
                  ({completedGoals.length} achieved)
                </span>
              )}
            </div>
            <div className='h-1.5 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden mt-2'>
              <div className='h-full bg-blue-600 rounded-full' style={{ width: `${overallProgress}%` }} />
            </div>
          </div>
        </div>
      )}

      {/* Filter Tabs if multiple goals */}
      {goals.length > 0 && (
        <div className='flex items-center gap-2 border-b border-gray-100 dark:border-gray-800 pb-2'>
          <button
            onClick={() => setFilter('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              filter === 'ALL'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-gray-500 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
          >
            All Goals ({goals.length})
          </button>
          <button
            onClick={() => setFilter('ACTIVE')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              filter === 'ACTIVE'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-gray-500 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
          >
            In Progress ({activeGoals.length})
          </button>
          {completedGoals.length > 0 && (
            <button
              onClick={() => setFilter('COMPLETED')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                filter === 'COMPLETED'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-gray-500 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              Completed ({completedGoals.length})
            </button>
          )}
        </div>
      )}

      {/* Goals Grid or Empty State */}
      {displayedGoals.length > 0 ? (
        <div className='grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3'>
          {displayedGoals.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={{
                id: goal.id,
                emoji: goal.emoji,
                name: goal.name,
                targetAmount: goal.targetAmount,
                currentAmount: goal.currentAmount,
                deadline: new Date(goal.deadline),
                monthlySIP: goal.monthlySIP,
                instrument: goal.instrument,
              }}
            />
          ))}
        </div>
      ) : (
        <div className='glass-card rounded-2xl border border-dashed border-gray-200 dark:border-gray-800 p-8 sm:p-12 text-center shadow-xs bg-white dark:bg-gray-900 space-y-4'>
          <div className='mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400'>
            <Target className='h-7 w-7' />
          </div>
          <div>
            <h3 className='font-bold text-gray-900 dark:text-white text-lg tracking-tight'>
              No goals created yet
            </h3>
            <p className='mx-auto mt-1 max-w-md text-xs text-gray-500 dark:text-gray-400 leading-relaxed'>
              Set up your first financial goal with real-time reverse SIP computation, target timelines, and optimal investment instrument selection.
            </p>
          </div>
          <div className='pt-2 flex items-center justify-center gap-3 flex-wrap'>
            <button
              onClick={() => setIsCreateOpen(true)}
              className='inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-500/20 hover:bg-blue-500 transition-all'
            >
              <Plus className='h-4 w-4' />
              <span>Create Your First Goal</span>
            </button>
            <button
              onClick={handleRunGoalCheck}
              disabled={isChecking}
              className='inline-flex items-center gap-1.5 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/40 px-4 py-2.5 text-xs font-bold text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-all shadow-xs disabled:opacity-50'
            >
              {isChecking ? (
                <>
                  <Loader2 className='h-3.5 w-3.5 animate-spin text-blue-600' />
                  <span>Analyzing Goals...</span>
                </>
              ) : (
                <>
                  <Sparkles className='h-3.5 w-3.5 text-blue-500' />
                  <span>AI Goal SIP Advisor</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Create Goal Modal */}
      <CreateGoalModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={handleGoalCreated}
        userRiskLevel={userRiskLevel}
      />

      {/* Free Tier Monthly Limit Reached Modal */}
      {limitModal && (
        <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/60 backdrop-blur-sm animate-in fade-in duration-200'>
          <div className='relative w-full max-w-md bg-white dark:bg-gray-900 rounded-3xl shadow-2xl border border-amber-200 dark:border-amber-900/60 p-6 space-y-4'>
            <div className='flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800'>
              <div className='flex items-center gap-2 text-amber-600 dark:text-amber-400'>
                <AlertTriangle className='h-5 w-5' />
                <h3 className='font-bold text-gray-900 dark:text-white text-base'>
                  Monthly Check Limit Reached
                </h3>
              </div>
              <button
                onClick={() => setLimitModal(false)}
                className='p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
              >
                <X className='h-4 w-4' />
              </button>
            </div>

            <p className='text-xs text-gray-600 dark:text-gray-300 leading-relaxed'>
              You have reached your Free tier limit of {monthlyLimit} AI Goal SIP Advisor checks for this month. Upgrade to Pro for unlimited AI checks, automated portfolio rebalancing, and deep multi-scenario cashflow projection.
            </p>

            <div className='p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/50 text-xs font-semibold text-amber-800 dark:text-amber-300 space-y-1'>
              <div className='flex items-center justify-between'>
                <span>Plan Allowance:</span>
                <span className='font-bold'>{monthlyLimit} Checks / Month</span>
              </div>
              {resetAt && (
                <div className='flex items-center justify-between'>
                  <span>Next free check available in:</span>
                  <span className='font-bold'>
                    {Math.max(1, Math.ceil((resetAt - Date.now()) / (1000 * 60 * 60 * 24)))} Days
                  </span>
                </div>
              )}
            </div>

            <div className='pt-2 flex items-center justify-end gap-2.5'>
              <button
                type='button'
                onClick={() => setLimitModal(false)}
                className='rounded-xl px-4 py-2 text-xs font-semibold text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
              >
                Got It
              </button>
              <Link
                href='/profile'
                className='rounded-xl bg-blue-600 text-white px-4 py-2 text-xs font-bold shadow-md shadow-blue-500/20 hover:bg-blue-500'
              >
                Upgrade to Pro
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
