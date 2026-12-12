'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, TrendingUp, TrendingDown, Landmark, Menu } from 'lucide-react';

interface DemoBottomNavProps {
  onOpenSidebar?: () => void;
}

const mobileNavItems = [
  { href: '/demo/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/demo/income', label: 'Income', icon: TrendingUp },
  { href: '/demo/expenses', label: 'Expenses', icon: TrendingDown },
  { href: '/demo/wealth', label: 'Networth', icon: Landmark },
];

export function DemoBottomNav({ onOpenSidebar }: DemoBottomNavProps) {
  const pathname = usePathname();

  return (
    <nav
      aria-label='Mobile Navigation'
      className='fixed bottom-0 left-0 z-40 w-full border-t lg:hidden px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom,0px))] shadow-[0_-4px_20px_rgba(15,23,42,0.06)] dark:shadow-[0_-4px_20px_rgba(0,0,0,0.4)] backdrop-blur-xl transition-colors border-slate-200/90 bg-white/95 text-slate-900 dark:border-slate-800/90 dark:bg-[#0B0F19]/95'
    >
      <div className='mx-auto max-w-md flex items-center justify-around'>
        {mobileNavItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href ||
            (item.href !== '/demo/dashboard' && pathname?.startsWith(item.href));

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

        {/* More / Menu Drawer Toggle */}
        <button
          type='button'
          onClick={onOpenSidebar}
          className='flex flex-col items-center justify-center gap-0.5 min-h-[50px] min-w-[56px] px-2 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white font-medium transition-[transform,color] duration-150 active:scale-95'
        >
          <div className='px-3 py-1 rounded-full'>
            <Menu className='h-[18px] w-[18px]' strokeWidth={1.75} />
          </div>
          <span className='text-[10px] leading-none'>More</span>
        </button>
      </div>
    </nav>
  );
}
