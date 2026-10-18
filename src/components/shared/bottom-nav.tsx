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
    <div
      className={`fixed bottom-0 left-0 z-40 w-full border-t lg:hidden px-2 py-1.5 shadow-lg backdrop-blur-lg transition-colors ${
        isAdminPath
          ? 'border-purple-900/60 bg-slate-900/95 text-white'
          : 'border-gray-200/80 bg-white/90 text-gray-900 dark:border-gray-800/80 dark:bg-gray-900/90'
      }`}
    >
      <div className='flex items-center justify-around'>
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
                  className={`flex flex-col items-center gap-1 py-1 px-2.5 rounded-xl transition-all ${
                    isActive
                      ? 'text-purple-400 font-bold'
                      : 'text-gray-400 hover:text-white font-medium'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${isActive ? 'scale-110 text-purple-400' : ''}`} />
                  <span className='text-[10px] tracking-tight'>{item.label}</span>
                </Link>
              );
            })}

            {/* Mobile Exit Admin Button */}
            <button
              onClick={handleExitAdmin}
              className='flex flex-col items-center gap-1 py-1 px-2.5 rounded-xl text-rose-400 hover:text-rose-300 font-bold transition-all'
              title='Exit & Lock Admin Session'
            >
              <LogOut className='h-4 w-4 text-rose-400' />
              <span className='text-[10px] tracking-tight'>Exit</span>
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
                  className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition-all ${
                    isActive
                      ? 'text-blue-600 dark:text-blue-400 font-bold'
                      : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white font-medium'
                  }`}
                >
                  <Icon className={`h-5 w-5 ${isActive ? 'scale-110' : ''}`} />
                  <span className='text-[10px] tracking-tight'>{item.label}</span>
                </Link>
              );
            })}

            <button
              onClick={() => setSidebarOpen(true)}
              className='flex flex-col items-center gap-1 py-1 px-3 rounded-xl text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white font-medium'
            >
              <Menu className='h-5 w-5' />
              <span className='text-[10px] tracking-tight'>More</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
