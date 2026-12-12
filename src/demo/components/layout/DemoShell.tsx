'use client';

import React, { useState } from 'react';
import { DemoBanner } from './DemoBanner';
import { DemoHeader } from './DemoHeader';
import { DemoSidebar } from './DemoSidebar';
import { DemoBottomNav } from './DemoBottomNav';

interface DemoShellProps {
  children: React.ReactNode;
}

export function DemoShell({ children }: DemoShellProps) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  return (
    <div className='min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col font-sans'>
      {/* 1. Subtle preview banner */}
      <DemoBanner />

      {/* 2. Production-style Header */}
      <DemoHeader onToggleSidebar={() => setMobileSidebarOpen((prev) => !prev)} />

      {/* 3. Main Area: Exact real layout container */}
      <div className='w-full flex-1 flex gap-6 px-3.5 py-4 sm:px-6 sm:py-6 lg:px-8 pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] lg:pb-6'>
        <DemoSidebar
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />
        <main className='min-w-0 flex-1 w-full'>{children}</main>
      </div>

      {/* 4. Mobile Bottom Navigation */}
      <DemoBottomNav onOpenSidebar={() => setMobileSidebarOpen(true)} />
    </div>
  );
}
