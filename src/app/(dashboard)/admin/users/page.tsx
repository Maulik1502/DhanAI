import { getCurrentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { isAdminEmail } from '@/lib/config/admin';
import { isMasterAdmin } from '@/lib/config/master-admin';
import { Users, Search, ShieldCheck, UserCheck, KeyRound, ChevronLeft, ChevronRight, X } from 'lucide-react';
import Link from 'next/link';
import { AdminUsersTable, AdminUserData } from '@/components/admin/admin-users-table';

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string; page?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) {
    redirect('/dashboard');
  }

  const resolvedParams = searchParams ? await searchParams : {};
  const query = (resolvedParams.q || '').trim();
  const page = Math.max(1, parseInt(resolvedParams.page || '1', 10));
  const PAGE_SIZE = 25;

  const whereClause: any = {};
  if (query) {
    whereClause.OR = [
      { name: { contains: query, mode: 'insensitive' } },
      { email: { contains: query, mode: 'insensitive' } },
    ];
  }

  const [totalCount, rawUsers] = await Promise.all([
    db.user.count({ where: whereClause }).catch(() => 0),
    db.user
      .findMany({
        where: whereClause,
        take: PAGE_SIZE,
        skip: (page - 1) * PAGE_SIZE,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          email: true,
          plan: true,
          riskLevel: true,
          onboarded: true,
          isAdminPanelUser: true,
          createdAt: true,
          age: true,
          occupation: true,
          cityType: true,
          hasActiveLoans: true,
          primaryGoal: true,
          monthlyIncomeRange: true,
          dependents: true,
          taxRegime: true,
        },
      })
      .catch(() => []),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const tableUsers: AdminUserData[] = rawUsers.map((u) => {
    const isMaster = isMasterAdmin(u.email);
    const hasAdminPanel = (u as any).isAdminPanelUser || isMaster || isAdminEmail(u.email);
    const roleBadgeText = isMaster ? 'MASTER ADMIN' : hasAdminPanel ? 'ADMIN (DELEGATED)' : 'USER';
    return {
      ...u,
      roleBadgeText,
      isMaster,
      hasAdminPanel,
    };
  });

  return (
    <div className='space-y-6 pb-8'>
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
        <div>
          <div className='flex items-center gap-2'>
            <span className='rounded-full bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 text-[10px] font-bold px-2.5 py-0.5 flex items-center gap-1'>
              <ShieldCheck className='h-3 w-3' /> USER MANAGEMENT
            </span>
          </div>
          <h1 className='text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight mt-1'>
            Registered Users ({totalCount})
          </h1>
          <p className='text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5'>
            Manage platform users, roles, plan tiers, and onboarding status
          </p>
        </div>

        <Link
          href='/admin/access'
          className='inline-flex items-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white px-3.5 py-2 text-xs font-bold shadow-md shadow-purple-500/20 transition-all self-start sm:self-auto'
        >
          <KeyRound className='h-3.5 w-3.5' />
          <span>Manage Admin Rights</span>
        </Link>
      </div>

      <div className='glass-card border border-gray-200/80 dark:border-gray-800/80 shadow-xs rounded-2xl overflow-hidden'>
        <div className='p-4 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/50 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3'>
          <form method='GET' className='relative w-full max-w-sm flex items-center'>
            <Search className='absolute left-3 top-2.5 h-4 w-4 text-gray-400 pointer-events-none' />
            <input
              type='text'
              name='q'
              defaultValue={query}
              placeholder='Search by name or email...'
              className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 pl-9 pr-8 py-1.5 text-xs text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all'
            />
            {query && (
              <Link
                href='/admin/users'
                className='absolute right-2.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
                title='Clear search'
              >
                <X className='h-3.5 w-3.5' />
              </Link>
            )}
          </form>
          <div className='flex items-center justify-between sm:justify-end gap-3 text-xs text-gray-500'>
            <span>Showing {tableUsers.length} of {totalCount} users</span>
            {totalPages > 1 && (
              <span className='px-2 py-0.5 rounded-md bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-bold text-[10px]'>
                Page {page} of {totalPages}
              </span>
            )}
          </div>
        </div>

        <AdminUsersTable users={tableUsers} />

        {totalPages > 1 && (
          <div className='p-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/50 flex items-center justify-between text-xs'>
            <span className='text-gray-500'>
              Page {page} of {totalPages}
            </span>
            <div className='flex items-center gap-2'>
              {page > 1 ? (
                <Link
                  href={`/admin/users?page=${page - 1}${query ? `&q=${encodeURIComponent(query)}` : ''}`}
                  className='inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors'
                >
                  <ChevronLeft className='h-3.5 w-3.5' />
                  <span>Previous</span>
                </Link>
              ) : (
                <span className='inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-gray-200/50 dark:border-gray-800 bg-gray-100/50 dark:bg-gray-800/50 text-gray-400 cursor-not-allowed'>
                  <ChevronLeft className='h-3.5 w-3.5' />
                  <span>Previous</span>
                </span>
              )}

              {page < totalPages ? (
                <Link
                  href={`/admin/users?page=${page + 1}${query ? `&q=${encodeURIComponent(query)}` : ''}`}
                  className='inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors'
                >
                  <span>Next</span>
                  <ChevronRight className='h-3.5 w-3.5' />
                </Link>
              ) : (
                <span className='inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-gray-200/50 dark:border-gray-800 bg-gray-100/50 dark:bg-gray-800/50 text-gray-400 cursor-not-allowed'>
                  <span>Next</span>
                  <ChevronRight className='h-3.5 w-3.5' />
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
