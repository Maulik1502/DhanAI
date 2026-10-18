import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { Header } from '@/components/shared/header';
import { Sidebar } from '@/components/shared/sidebar';
import { BottomNav } from '@/components/shared/bottom-nav';

import { isDemoUser } from '@/lib/demo-data';
import { ensureDemoDataSeeded } from '@/lib/db/seed-demo';
import { Sparkles } from 'lucide-react';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  if (!user.onboarded) {
    redirect('/onboarding');
  }

  const isDemo = isDemoUser(user.id);
  if (isDemo) {
    await ensureDemoDataSeeded(user.id);
  }

  return (
    <div className='min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col'>
      {isDemo && (
        <div className='w-full bg-gradient-to-r from-blue-700 via-indigo-700 to-slate-800 text-white text-xs font-semibold py-2 px-4 shadow-md flex items-center justify-between gap-3 relative z-50 shrink-0 flex-wrap'>
          <div className='flex items-center gap-2'>
            <span className='rounded-md bg-amber-400/20 text-amber-300 border border-amber-400/30 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider'>
              🔒 Read-Only Preview
            </span>
            <span>You are previewing sample investor data. Adding, editing, and deleting records are disabled in Demo Mode.</span>
          </div>
          <a
            href='/register'
            className='rounded-lg bg-white text-gray-900 hover:bg-gray-100 px-3 py-1 text-[11px] font-bold shadow-xs transition-colors shrink-0'
          >
            Create Free Account →
          </a>
        </div>
      )}
      <Header userName={user.name || 'User'} userInitial={(user.name || 'U').charAt(0)} userAvatar={user.avatar} isAdmin={user.isAdmin} />
      <div className='w-full flex-1 flex gap-6 px-4 py-6 sm:px-6 lg:px-8 pb-20 lg:pb-6'>
        <Sidebar />
        <main className='min-w-0 flex-1 w-full'>{children}</main>
      </div>
      <BottomNav />
    </div>
  );
}

