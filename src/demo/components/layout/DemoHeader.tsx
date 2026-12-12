'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Sparkles, Bell, Sun, Moon, Menu } from 'lucide-react';
import { demoUser } from '@/demo/data/user';
import { getPlanTheme } from '@/lib/theme/plan-themes';

interface DemoHeaderProps {
  onToggleSidebar?: () => void;
}

export function DemoHeader({ onToggleSidebar }: DemoHeaderProps) {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const planTheme = getPlanTheme(demoUser.plan);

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

  return (
    <header className='sticky top-0 z-30 pt-[env(safe-area-inset-top,0px)] transition-colors border-b border-gray-200/80 bg-white/85 text-gray-900 backdrop-blur-md dark:border-gray-800/80 dark:bg-gray-900/85'>
      <div className='w-full flex h-14 sm:h-16 items-center justify-between px-3.5 sm:px-6 lg:px-8'>
        {/* Left Section: Mobile Menu & Brand */}
        <div className='flex items-center gap-3'>
          <button
            onClick={onToggleSidebar}
            className='inline-flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-gray-50/50 text-gray-700 hover:bg-gray-100 dark:border-gray-800 dark:bg-gray-800/50 dark:text-gray-200 lg:hidden transition-colors'
            aria-label='Open Menu'
          >
            <Menu className='h-5 w-5' />
          </button>

          {/* Standard Consumer Investor Branding matching real header */}
          <Link href='/demo/dashboard' className='flex items-center gap-3 group'>
            <div className='flex h-10 w-10 items-center justify-center rounded-xl bg-dhan-gradient text-white shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform'>
              <Sparkles className='h-5 w-5' />
            </div>
            <div>
              <div className='flex items-center gap-1.5'>
                <span className='font-extrabold text-lg text-gray-900 dark:text-white tracking-tight'>
                  DhanAI
                </span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold shadow-xs transition-colors ${planTheme.headerBadgeClass}`}>
                  {planTheme.shortLabel}
                </span>
              </div>
              <p className='text-xs text-gray-500 dark:text-gray-400 hidden sm:block'>
                Intelligent Money Engine
              </p>
            </div>
          </Link>
        </div>

        {/* Right Section: Theme Toggle, Notifications, Profile (NO AI Advisor button) */}
        <div className='flex items-center gap-2.5 sm:gap-3'>
          {/* User Credit Allowance Badge matching real header */}
          <div className='hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800/60 text-xs font-semibold text-blue-700 dark:text-blue-300'>
            <span>✨ 50 AI Credits</span>
          </div>

          {/* Theme Toggle matching real header */}
          <button
            onClick={toggleTheme}
            className='inline-flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 hover:bg-gray-100 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800 transition-colors'
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
          >
            {theme === 'dark' ? (
              <Sun className='h-4 w-4 text-amber-400' />
            ) : (
              <Moon className='h-4 w-4 text-gray-400' />
            )}
          </button>

          {/* Notifications Bell matching real header */}
          <Link
            href='/demo/alerts'
            className='relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 hover:text-blue-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800 transition-colors'
            title='Notifications'
          >
            <Bell className='h-4 w-4' />
            <span className='absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white shadow-xs ring-2 ring-white dark:ring-gray-900 animate-pulse'>
              3
            </span>
          </Link>

          <div className='h-6 w-[1px] hidden sm:block bg-gray-200 dark:bg-gray-800' />

          {/* Identity Pill matching real header */}
          <Link
            href='/demo/profile'
            className='flex items-center gap-2.5 group hover:opacity-90 transition-opacity'
            title='View Profile & Settings'
          >
            <div className='flex h-9 w-9 items-center justify-center rounded-full font-bold text-white text-sm shadow-xs ring-2 overflow-hidden bg-dhan-gradient ring-blue-500/20'>
              {demoUser.name.charAt(0)}
            </div>
            <div className='hidden text-left sm:block'>
              <p className='text-xs font-semibold text-gray-900 dark:text-white leading-tight group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors'>
                {demoUser.name}
              </p>
              <p className={`text-[10px] font-semibold transition-colors ${planTheme.accentTextClass}`}>
                {planTheme.displayName}
              </p>
            </div>
          </Link>
        </div>
      </div>
    </header>
  );
}
