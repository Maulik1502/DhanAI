'use client';

import { signIn, useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { getCurrentFinancialYear } from '@/lib/calculators';
import {
  ArrowRight,
  Check,
  Lock,
  Loader2,
  Moon,
  ShieldCheck,
  Sun,
  TrendingUp,
} from 'lucide-react';

const ALLOCATION_STEPS = [
  {
    step: '01',
    title: 'Emergency Reserve',
    meta: '6-month liquid baseline',
    amount: '₹15,000',
    share: '24%',
    barClass: 'bg-teal-600 dark:bg-teal-400',
    width: '24%',
  },
  {
    step: '02',
    title: 'Tax-Saving Allocation',
    meta: '80C + 80D · Old Regime',
    amount: '₹16,500',
    share: '26%',
    barClass: 'bg-emerald-600 dark:bg-emerald-400',
    width: '26%',
  },
  {
    step: '03',
    title: 'Goal-Indexed SIPs',
    meta: 'Equity & Index Core',
    amount: '₹32,000',
    share: '50%',
    barClass: 'bg-blue-600 dark:bg-blue-400',
    width: '50%',
  },
];

export default function LoginPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [loadingState, setLoadingState] = useState<'google' | 'demo' | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    if (session) {
      const isOnboarded = (session.user as any)?.onboarded;
      router.push(isOnboarded ? '/dashboard' : '/onboarding');
    }
  }, [session, router]);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('theme');
      if (
        savedTheme === 'dark' ||
        (!savedTheme && document.documentElement.classList.contains('dark'))
      ) {
        setTheme('dark');
        document.documentElement.classList.add('dark');
      } else {
        setTheme('light');
        document.documentElement.classList.remove('dark');
      }
    } catch {
      if (document.documentElement.classList.contains('dark')) {
        setTheme('dark');
      }
    }
  }, []);

  const toggleTheme = () => {
    if (theme === 'dark') {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
      setTheme('light');
    } else {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
      setTheme('dark');
    }
  };

  const handleGoogleSignIn = async () => {
    setLoadingState('google');
    await signIn('google', { callbackUrl: '/dashboard' });
  };

  const handleDemoSignIn = () => {
    setLoadingState('demo');
    router.push('/demo/dashboard');
  };

  return (
    <div className='min-h-screen w-full bg-[#F8FAFC] dark:bg-[#090D16] text-slate-900 dark:text-slate-100 flex flex-col justify-between relative overflow-x-hidden transition-colors duration-200'>
      {/* Subtle Architectural Ledger Grid */}
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(15,23,42,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(15,23,42,0.035)_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,rgba(248,250,252,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(248,250,252,0.035)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_20%,#000_55%,transparent_100%)]'
      />

      {/* Top Navigation Bar */}
      <header className='relative z-10 w-full pt-[env(safe-area-inset-top,0px)] border-b border-slate-200/80 dark:border-slate-800/80 bg-white/75 dark:bg-[#090D16]/80 backdrop-blur-md'>
        <div className='mx-auto w-full max-w-6xl h-14 sm:h-16 px-4 sm:px-8 flex items-center justify-between'>
          {/* Brand Wordmark */}
          <div className='flex items-center gap-3'>
            <div className='flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xs'>
              <svg width='18' height='18' viewBox='0 0 20 20' fill='none' aria-hidden='true'>
                <rect x='2' y='3' width='16' height='2.5' rx='1' fill='currentColor' />
                <rect x='2' y='8.75' width='11' height='2.5' rx='1' fill='currentColor' opacity='0.6' />
                <rect x='2' y='14.5' width='14' height='2.5' rx='1' fill='#2563EB' />
              </svg>
            </div>
            <div className='flex items-baseline gap-2'>
              <span className='text-[17px] font-semibold tracking-tight text-slate-900 dark:text-white'>
                DhanAI
              </span>
              <span className='hidden sm:inline text-xs font-medium text-slate-400 dark:text-slate-500'>
                Personal Wealth Ledger
              </span>
            </div>
          </div>

          {/* Right Meta + Theme Toggle */}
          <div className='flex items-center gap-3'>
            <div className='hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium text-slate-600 dark:text-slate-300'>
              <ShieldCheck className='h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400' />
              <span className='font-mono tabular-nums'>FY {getCurrentFinancialYear()}</span>
            </div>

            <button
              type='button'
              onClick={toggleTheme}
              className='inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors'
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
              aria-label='Toggle color theme'
            >
              {theme === 'dark' ? (
                <Sun className='h-4 w-4 text-amber-400' />
              ) : (
                <Moon className='h-4 w-4 text-slate-600' />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Hero + Auth Split */}
      <main className='relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-8 py-6 sm:py-10 lg:py-14 flex-1 flex items-center'>
        <div className='w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center'>
          {/* Left Column: Editorial Headline + Live Product Specimen */}
          <div className='lg:col-span-7 space-y-8'>
            <div className='space-y-4'>
              <div className='inline-flex items-center gap-2 text-xs font-medium text-blue-700 dark:text-blue-400'>
                <span className='h-1.5 w-1.5 rounded-full bg-blue-600 dark:bg-blue-400' />
                <span>Built for Indian salaried investors &amp; NRIs</span>
              </div>

              <h1 className='text-3xl sm:text-4xl lg:text-[46px] font-semibold tracking-[-0.025em] leading-[1.1] text-slate-900 dark:text-white'>
                Every rupee ordered, from monthly salary to long-term corpus
              </h1>

              <p className='text-[15px] sm:text-base leading-relaxed text-slate-600 dark:text-slate-400 max-w-xl'>
                Stop guessing where your surplus should go. DhanAI sequences your emergency
                buffer, compares Old vs New tax savings, and sizes goal SIPs in one ledger.
              </p>
            </div>

            {/* Product Specimen Card: Priority Allocation Waterfall */}
            <div className='rounded-2xl bg-white dark:bg-[#111622] border border-slate-200/90 dark:border-slate-800/90 shadow-[0_12px_36px_-12px_rgba(15,23,42,0.08)] dark:shadow-none overflow-hidden'>
              {/* Specimen Header */}
              <div className='px-5 py-4 border-b border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-900/50'>
                <div>
                  <p className='text-xs font-semibold text-slate-900 dark:text-white'>
                    Monthly Priority Waterfall
                  </p>
                  <p className='text-[11px] text-slate-500 dark:text-slate-400'>
                    Automated allocation from ₹1,52,000 net monthly inflow
                  </p>
                </div>

                <div className='flex items-center gap-4'>
                  <div className='text-right'>
                    <span className='block text-[10px] font-medium text-slate-400 dark:text-slate-500'>
                      Monthly surplus
                    </span>
                    <span className='font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums'>
                      ₹63,500
                    </span>
                  </div>
                  <div className='h-7 w-px bg-slate-200 dark:bg-slate-800' />
                  <div className='text-right'>
                    <span className='block text-[10px] font-medium text-slate-400 dark:text-slate-500'>
                      Tax saved (FY)
                    </span>
                    <span className='font-mono text-sm font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums inline-flex items-center gap-1'>
                      <TrendingUp className='h-3.5 w-3.5' />
                      +₹49,500
                    </span>
                  </div>
                </div>
              </div>

              {/* Stacked Allocation Bar */}
              <div className='px-5 pt-4 pb-2'>
                <div className='h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex gap-0.5'>
                  {ALLOCATION_STEPS.map((item) => (
                    <div
                      key={item.step}
                      style={{ width: item.width }}
                      className={`h-full ${item.barClass}`}
                      title={`${item.title}: ${item.share}`}
                    />
                  ))}
                </div>
              </div>

              {/* 3-Step Ledger Rows */}
              <div className='divide-y divide-slate-100 dark:divide-slate-800/70'>
                {ALLOCATION_STEPS.map((row) => (
                  <div
                    key={row.step}
                    className='px-5 py-3.5 flex items-center justify-between gap-4'
                  >
                    <div className='flex items-center gap-3.5 min-w-0'>
                      <span className='font-mono text-xs font-medium text-slate-400 dark:text-slate-500 tabular-nums shrink-0'>
                        {row.step}
                      </span>
                      <span className={`h-2 w-2 rounded-full shrink-0 ${row.barClass}`} />
                      <div className='min-w-0'>
                        <p className='text-[13px] font-medium text-slate-900 dark:text-slate-100 truncate'>
                          {row.title}
                        </p>
                        <p className='text-[11px] text-slate-500 dark:text-slate-400 truncate'>
                          {row.meta}
                        </p>
                      </div>
                    </div>

                    <div className='text-right shrink-0 flex items-center gap-3'>
                      <span className='hidden sm:inline font-mono text-[11px] text-slate-400 dark:text-slate-500 tabular-nums'>
                        {row.share}
                      </span>
                      <span className='font-mono text-[13px] font-semibold text-slate-900 dark:text-white tabular-nums'>
                        {row.amount}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quiet Trust Indicators */}
            <div className='flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500 dark:text-slate-400'>
              <span className='inline-flex items-center gap-1.5'>
                <Check className='h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400' />
                Native ₹ INR &amp; Lakh/Crore formatting
              </span>
              <span className='inline-flex items-center gap-1.5'>
                <Check className='h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400' />
                Old vs New tax regime engine
              </span>
              <span className='inline-flex items-center gap-1.5'>
                <Check className='h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400' />
                CA-ready JSON &amp; PDF statements
              </span>
            </div>
          </div>

          {/* Right Column: Clean Sign-In Card */}
          <div className='lg:col-span-5 w-full max-w-[420px] mx-auto lg:ml-auto'>
            <div className='rounded-2xl bg-white dark:bg-[#111622] border border-slate-200/90 dark:border-slate-800/90 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.12)] dark:shadow-[0_20px_50px_-15px_rgba(0,0,0,0.6)] p-6 sm:p-8 space-y-6'>
              <div className='space-y-1.5'>
                <h2 className='text-xl font-semibold tracking-tight text-slate-900 dark:text-white'>
                  Access your financial workspace
                </h2>
                <p className='text-[13px] text-slate-500 dark:text-slate-400 leading-relaxed'>
                  Sign in with Google to save your portfolio, or inspect the live demo account first.
                </p>
              </div>

              <div className='space-y-3'>
                {/* Primary Google Sign-In */}
                <button
                  type='button'
                  onClick={handleGoogleSignIn}
                  disabled={loadingState !== null}
                  className='w-full h-11 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 font-medium text-sm flex items-center justify-center gap-2.5 shadow-xs transition-[background-color,transform] duration-150 active:scale-[0.99] disabled:opacity-50'
                >
                  {loadingState === 'google' ? (
                    <>
                      <Loader2 className='h-4 w-4 animate-spin' />
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <>
                      <svg className='h-4 w-4 shrink-0' viewBox='0 0 24 24' aria-hidden='true'>
                        <path
                          fill='#4285F4'
                          d='M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z'
                        />
                        <path
                          fill='#34A853'
                          d='M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z'
                        />
                        <path
                          fill='#FBBC05'
                          d='M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z'
                        />
                        <path
                          fill='#EA4335'
                          d='M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z'
                        />
                      </svg>
                      <span>Continue with Google</span>
                    </>
                  )}
                </button>

                {/* Divider */}
                <div className='relative flex items-center justify-center py-1'>
                  <div className='w-full border-t border-slate-200 dark:border-slate-800' />
                  <span className='absolute bg-white dark:bg-[#111622] px-3 text-xs text-slate-400 dark:text-slate-500'>
                    or
                  </span>
                </div>

                {/* Secondary Demo Preview */}
                <button
                  type='button'
                  onClick={handleDemoSignIn}
                  disabled={loadingState !== null}
                  className='w-full h-11 px-4 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 font-medium text-sm flex items-center justify-center gap-2 transition-[background-color,transform] duration-150 active:scale-[0.99] disabled:opacity-50 group'
                >
                  {loadingState === 'demo' ? (
                    <>
                      <Loader2 className='h-4 w-4 animate-spin text-blue-600 dark:text-blue-400' />
                      <span>Opening demo workspace...</span>
                    </>
                  ) : (
                    <>
                      <span>Explore live demo account</span>
                      <ArrowRight className='h-4 w-4 text-slate-400 group-hover:translate-x-0.5 transition-transform' />
                    </>
                  )}
                </button>
              </div>

              {/* Security & Compliance Footer inside Card */}
              <div className='pt-4 border-t border-slate-100 dark:border-slate-800/80 space-y-2'>
                <div className='flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400'>
                  <Lock className='h-3.5 w-3.5 text-slate-400 dark:text-slate-500 shrink-0' />
                  <span>Passwordless OAuth2 with AES-256 encrypted session</span>
                </div>
                <p className='text-[11px] text-slate-400 dark:text-slate-500 leading-relaxed'>
                  No bank credentials stored. Educational planning &amp; tax estimation only.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Bottom Bar */}
      <footer className='relative z-10 pb-[env(safe-area-inset-bottom,0px)] border-t border-slate-200/80 dark:border-slate-800/80 bg-white/50 dark:bg-[#090D16]/60'>
        <div className='mx-auto w-full max-w-6xl px-4 sm:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 text-center sm:text-left'>
          <span>© 2026 DhanAI Platform</span>
          <span>Educational financial intelligence — Not SEBI-regulated investment advice</span>
        </div>
      </footer>
    </div>
  );
}
