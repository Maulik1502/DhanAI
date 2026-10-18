import { notFound, redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { formatINR } from '@/lib/calculators';
import { ProgressBar } from '@/components/shared/progress-bar';
import Link from 'next/link';
import { ArrowLeft, Target, Calendar, TrendingUp, Sparkles, CheckCircle2 } from 'lucide-react';

export default async function GoalDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const goal = await db.goal.findFirst({ where: { id, userId: user.id } });
  if (!goal) notFound();

  const progress = goal.targetAmount > 0 ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100)) : 0;
  const deadlineStr = new Date(goal.deadline).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <div className='space-y-6 pb-12'>
      <div>
        <Link
          href='/goals'
          className='inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors mb-3'
        >
          <ArrowLeft className='h-3.5 w-3.5' />
          <span>Back to Financial Goals</span>
        </Link>

        <div className='flex items-center gap-3 mt-1'>
          <div className='flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-3xl shadow-xs'>
            {goal.emoji || '🎯'}
          </div>
          <div>
            <h1 className='text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight'>
              {goal.name}
            </h1>
            <p className='text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5 flex items-center gap-2'>
              <span className='flex items-center gap-1'>
                <Target className='h-3.5 w-3.5 text-blue-500' />
                {goal.instrument}
              </span>
              <span>•</span>
              <span className='flex items-center gap-1'>
                <Calendar className='h-3.5 w-3.5 text-gray-400' />
                Target: {deadlineStr}
              </span>
            </p>
          </div>
        </div>
      </div>

      <div className='glass-card rounded-2xl border border-gray-200/80 dark:border-gray-800/80 p-6 sm:p-8 shadow-xs bg-white dark:bg-gray-900 space-y-6'>
        <div className='flex flex-col sm:flex-row sm:items-end justify-between gap-4'>
          <div>
            <p className='text-xs font-bold uppercase tracking-wider text-gray-400'>Accumulated Progress</p>
            <p className='text-3xl font-extrabold text-gray-900 dark:text-white mt-1'>
              <span className='font-mono text-blue-600 dark:text-blue-400'>{formatINR(goal.currentAmount)}</span>
              <span className='text-gray-400 text-xl font-normal'> / {formatINR(goal.targetAmount)}</span>
            </p>
          </div>
          <div className='flex items-center gap-2'>
            <span className='rounded-full bg-blue-50 dark:bg-blue-950 px-3 py-1 text-sm font-extrabold text-blue-600 dark:text-blue-400 border border-blue-200/60 dark:border-blue-800/60'>
              {progress}% Completed
            </span>
          </div>
        </div>

        <ProgressBar value={progress} className='h-3' />

        <div className='grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2'>
          <div className='rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40 p-4'>
            <p className='text-xs font-semibold text-emerald-800 dark:text-emerald-300'>Monthly SIP</p>
            <p className='text-xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400 mt-1'>
              {formatINR(goal.monthlySIP)}
            </p>
            <span className='text-[10px] text-gray-500'>Auto-calculated reverse SIP</span>
          </div>

          <div className='rounded-xl bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/40 p-4'>
            <p className='text-xs font-semibold text-blue-800 dark:text-blue-300'>Expected Yield</p>
            <p className='text-xl font-extrabold font-mono text-blue-600 dark:text-blue-400 mt-1'>
              {goal.expectedReturn}% <span className='text-xs font-normal text-gray-400'>p.a.</span>
            </p>
            <span className='text-[10px] text-gray-500'>Compounding projection</span>
          </div>

          <div className='rounded-xl bg-purple-50/60 dark:bg-purple-950/20 border border-purple-200/60 dark:border-purple-900/40 p-4'>
            <p className='text-xs font-semibold text-purple-800 dark:text-purple-300'>Goal Status</p>
            <p className='text-xl font-extrabold text-purple-700 dark:text-purple-300 mt-1 flex items-center gap-1.5'>
              <CheckCircle2 className='h-5 w-5 text-purple-600' />
              <span>{goal.status}</span>
            </p>
            <span className='text-[10px] text-gray-500'>Priority #{goal.priority}</span>
          </div>
        </div>

        {goal.aiSuggestion && (
          <div className='rounded-2xl bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800 p-4 flex items-start gap-3 text-xs'>
            <div className='p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5'>
              <Sparkles className='h-4 w-4' />
            </div>
            <div>
              <p className='font-bold text-gray-900 dark:text-white'>AI Strategy Note</p>
              <p className='text-gray-600 dark:text-gray-300 mt-0.5 leading-relaxed'>{goal.aiSuggestion}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
