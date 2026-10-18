import { getCurrentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { canAccessAdminPanel } from '@/lib/admin/permissions';
import {
  Bell,
  ShieldAlert,
  ShieldCheck,
  KeyRound,
  AlertTriangle,
  RefreshCw,
  Clock,
  CheckCircle2,
} from 'lucide-react';

export default async function AdminAlertsPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const hasAccess = await canAccessAdminPanel({
    id: user.id,
    email: user.email,
    isAdminPanelUser: (user as any).isAdminPanelUser,
  });

  if (!hasAccess && !user.isAdmin) {
    redirect('/dashboard');
  }

  // Fetch security and system audit events as admin alerts
  const systemEvents = await db.auditLog
    .findMany({
      where: {
        action: {
          startsWith: 'ADMIN_',
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    })
    .catch(() => []);

  return (
    <div className='space-y-6 pb-8'>
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
        <div>
          <div className='flex items-center gap-2'>
            <span className='rounded-full bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 text-[10px] font-bold px-2.5 py-0.5 flex items-center gap-1'>
              <ShieldAlert className='h-3 w-3' /> SECURITY & SYSTEM ALERTS
            </span>
          </div>
          <h1 className='text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight mt-1'>
            Administrative System Alerts
          </h1>
          <p className='text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5'>
            Critical notifications for Dual-Auth challenges, rate limit triggers, and administrative mutations
          </p>
        </div>
      </div>

      <div className='space-y-3'>
        {systemEvents.length === 0 ? (
          <div className='glass-card p-12 text-center rounded-2xl border border-gray-200/80 dark:border-gray-800/80 space-y-3'>
            <CheckCircle2 className='h-10 w-10 text-emerald-500 mx-auto' />
            <h3 className='font-bold text-gray-900 dark:text-white text-base'>
              No Security Alerts Pending
            </h3>
            <p className='text-xs text-gray-500 max-w-sm mx-auto'>
              All security checks are operating nominally. Authenticator verifications and mutations are logged in real-time.
            </p>
          </div>
        ) : (
          systemEvents.map((event) => {
            let metadata: any = null;
            try {
              if (event.metadata) metadata = JSON.parse(event.metadata);
            } catch {}

            const isFailure =
              event.action.includes('FAILED') || event.action.includes('RATE_LIMITED');
            const isSuccess =
              event.action.includes('SUCCESS') || event.action.includes('VERIFIED');

            return (
              <div
                key={event.id}
                className={`p-4 rounded-2xl border transition-all flex items-start gap-3.5 ${
                  isFailure
                    ? 'bg-rose-50/60 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/60'
                    : isSuccess
                    ? 'bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/60'
                    : 'bg-white dark:bg-gray-900 border-gray-200/80 dark:border-gray-800 shadow-xs'
                }`}
              >
                <div
                  className={`p-2 rounded-xl mt-0.5 shrink-0 ${
                    isFailure
                      ? 'bg-rose-500 text-white shadow-xs shadow-rose-500/20'
                      : isSuccess
                      ? 'bg-emerald-500 text-white shadow-xs shadow-emerald-500/20'
                      : 'bg-purple-600 text-white shadow-xs shadow-purple-500/20'
                  }`}
                >
                  {isFailure ? (
                    <AlertTriangle className='h-4 w-4' />
                  ) : isSuccess ? (
                    <ShieldCheck className='h-4 w-4' />
                  ) : (
                    <Bell className='h-4 w-4' />
                  )}
                </div>

                <div className='flex-1 min-w-0 space-y-1'>
                  <div className='flex items-center justify-between gap-2 flex-wrap'>
                    <span className='font-bold text-xs text-gray-900 dark:text-white font-mono'>
                      {event.action}
                    </span>
                    <span className='text-[10px] text-gray-400 font-mono flex items-center gap-1'>
                      <Clock className='h-3 w-3' />
                      {new Date(event.createdAt).toLocaleString('en-IN')}
                    </span>
                  </div>

                  <p className='text-xs text-gray-600 dark:text-gray-300 leading-snug'>
                    {metadata?.email ? `Target Account: ${metadata.email}` : `User ID: ${event.userId || 'System'}`}
                    {metadata?.reason ? ` · Context: ${metadata.reason}` : ''}
                    {metadata?.status ? ` · Status: ${metadata.status}` : ''}
                    {metadata?.secondsRemaining ? ` · Lockout Time: ${metadata.secondsRemaining}s` : ''}
                    {metadata?.error ? ` · Error: ${metadata.error}` : ''}
                  </p>

                  <div className='flex items-center gap-3 text-[10px] text-gray-400 font-mono pt-1'>
                    <span>Entity: {event.entity || 'System'}</span>
                    <span>IP: {event.ipAddress || '127.0.0.1'}</span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
