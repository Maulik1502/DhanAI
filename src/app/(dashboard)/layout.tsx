import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { Header } from '@/components/shared/header';
import { Sidebar } from '@/components/shared/sidebar';
import { BottomNav } from '@/components/shared/bottom-nav';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  if (!user.onboarded) {
    redirect('/onboarding');
  }

  return (
    <div className='min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col'>
      <Header
        userName={user.name || 'User'}
        userInitial={(user.name || 'U').charAt(0)}
        userAvatar={user.avatar}
        isAdmin={user.isAdmin}
        userPlan={user.plan}
      />
      <div className='w-full flex-1 flex gap-6 px-3.5 py-4 sm:px-6 sm:py-6 lg:px-8 pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] lg:pb-6'>
        <Sidebar />
        <main className='min-w-0 flex-1 w-full'>{children}</main>
      </div>
      <BottomNav />
    </div>
  );
}
