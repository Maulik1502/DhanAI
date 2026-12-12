'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  TrendingUp,
  TrendingDown,
  Landmark,
  Menu,
  KeyRound,
  ShieldCheck,
  Bell,
  LogOut,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';

const userMobileNavItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/income', label: 'Income', icon: TrendingUp },
  { href: '/expenses', label: 'Expenses', icon: TrendingDown },
  { href: '/wealth', label: 'Networth', icon: Landmark },
];

const adminMobileNavItems = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/access', label: 'Access', icon: KeyRound },
  { href: '/admin/insurance', label: 'Insurance', icon: ShieldCheck },
  { href: '/admin/alerts', label: 'Alerts', icon: Bell },
];

export function BottomNav() {
  const pathname = usePathname();
  const { setSidebarOpen, setAdminMode } = useAppStore();

  const isAdminPath = pathname?.startsWith('/admin');

  const handleExitAdmin = async () => {
    setAdminMode(false);
    try {
      await fetch('/api/admin/logout', { method: 'POST' });
    } catch {}
    window.location.href = '/dashboard';
  };

  return (
    <nav
      aria-label='Mobile Navigation'
      className={`fixed bottom-0 left-0 z-40 w-full border-t lg:hidden px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom,0px))] shadow-[0_-4px_20px_rgba(15,23,42,0.06)] dark:shadow-[0_-4px_20px_rgba(0,0,0,0.4)] backdrop-blur-xl transition-colors ${
        isAdminPath
          ? 'border-purple-900/60 bg-slate-900/95 text-white'
          : 'border-slate-200/90 bg-white/95 text-slate-900 dark:border-slate-800/90 dark:bg-[#0B0F19]/95'
      }`}
    >
      <div className='mx-auto max-w-md flex items-center justify-around'>
        {isAdminPath ? (
          /* Admin Mobile Navigation Items */
          <>
            {adminMobileNavItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href ||
                (item.href !== '/admin/dashboard' && pathname?.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex flex-col items-center justify-center gap-0.5 min-h-[50px] min-w-[56px] px-2 rounded-xl transition-[transform,color] duration-150 active:scale-95 ${
                    isActive
                      ? 'text-purple-400 font-semibold'
                      : 'text-slate-400 hover:text-white font-medium'
                  }`}
                >
                  <div className={`px-3 py-1 rounded-full transition-colors ${isActive ? 'bg-purple-500/20' : ''}`}>
                    <Icon className='h-[18px] w-[18px]' strokeWidth={isActive ? 2 : 1.75} />
                  </div>
                  <span className='text-[10px] leading-none'>{item.label}</span>
                </Link>
              );
            })}

            {/* Mobile Exit Admin Button */}
            <button
              type='button'
              onClick={handleExitAdmin}
              className='flex flex-col items-center justify-center gap-0.5 min-h-[50px] min-w-[56px] px-2 rounded-xl text-rose-400 hover:text-rose-300 font-semibold transition-[transform,color] duration-150 active:scale-95'
              title='Exit & Lock Admin Session'
            >
              <div className='px-3 py-1 rounded-full'>
                <LogOut className='h-[18px] w-[18px] text-rose-400' strokeWidth={1.75} />
              </div>
              <span className='text-[10px] leading-none'>Exit</span>
            </button>
          </>
        ) : (
          /* User Mobile Navigation Items */
          <>
            {userMobileNavItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href ||
                (item.href !== '/dashboard' && pathname?.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex flex-col items-center justify-center gap-0.5 min-h-[50px] min-w-[56px] px-2 rounded-xl transition-[transform,color] duration-150 active:scale-95 ${
                    isActive
                      ? 'text-blue-600 dark:text-blue-400 font-semibold'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white font-medium'
                  }`}
                >
                  <div
                    className={`px-3 py-1 rounded-full transition-colors ${
                      isActive ? 'bg-blue-50 dark:bg-blue-950/70' : ''
                    }`}
                  >
                    <Icon className='h-[18px] w-[18px]' strokeWidth={isActive ? 2 : 1.75} />
                  </div>
                  <span className='text-[10px] leading-none'>{item.label}</span>
                </Link>
              );
            })}

            <button
              type='button'
              onClick={() => setSidebarOpen(true)}
              className='flex flex-col items-center justify-center gap-0.5 min-h-[50px] min-w-[56px] px-2 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white font-medium transition-[transform,color] duration-150 active:scale-95'
            >
              <div className='px-3 py-1 rounded-full'>
                <Menu className='h-[18px] w-[18px]' strokeWidth={1.75} />
              </div>
              <span className='text-[10px] leading-none'>More</span>
            </button>
          </>
        )}
      </div>
    </nav>
  );
}
