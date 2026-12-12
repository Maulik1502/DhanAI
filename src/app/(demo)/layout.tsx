import React from 'react';
import type { Metadata } from 'next';
import { DemoShell } from '@/demo/components/layout/DemoShell';
import { DemoFetchInterceptor } from '@/demo/components/layout/DemoFetchInterceptor';

export const metadata: Metadata = {
  title: 'Interactive Demo Mode | DhanAI',
  description: 'Experience DhanAI personal finance and AI copilot advisor with simulated static data.',
};

export default function DemoRouteLayout({ children }: { children: React.ReactNode }) {
  return (
    <DemoFetchInterceptor>
      <DemoShell>{children}</DemoShell>
    </DemoFetchInterceptor>
  );
}
