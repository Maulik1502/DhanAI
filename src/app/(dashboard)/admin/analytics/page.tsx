import { getCurrentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { getAIProviderStatuses } from '@/lib/ai/multi-provider';
import { StatCard } from '@/components/shared/stat-card';
import { BarChart3, PieChart, ShieldCheck, TrendingUp, Cpu, CheckCircle, AlertCircle, Activity, Calendar } from 'lucide-react';
import { getCurrentFinancialYear } from '@/lib/calculators';

export default async function AdminAnalyticsPage() {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) {
    redirect('/dashboard');
  }

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const [
    totalIncomesCount,
    totalExpensesCount,
    totalGoalsCount,
    totalInvestmentsCount,
    taxRegimeGroup,
    riskLevelGroup,
    planGroup,
    recentRegisteredUsers,
  ] = await Promise.all([
    db.income.count().catch(() => 0),
    db.expense.count().catch(() => 0),
    db.goal.count().catch(() => 0),
    db.investment.count().catch(() => 0),
    db.user
      .groupBy({
        by: ['taxRegime'],
        _count: { id: true },
      })
      .catch(() => []),
    db.user
      .groupBy({
        by: ['riskLevel'],
        _count: { id: true },
      })
      .catch(() => []),
    db.user
      .groupBy({
        by: ['plan'],
        _count: { id: true },
      })
      .catch(() => []),
    db.user
      .findMany({
        where: { createdAt: { gte: sevenDaysAgo } },
        select: { createdAt: true },
      })
      .catch(() => []),
  ]);

  const aiStatuses = getAIProviderStatuses();

  // Compute live tax regime distribution
  const totalTaxUsers = taxRegimeGroup.reduce((acc, curr) => acc + curr._count.id, 0);
  const newRegimeCount = taxRegimeGroup.find((g) => g.taxRegime === 'NEW')?._count.id || 0;
  const oldRegimeCount = taxRegimeGroup.find((g) => g.taxRegime === 'OLD')?._count.id || 0;
  const newRegimePct = totalTaxUsers > 0 ? Math.round((newRegimeCount / totalTaxUsers) * 100) : 0;
  const oldRegimePct = totalTaxUsers > 0 ? Math.max(0, 100 - newRegimePct) : 0;

  // Compute live risk profile distribution
  const totalRiskUsers = riskLevelGroup.reduce((acc, curr) => acc + curr._count.id, 0);
  const moderateCount = riskLevelGroup.find((g) => g.riskLevel === 'MODERATE')?._count.id || 0;
  const aggressiveCount = riskLevelGroup.find((g) => g.riskLevel === 'AGGRESSIVE')?._count.id || 0;
  const conservativeCount = riskLevelGroup.find((g) => g.riskLevel === 'CONSERVATIVE')?._count.id || 0;
  const moderatePct = totalRiskUsers > 0 ? Math.round((moderateCount / totalRiskUsers) * 100) : 0;
  const aggressivePct = totalRiskUsers > 0 ? Math.round((aggressiveCount / totalRiskUsers) * 100) : 0;
  const conservativePct = totalRiskUsers > 0 ? Math.max(0, 100 - moderatePct - aggressivePct) : 0;

  // Compute live subscription plan tiers
  const totalPlanUsers = planGroup.reduce((acc, curr) => acc + curr._count.id, 0);
  const freeCount = planGroup.find((g) => g.plan === 'FREE')?._count.id || 0;
  const proCount = planGroup.find((g) => g.plan === 'PRO')?._count.id || 0;
  const eliteCount = planGroup.find((g) => g.plan === 'ELITE')?._count.id || 0;
  const freePct = totalPlanUsers > 0 ? Math.round((freeCount / totalPlanUsers) * 100) : 0;
  const proPct = totalPlanUsers > 0 ? Math.round((proCount / totalPlanUsers) * 100) : 0;
  const elitePct = totalPlanUsers > 0 ? Math.max(0, 100 - freePct - proPct) : 0;

  // Build 7-day registration buckets
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dailyBuckets = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dateStr = d.toISOString().split('T')[0];
    const dayLabel = dayNames[d.getDay()];
    const count = recentRegisteredUsers.filter((u) => u.createdAt.toISOString().split('T')[0] === dateStr).length;
    return { dateStr, dayLabel, count };
  });
  const maxDailyCount = Math.max(1, ...dailyBuckets.map((b) => b.count));
  const weekTotal = dailyBuckets.reduce((acc, b) => acc + b.count, 0);

  return (
    <div className='space-y-6 pb-8'>
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
        <div>
          <div className='flex items-center gap-2'>
            <span className='rounded-full bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 text-[10px] font-bold px-2.5 py-0.5 flex items-center gap-1'>
              <ShieldCheck className='h-3 w-3' /> ANALYTICS & INSIGHTS
            </span>
          </div>
          <h1 className='text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight mt-1'>
            Platform Feature & AI Diagnostics
          </h1>
          <p className='text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5'>
            User engagement metrics and multi-provider AI engine status
          </p>
        </div>
      </div>

      <div className='grid grid-cols-1 gap-4 md:grid-cols-4'>
        <StatCard label='Incomes Logged' value={totalIncomesCount.toString()} tone='green' icon={TrendingUp} helper='Verified sources' />
        <StatCard label='Outflows Logged' value={totalExpensesCount.toString()} tone='red' icon={BarChart3} helper='Expenses & EMIs' />
        <StatCard label='Active Goals' value={totalGoalsCount.toString()} tone='blue' icon={PieChart} helper='SIP targets' />
        <StatCard label='Investments Tracked' value={totalInvestmentsCount.toString()} tone='purple' icon={TrendingUp} helper='Portfolio items' />
      </div>

      {/* Multi-AI Provider Status Grid */}
      <div className='glass-card p-6 border border-purple-200/80 dark:border-purple-900/60 bg-purple-50/20 dark:bg-purple-950/20 shadow-xs space-y-4'>
        <div className='flex items-center justify-between pb-3 border-b border-purple-100 dark:border-gray-800'>
          <div className='flex items-center gap-2'>
            <Cpu className='h-5 w-5 text-purple-600 dark:text-purple-400' />
            <h2 className='font-bold text-gray-900 dark:text-white text-base tracking-tight'>
              Multi-AI Provider Integration Status
            </h2>
          </div>
          <span className='text-[11px] font-semibold text-purple-600 dark:text-purple-400 bg-purple-100 dark:bg-purple-950 px-2.5 py-1 rounded-full'>
            LRU Response Caching & Rate-Limiting Enabled
          </span>
        </div>

        <div className='grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3 text-xs'>
          {aiStatuses.map((p) => (
            <div
              key={p.name}
              className={`p-3.5 rounded-xl border flex flex-col justify-between space-y-2 ${
                p.status === 'ACTIVE'
                  ? 'bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-200/80 dark:border-emerald-900/50'
                  : p.status === 'STANDBY'
                  ? 'bg-blue-50/60 dark:bg-blue-950/30 border-blue-200/80 dark:border-blue-900/50'
                  : 'bg-gray-50/60 dark:bg-gray-800/40 border-gray-200/60 dark:border-gray-800'
              }`}
            >
              <div>
                <div className='flex items-center justify-between mb-1'>
                  <span className='font-bold text-gray-900 dark:text-white text-xs'>{p.name}</span>
                  {p.configured ? (
                    <CheckCircle className='h-3.5 w-3.5 text-emerald-500' />
                  ) : (
                    <AlertCircle className='h-3.5 w-3.5 text-gray-400' />
                  )}
                </div>
                <p className='text-[10px] text-gray-500 font-mono'>{p.key}</p>
              </div>

              <span
                className={`self-start rounded-md px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                  p.status === 'ACTIVE'
                    ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                    : p.status === 'STANDBY'
                    ? 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300'
                    : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                }`}
              >
                {p.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
        {/* Tax Regime Distribution */}
        <div className='glass-card p-6 border border-gray-200/80 dark:border-gray-800/80 shadow-xs space-y-4'>
          <div className='flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800'>
            <h2 className='font-bold text-gray-900 dark:text-white text-base tracking-tight'>
              Tax Regime Distribution
            </h2>
            <span className='text-[11px] text-gray-400 font-mono'>{totalTaxUsers} users</span>
          </div>
          <div className='space-y-3 text-xs'>
            <div>
              <div className='flex justify-between font-semibold text-gray-800 dark:text-gray-200 mb-1'>
                <span>New Regime (FY {getCurrentFinancialYear()} default)</span>
                <span>{newRegimePct}% ({newRegimeCount})</span>
              </div>
              <div className='w-full h-2.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden'>
                <div className='h-full bg-blue-600 rounded-full transition-all duration-500' style={{ width: `${newRegimePct}%` }} />
              </div>
            </div>
            <div>
              <div className='flex justify-between font-semibold text-gray-800 dark:text-gray-200 mb-1'>
                <span>Old Regime (80C / 80D / HRA)</span>
                <span>{oldRegimePct}% ({oldRegimeCount})</span>
              </div>
              <div className='w-full h-2.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden'>
                <div className='h-full bg-indigo-600 rounded-full transition-all duration-500' style={{ width: `${oldRegimePct}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* Risk Profile Breakdown */}
        <div className='glass-card p-6 border border-gray-200/80 dark:border-gray-800/80 shadow-xs space-y-4'>
          <div className='flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800'>
            <h2 className='font-bold text-gray-900 dark:text-white text-base tracking-tight'>
              Risk Profile Breakdown
            </h2>
            <span className='text-[11px] text-gray-400 font-mono'>{totalRiskUsers} users</span>
          </div>
          <div className='space-y-3 text-xs'>
            <div>
              <div className='flex justify-between font-semibold text-gray-800 dark:text-gray-200 mb-1'>
                <span>Moderate (Balanced Hybrid)</span>
                <span>{moderatePct}% ({moderateCount})</span>
              </div>
              <div className='w-full h-2.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden'>
                <div className='h-full bg-emerald-500 rounded-full transition-all duration-500' style={{ width: `${moderatePct}%` }} />
              </div>
            </div>
            <div>
              <div className='flex justify-between font-semibold text-gray-800 dark:text-gray-200 mb-1'>
                <span>Aggressive (High Equity)</span>
                <span>{aggressivePct}% ({aggressiveCount})</span>
              </div>
              <div className='w-full h-2.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden'>
                <div className='h-full bg-purple-600 rounded-full transition-all duration-500' style={{ width: `${aggressivePct}%` }} />
              </div>
            </div>
            <div>
              <div className='flex justify-between font-semibold text-gray-800 dark:text-gray-200 mb-1'>
                <span>Conservative (FD & Debt)</span>
                <span>{conservativePct}% ({conservativeCount})</span>
              </div>
              <div className='w-full h-2.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden'>
                <div className='h-full bg-amber-500 rounded-full transition-all duration-500' style={{ width: `${conservativePct}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* Subscription Plan Tier Breakdown */}
        <div className='glass-card p-6 border border-gray-200/80 dark:border-gray-800/80 shadow-xs space-y-4'>
          <div className='flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800'>
            <h2 className='font-bold text-gray-900 dark:text-white text-base tracking-tight'>
              Plan Tier Distribution
            </h2>
            <span className='text-[11px] text-gray-400 font-mono'>{totalPlanUsers} users</span>
          </div>
          <div className='space-y-3 text-xs'>
            <div>
              <div className='flex justify-between font-semibold text-gray-800 dark:text-gray-200 mb-1'>
                <span>Free Plan</span>
                <span>{freePct}% ({freeCount})</span>
              </div>
              <div className='w-full h-2.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden'>
                <div className='h-full bg-slate-500 rounded-full transition-all duration-500' style={{ width: `${freePct}%` }} />
              </div>
            </div>
            <div>
              <div className='flex justify-between font-semibold text-gray-800 dark:text-gray-200 mb-1'>
                <span>Pro Plan</span>
                <span>{proPct}% ({proCount})</span>
              </div>
              <div className='w-full h-2.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden'>
                <div className='h-full bg-blue-600 rounded-full transition-all duration-500' style={{ width: `${proPct}%` }} />
              </div>
            </div>
            <div>
              <div className='flex justify-between font-semibold text-gray-800 dark:text-gray-200 mb-1'>
                <span>Elite Tier</span>
                <span>{elitePct}% ({eliteCount})</span>
              </div>
              <div className='w-full h-2.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden'>
                <div className='h-full bg-amber-500 rounded-full transition-all duration-500' style={{ width: `${elitePct}%` }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 7-Day User Acquisition Velocity Card */}
      <div className='glass-card p-6 border border-gray-200/80 dark:border-gray-800/80 shadow-xs space-y-4'>
        <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between pb-3 border-b border-gray-100 dark:border-gray-800 gap-2'>
          <div className='flex items-center gap-2'>
            <Activity className='h-5 w-5 text-purple-600 dark:text-purple-400' />
            <h2 className='font-bold text-gray-900 dark:text-white text-base tracking-tight'>
              New User Acquisition Velocity (Past 7 Days)
            </h2>
          </div>
          <div className='flex items-center gap-2 text-xs'>
            <span className='px-2.5 py-1 rounded-full bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-bold'>
              {weekTotal} New Registrations This Week
            </span>
          </div>
        </div>

        <div className='grid grid-cols-7 gap-2 sm:gap-4 pt-6 pb-2 items-end h-44 border-b border-gray-100 dark:border-gray-800'>
          {dailyBuckets.map((bucket) => {
            const heightPct = Math.max(12, Math.round((bucket.count / maxDailyCount) * 100));
            return (
              <div key={bucket.dateStr} className='flex flex-col items-center h-full justify-end group'>
                <span className='text-[10px] font-mono font-bold text-purple-600 dark:text-purple-400 mb-1 opacity-80 group-hover:opacity-100 transition-opacity'>
                  {bucket.count}
                </span>
                <div className='w-full max-w-[36px] bg-gray-100 dark:bg-gray-800 rounded-t-lg overflow-hidden flex items-end h-full'>
                  <div
                    className='w-full bg-gradient-to-t from-purple-700 to-indigo-500 rounded-t-lg transition-all duration-500 group-hover:from-purple-600 group-hover:to-indigo-400'
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span className='text-[10px] font-semibold text-gray-500 dark:text-gray-400 mt-2'>
                  {bucket.dayLabel}
                </span>
                <span className='text-[8px] font-mono text-gray-400 hidden sm:block'>
                  {bucket.dateStr.slice(5)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
