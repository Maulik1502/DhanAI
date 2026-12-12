'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  TrendingUp,
  TrendingDown,
  Landmark,
  Receipt,
  ShieldAlert,
  ShieldCheck,
  Target,
  PiggyBank,
  Wallet,
  BarChart3,
  Bell,
  FileText,
  Users,
  Sparkles,
  X,
} from 'lucide-react';

interface DemoSidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

const userNavItems = [
  { href: '/demo/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/demo/income', label: 'Income Sources', icon: TrendingUp },
  { href: '/demo/expenses', label: 'Expenses & EMIs', icon: TrendingDown },
  { href: '/demo/wealth', label: 'Banks & Networth', icon: Landmark },
  { href: '/demo/tax', label: 'Tax Planner', icon: Receipt },
  { href: '/demo/emergency', label: 'Emergency Fund', icon: ShieldAlert },
  { href: '/demo/insurance', label: 'Insurance Protection', icon: ShieldCheck },
  { href: '/demo/goals', label: 'Goals Tracker', icon: Target },
  { href: '/demo/investments', label: 'Investments Portfolio', icon: PiggyBank },
  { href: '/demo/corpus', label: 'Corpus Builder', icon: Wallet },
  { href: '/demo/market', label: 'Market & News', icon: BarChart3 },
  { href: '/demo/alerts', label: 'Alerts', icon: Bell },
  { href: '/demo/reports', label: 'CA Reports', icon: FileText },
  { href: '/demo/profile', label: 'Profile & Settings', icon: Users },
];

export function DemoSidebar({ mobileOpen = false, onCloseMobile }: DemoSidebarProps) {
  const pathname = usePathname();

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-gray-950/40 backdrop-blur-xs transition-opacity lg:hidden ${
          mobileOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onCloseMobile}
      />
      <aside
        className={`fixed left-0 top-0 z-50 h-full w-[82vw] max-w-[300px] border-r px-3 pt-[calc(0.75rem+env(safe-area-inset-top,0px))] pb-[calc(1rem+env(safe-area-inset-bottom,0px))] shadow-2xl backdrop-blur-md transition-transform duration-200 lg:sticky lg:top-20 lg:z-0 lg:h-[calc(100vh-5.5rem)] lg:w-64 lg:max-w-none lg:p-3 lg:shrink-0 lg:rounded-2xl lg:border lg:shadow-xs lg:translate-x-0 flex flex-col justify-between overflow-hidden border-gray-200/80 bg-white/95 dark:border-gray-800/80 dark:bg-gray-900/95 text-gray-900 dark:text-white ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Mobile Close Bar */}
        <div className='mb-2 flex items-center justify-between shrink-0 lg:hidden'>
          <div className='flex items-center gap-2'>
            <div className='flex h-8 w-8 items-center justify-center rounded-lg text-white bg-dhan-gradient'>
              <Sparkles className='h-4 w-4' />
            </div>
            <span className='font-bold text-gray-900 dark:text-white text-sm'>Navigation</span>
          </div>
          <button
            onClick={onCloseMobile}
            className='inline-flex h-8 w-8 items-center justify-center rounded-xl border border-gray-200 text-gray-500 hover:bg-gray-100 dark:border-gray-800 dark:text-gray-400 dark:hover:bg-gray-800'
          >
            <X className='h-4 w-4' />
          </button>
        </div>

        {/* Scrollable Navigation Items */}
        <div className='flex-1 overflow-y-auto space-y-1 pr-1 custom-scrollbar min-h-0'>
          {userNavItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== '/demo/dashboard' && pathname?.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onCloseMobile}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-blue-600 text-white font-semibold shadow-md shadow-blue-500/20'
                    : 'text-gray-700 hover:bg-gray-100/80 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-800/80 dark:hover:text-white'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-white' : 'text-gray-400 dark:text-gray-500'
                  }`}
                />
                <span className='truncate'>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </aside>
    </>
  );
}
