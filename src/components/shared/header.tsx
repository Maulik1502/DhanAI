'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Menu,
  Bell,
  LogOut,
  Sparkles,
  ShieldCheck,
  Sun,
  Moon,
  Lock,
} from 'lucide-react';
import { signOut } from 'next-auth/react';
import { useAppStore } from '@/store/useAppStore';
import { useAlerts } from '@/hooks/useAlerts';
import { UserCreditBadge } from './user-credit-badge';
import { getPlanTheme } from '@/lib/theme/plan-themes';

export function Header({
  userName,
  userInitial,
  userAvatar,
  isAdmin,
  userPlan,
}: {
  userName: string;
  userInitial: string;
  userAvatar?: string | null;
  isAdmin?: boolean;
  userPlan?: string | null;
}) {
  const [avatarError, setAvatarError] = useState(false);
  const pathname = usePathname();
  const { data } = useAlerts();
  const unread = data?.unread ?? 0;
  const { setSidebarOpen, setAdminMode } = useAppStore();
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [adminUnread, setAdminUnread] = useState(0);

  const isAdminPath = pathname?.startsWith('/admin');
  const planTheme = getPlanTheme(userPlan);

  useEffect(() => {
    if (!isAdminPath) return;
    let isMounted = true;
    fetch('/api/admin/alerts/count')
      .then((res) => res.json())
      .then((res) => {
        if (isMounted && res.success && typeof res.data?.unread === 'number') {
          setAdminUnread(res.data.unread);
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, [isAdminPath]);

  const activeUnread = isAdminPath ? adminUnread : unread;

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('theme');
      if (savedTheme === 'dark' || (!savedTheme && document.documentElement.classList.contains('dark'))) {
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

  const handleExitAdmin = async () => {
    setAdminMode(false);
    try {
      await fetch('/api/admin/logout', { method: 'POST' });
    } catch {}
    window.location.href = '/dashboard';
  };

  return (
    <header
      className={`sticky top-0 z-30 pt-[env(safe-area-inset-top,0px)] transition-colors ${
        isAdminPath
          ? 'border-b border-purple-900/60 bg-slate-900/95 text-white backdrop-blur-md shadow-md shadow-purple-950/20'
          : 'border-b border-gray-200/80 bg-white/85 text-gray-900 backdrop-blur-md dark:border-gray-800/80 dark:bg-gray-900/85'
      }`}
    >
      <div className='w-full flex h-14 sm:h-16 items-center justify-between px-3.5 sm:px-6 lg:px-8'>
        {/* Left Section: Mobile Menu & Brand */}
        <div className='flex items-center gap-3'>
          <button
            onClick={() => setSidebarOpen(true)}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border lg:hidden transition-colors ${
              isAdminPath
                ? 'border-purple-800/60 bg-slate-800 text-purple-200 hover:bg-slate-700'
                : 'border-gray-200 bg-gray-50/50 text-gray-700 hover:bg-gray-100 dark:border-gray-800 dark:bg-gray-800/50 dark:text-gray-200'
            }`}
            aria-label='Open Menu'
          >
            <Menu className='h-5 w-5' />
          </button>

          {isAdminPath ? (
            /* Dedicated Admin Branding */
            <Link href='/admin/dashboard' className='flex items-center gap-3 group'>
              <div className='flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-purple-600 via-indigo-600 to-purple-800 text-white shadow-md shadow-purple-500/30 group-hover:scale-105 transition-transform'>
                <ShieldCheck className='h-5 w-5' />
              </div>
              <div>
                <div className='flex items-center gap-2'>
                  <span className='font-extrabold text-lg text-white tracking-tight'>DhanAI</span>
                  <span className='rounded-full px-2 py-0.5 text-[9px] font-extrabold bg-purple-950 text-purple-300 border border-purple-700/60'>
                    GOVERNANCE CONSOLE
                  </span>
                </div>
                <p className='text-[11px] text-purple-300/80 hidden sm:block font-medium'>
                  Elevated Security Session
                </p>
              </div>
            </Link>
          ) : (
            /* Standard Consumer Investor Branding */
            <Link href='/dashboard' className='flex items-center gap-3 group'>
              <div className='flex h-10 w-10 items-center justify-center rounded-xl bg-dhan-gradient text-white shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform'>
                <Sparkles className='h-5 w-5' />
              </div>
              <div>
                <div className='flex items-center gap-1.5'>
                  <span className='font-extrabold text-lg text-gray-900 dark:text-white tracking-tight'>DhanAI</span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold shadow-xs transition-colors ${planTheme.headerBadgeClass}`}>
                    {planTheme.shortLabel}
                  </span>
                </div>
                <p className='text-xs text-gray-500 dark:text-gray-400 hidden sm:block'>
                  Intelligent Money Engine
                </p>
              </div>
            </Link>
          )}
        </div>

        {/* Right Section: Theme Toggle, Notifications, Profile, Exit Action */}
        <div className='flex items-center gap-2.5 sm:gap-3'>
          {/* Admin Live Security Badge */}
          {isAdminPath && (
            <div className='hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-purple-950/70 border border-purple-700/60 text-[10px] font-bold text-emerald-300'>
              <Lock className='h-3 w-3 text-emerald-400' />
              <span>MFA VERIFIED</span>
            </div>
          )}

          {/* User Credit Allowance Badge */}
          {!isAdminPath && <UserCreditBadge />}

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border transition-colors ${
              isAdminPath
                ? 'border-purple-800/60 bg-slate-800 text-purple-200 hover:bg-slate-700'
                : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-100 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800'
            }`}
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
          >
            {theme === 'dark' ? <Sun className='h-4 w-4 text-amber-400' /> : <Moon className='h-4 w-4 text-gray-400' />}
          </button>

          {/* Notifications Bell */}
          <Link
            href={isAdminPath ? '/admin/alerts' : '/alerts'}
            className={`relative inline-flex h-9 w-9 items-center justify-center rounded-xl border transition-colors ${
              isAdminPath
                ? 'border-purple-800/60 bg-slate-800 text-purple-200 hover:bg-slate-700 hover:text-white'
                : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50 hover:text-blue-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800'
            }`}
            title={isAdminPath ? 'Security & System Alerts' : 'Notifications'}
          >
            <Bell className='h-4 w-4' />
            {activeUnread > 0 && (
              <span className='absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white shadow-xs ring-2 ring-white dark:ring-gray-900 animate-pulse'>
                {activeUnread > 9 ? '9+' : activeUnread}
              </span>
            )}
          </Link>

          <div
            className={`h-6 w-[1px] hidden sm:block ${
              isAdminPath ? 'bg-purple-800/60' : 'bg-gray-200 dark:bg-gray-800'
            }`}
          />

          {/* Identity Pill */}
          {isAdminPath ? (
            <Link
              href='/admin/access'
              className='flex items-center gap-2.5 group hover:opacity-90 transition-opacity'
              title='Admin Access Management'
            >
              <div className='flex h-9 w-9 items-center justify-center rounded-full font-bold text-white text-sm shadow-xs ring-2 ring-purple-500/30 overflow-hidden bg-purple-600'>
                {userAvatar && !avatarError ? (
                  <img
                    src={userAvatar}
                    alt={userName}
                    className='h-full w-full object-cover'
                    onError={() => setAvatarError(true)}
                    referrerPolicy='no-referrer'
                  />
                ) : (
                  userInitial
                )}
              </div>
              <div className='hidden text-left sm:block'>
                <p className='text-xs font-semibold text-white leading-tight group-hover:text-purple-300 transition-colors'>
                  {userName}
                </p>
                <p className='text-[10px] text-purple-400 font-medium'>
                  Admin Console
                </p>
              </div>
            </Link>
          ) : (
            <Link
              href='/profile'
              className='flex items-center gap-2.5 group hover:opacity-90 transition-opacity'
              title='View Profile & Settings'
            >
              <div className='flex h-9 w-9 items-center justify-center rounded-full font-bold text-white text-sm shadow-xs ring-2 overflow-hidden bg-dhan-gradient ring-blue-500/20'>
                {userAvatar && !avatarError ? (
                  <img
                    src={userAvatar}
                    alt={userName}
                    className='h-full w-full object-cover'
                    onError={() => setAvatarError(true)}
                    referrerPolicy='no-referrer'
                  />
                ) : (
                  userInitial
                )}
              </div>
              <div className='hidden text-left sm:block'>
                <p className='text-xs font-semibold text-gray-900 dark:text-white leading-tight group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors'>
                  {userName}
                </p>
                <p className={`text-[10px] font-semibold transition-colors ${planTheme.accentTextClass}`}>
                  {planTheme.displayName}
                </p>
              </div>
            </Link>
          )}

          {/* Action Exit Button */}
          {isAdminPath ? (
            <button
              onClick={handleExitAdmin}
              className='inline-flex h-9 items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-950/40 px-3 text-xs font-bold text-rose-300 hover:bg-rose-900/60 hover:text-white transition-all'
              title='Exit & Lock Administrative Session'
            >
              <LogOut className='h-3.5 w-3.5' />
              <span className='hidden md:inline'>Exit Admin</span>
            </button>
          ) : (
            <button
              onClick={() => signOut({ callbackUrl: '/login' })}
              className='inline-flex h-9 items-center gap-1.5 rounded-xl border border-gray-200 px-3 text-xs font-medium text-gray-600 hover:border-gray-300 hover:bg-gray-50 hover:text-red-600 dark:border-gray-800 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-red-400 transition-all'
              title='Sign out'
            >
              <LogOut className='h-3.5 w-3.5' />
              <span className='hidden md:inline'>Exit</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
