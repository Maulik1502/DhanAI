import { getCurrentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { AdminSchedulerManager } from '@/components/admin/admin-scheduler-manager';
import { ensurePlatformDefaultsSeeded } from '@/lib/admin/seed-platform';

export default async function AdminSchedulerPage() {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) {
    redirect('/dashboard');
  }

  // Ensure default platform tasks exist
  await ensurePlatformDefaultsSeeded();

  const tasks = await db.scheduledTask.findMany({
    orderBy: { createdAt: 'asc' },
    include: {
      history: {
        orderBy: { createdAt: 'desc' },
        take: 5,
      },
    },
  });

  return (
    <div className='pb-8'>
      <AdminSchedulerManager initialTasks={tasks as any} />
    </div>
  );
}
