import { getCurrentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { Shield, Clock, Search, ChevronLeft, ChevronRight, Filter, X, Download } from 'lucide-react';
import Link from 'next/link';

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string; page?: string; filter?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) {
    redirect('/dashboard');
  }

  const resolvedParams = searchParams ? await searchParams : {};
  const query = (resolvedParams.q || '').trim();
  const filter = (resolvedParams.filter || 'ALL').trim();
  const page = Math.max(1, parseInt(resolvedParams.page || '1', 10));
  const PAGE_SIZE = 25;

  const whereClause: any = {};
  if (filter === 'ADMIN') {
    whereClause.action = { startsWith: 'ADMIN_' };
  } else if (filter === 'AUTH') {
    whereClause.action = { contains: 'LOGIN' };
  } else if (filter === 'ACCESS') {
    whereClause.action = { contains: 'ACCESS' };
  } else if (filter === 'AI_LOGS') {
    whereClause.action = { startsWith: 'AI_' };
  } else if (filter === 'MUTATION') {
    whereClause.OR = [
      { action: { startsWith: 'CREATE_' } },
      { action: { startsWith: 'UPDATE_' } },
      { action: { startsWith: 'DELETE_' } },
    ];
  }

  if (query) {
    const searchConditions = [
      { action: { contains: query, mode: 'insensitive' } },
      { entity: { contains: query, mode: 'insensitive' } },
      { userId: { contains: query, mode: 'insensitive' } },
      { ipAddress: { contains: query, mode: 'insensitive' } },
    ];
    if (whereClause.OR) {
      whereClause.AND = [{ OR: whereClause.OR }, { OR: searchConditions }];
      delete whereClause.OR;
    } else {
      whereClause.OR = searchConditions;
    }
  }

  const [totalCount, auditLogs] = await Promise.all([
    db.auditLog.count({ where: whereClause }).catch(() => 0),
    db.auditLog
      .findMany({
        where: whereClause,
        take: PAGE_SIZE,
        skip: (page - 1) * PAGE_SIZE,
        orderBy: { createdAt: 'desc' },
      })
      .catch(() => []),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  return (
    <div className='space-y-6 pb-8'>
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
        <div>
          <div className='flex items-center gap-2'>
            <span className='rounded-full bg-purple-950/80 text-purple-300 border border-purple-500/30 text-[10px] font-extrabold px-3 py-0.5 inline-flex items-center gap-1.5 uppercase tracking-wider'>
              <Shield className='h-3 w-3 text-purple-400' /> REGULATORY COMPLIANCE AUDIT
            </span>
          </div>
          <h1 className='text-2xl sm:text-3xl font-black text-white tracking-tight mt-1.5'>
            System Activity & Regulatory Audit Trail ({totalCount})
          </h1>
          <p className='text-xs sm:text-sm text-gray-400 mt-1 max-w-3xl'>
            Immutable audit records for DPDP Act 2023, SEBI educational guardrails, administrative mutations, and API transactions.
          </p>
        </div>

        <a
          href={`/api/admin/audit/export?filter=${filter}${query ? `&q=${encodeURIComponent(query)}` : ''}`}
          download
          className='inline-flex items-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white px-4 py-2 text-xs font-bold shadow-lg shadow-purple-900/30 transition-all self-start sm:self-auto'
          title='Export audit logs as CSV'
        >
          <Download className='h-3.5 w-3.5' />
          <span>Export Audit CSV</span>
        </a>
      </div>

      <div className='rounded-2xl border border-slate-800 bg-slate-900/90 shadow-sm overflow-hidden'>
        <div className='p-4 border-b border-slate-800 bg-slate-950/60 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3'>
          <div className='flex flex-wrap items-center gap-2'>
            {[
              { id: 'ALL', label: 'All Records' },
              { id: 'ADMIN', label: 'Admin Security & MFA' },
              { id: 'ACCESS', label: 'Access Rights' },
              { id: 'AUTH', label: 'Logins & Sessions' },
              { id: 'MUTATION', label: 'Data Mutations' },
              { id: 'AI_LOGS', label: 'AI Advisory' },
            ].map((f) => (
              <Link
                key={f.id}
                href={`/admin/audit?filter=${f.id}${query ? `&q=${encodeURIComponent(query)}` : ''}`}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  filter === f.id
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-900/30'
                    : 'bg-slate-900 border border-slate-800 text-gray-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                {f.label}
              </Link>
            ))}
          </div>

          <form method='GET' className='relative w-full max-w-xs flex items-center'>
            <input type='hidden' name='filter' value={filter} />
            <Search className='absolute left-3 top-2.5 h-4 w-4 text-gray-400 pointer-events-none' />
            <input
              type='text'
              name='q'
              defaultValue={query}
              placeholder='Search action, IP, user...'
              className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 pl-9 pr-8 py-1.5 text-xs text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all'
            />
            {query && (
              <Link
                href={`/admin/audit?filter=${filter}`}
                className='absolute right-2.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
                title='Clear search'
              >
                <X className='h-3.5 w-3.5' />
              </Link>
            )}
          </form>
        </div>

        <div className='overflow-x-auto'>
          <table className='w-full text-left text-xs'>
            <thead className='bg-gray-50 dark:bg-gray-800/60 text-gray-500 dark:text-gray-400 uppercase tracking-wider font-semibold border-b border-gray-100 dark:border-gray-800'>
              <tr>
                <th className='px-6 py-3.5'>Timestamp</th>
                <th className='px-6 py-3.5'>Action</th>
                <th className='px-6 py-3.5'>Entity</th>
                <th className='px-6 py-3.5'>User ID</th>
                <th className='px-6 py-3.5'>IP Address</th>
                <th className='px-6 py-3.5'>Activity Details</th>
              </tr>
            </thead>
            <tbody className='divide-y divide-gray-100 dark:divide-gray-800 text-gray-800 dark:text-gray-200 font-medium'>
              {auditLogs.map((log) => {
                let parsedMetadata: any = null;
                try {
                  if (log.metadata) parsedMetadata = JSON.parse(log.metadata);
                } catch {}

                return (
                  <tr key={log.id} className='hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors'>
                    <td className='px-6 py-4 font-mono text-gray-500 text-[11px] whitespace-nowrap'>
                      {new Date(log.createdAt).toLocaleString('en-IN')}
                    </td>
                    <td className='px-6 py-4 font-bold whitespace-nowrap'>
                      <span className={`rounded-md px-2 py-0.5 text-[10px] font-mono ${
                        log.action.includes('SUCCESS') || log.action.includes('VERIFIED')
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                          : log.action.includes('FAILED') || log.action.includes('LIMITED')
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                          : 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300'
                      }`}>
                        {log.action}
                      </span>
                    </td>
                    <td className='px-6 py-4 text-gray-600 dark:text-gray-300 whitespace-nowrap'>{log.entity || 'System'}</td>
                    <td className='px-6 py-4 font-mono text-gray-500 text-[11px] whitespace-nowrap'>{log.userId || 'Guest'}</td>
                    <td className='px-6 py-4 font-mono text-gray-500 text-[11px] whitespace-nowrap'>{log.ipAddress || '127.0.0.1'}</td>
                    <td className='px-6 py-4 text-gray-500 dark:text-gray-400 font-mono text-[11px] max-w-xs truncate' title={log.metadata || ''}>
                      {parsedMetadata ? (
                        <span>
                          {parsedMetadata.email ? `Email: ${parsedMetadata.email}` : ''}
                          {parsedMetadata.reason ? ` · Type: ${parsedMetadata.reason}` : ''}
                          {parsedMetadata.status ? ` · Status: ${parsedMetadata.status}` : ''}
                          {parsedMetadata.remainingAttempts !== undefined ? ` · Rem: ${parsedMetadata.remainingAttempts}` : ''}
                          {parsedMetadata.secondsRemaining ? ` · Locked: ${parsedMetadata.secondsRemaining}s` : ''}
                        </span>
                      ) : (
                        log.metadata || '—'
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className='p-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/50 flex items-center justify-between text-xs'>
            <span className='text-gray-500'>
              Page {page} of {totalPages}
            </span>
            <div className='flex items-center gap-2'>
              {page > 1 ? (
                <Link
                  href={`/admin/audit?page=${page - 1}&filter=${filter}${query ? `&q=${encodeURIComponent(query)}` : ''}`}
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
                  href={`/admin/audit?page=${page + 1}&filter=${filter}${query ? `&q=${encodeURIComponent(query)}` : ''}`}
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
