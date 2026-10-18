import { getCurrentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { InteractiveOnboarding } from '@/components/onboarding/interactive-onboarding';
import { Sparkles, ShieldCheck } from 'lucide-react';
import { getCurrentFinancialYear } from '@/lib/calculators';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default async function OnboardingPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  // Onboarding is one-time for new users
  if (user.onboarded) redirect('/dashboard');

  return (
    <div className='min-h-screen w-full bg-gray-50 dark:bg-gray-950 flex flex-col justify-between p-3 sm:p-4 md:p-6'>
      {/* Mini Header */}
      <header className='w-full max-w-7xl mx-auto flex items-center justify-between py-2 px-4 shrink-0'>
        <div className='flex items-center gap-2'>
          <div className='flex h-8 w-8 items-center justify-center rounded-lg bg-dhan-gradient text-white shadow-md'>
            <Sparkles className='h-4 w-4' />
          </div>
          <span className='font-bold text-gray-900 dark:text-white text-base'>DhanAI</span>
        </div>
        <div className='flex items-center gap-1.5 text-[11px] font-bold text-emerald-600 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full'>
          <ShieldCheck className='h-3.5 w-3.5' />
          <span>SEBI Aligned • FY {getCurrentFinancialYear()}</span>
        </div>
      </header>

      {/* Main Content */}
      <main className='flex-1 flex items-center justify-center w-full max-w-5xl mx-auto'>
        <InteractiveOnboarding user={user} />
      </main>

      {/* Mini Footer */}
      <footer className='w-full text-center text-[11px] text-gray-400 py-3 border-t border-gray-100 dark:border-gray-800 shrink-0'>
        © 2026 DhanAI Platform. Secure 256-bit SSL encryption.
      </footer>
    </div>
  );
}
