import React from 'react';
import type { Metadata } from 'next';
import { DemoDashboard } from '@/demo/components/dashboard/DemoDashboard';

export const metadata: Metadata = {
  title: 'Executive Dashboard (Demo) | DhanAI',
  description: 'AI-driven high-level financial overview for demo user Alexander Wright.',
};

export default function DemoDashboardPage() {
  return <DemoDashboard />;
}
