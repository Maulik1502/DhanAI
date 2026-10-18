import { getCurrentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { isMasterAdmin, MASTER_ADMIN_EMAIL } from '@/lib/config/master-admin';
import { AdminAccessManager } from '@/components/admin/admin-access-manager';
import { ALL_ADMIN_MODULES, ALL_ADMIN_ACTIONS } from '@/lib/admin/permissions';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export const metadata = {
  title: 'Admin Access Management | DhanAI',
  description: 'Manage administrative roles, permissions, and allowed users',
};

export default async function AdminAccessPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/dashboard');
  }

  // Strictly verify Master Admin root authority
  const isMaster = isMasterAdmin(user.email);
  if (!isMaster) {
    return (
      <div className='max-w-2xl mx-auto py-16 px-4 text-center space-y-6'>
        <div className='h-16 w-16 rounded-3xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 mx-auto flex items-center justify-center shadow-lg shadow-rose-500/10'>
          <ShieldAlert className='h-8 w-8' />
        </div>
        <div className='space-y-2'>
          <span className='rounded-full bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 text-[10px] font-bold px-3 py-1 uppercase tracking-wider'>
            Access Denied
          </span>
          <h1 className='text-2xl font-black text-gray-900 dark:text-white tracking-tight'>
            Master Administrator Rights Required
          </h1>
          <p className='text-xs sm:text-sm text-gray-500 dark:text-gray-400 max-w-md mx-auto'>
            The Access Management portal allows delegating and revoking administrative privileges. Only the designated Root Master Administrator ({MASTER_ADMIN_EMAIL}) is permitted to modify administrative access rights.
          </p>
        </div>
        <div className='pt-2'>
          <Link
            href='/admin/dashboard'
            className='inline-flex items-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white px-4 py-2 text-xs font-bold transition-all shadow-md shadow-purple-500/20'
          >
            <ArrowLeft className='h-4 w-4' />
            <span>Return to Admin Dashboard</span>
          </Link>
        </div>
      </div>
    );
  }

  // 1. Fetch current configured admin access records
  const adminRecords = await db.adminPanelAccess
    .findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
            plan: true,
            isAdminPanelUser: true,
            createdAt: true,
          },
        },
        permissions: {
          select: {
            id: true,
            module: true,
            action: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })
    .catch(() => []);

  // 2. Fetch eligible non-admin users that can be granted access
  const existingAdminUserIds = adminRecords.map((r) => r.userId);
  const eligibleUsers = await db.user
    .findMany({
      where: {
        id: { notIn: existingAdminUserIds },
        email: { not: MASTER_ADMIN_EMAIL },
      },
      take: 50,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        avatar: true,
        plan: true,
        createdAt: true,
      },
    })
    .catch(() => []);

  return (
    <AdminAccessManager
      masterAdminEmail={MASTER_ADMIN_EMAIL}
      initialAdminUsers={adminRecords as any}
      initialEligibleUsers={eligibleUsers as any}
      availableModules={ALL_ADMIN_MODULES}
      availableActions={ALL_ADMIN_ACTIONS}
    />
  );
}
