import React from 'react';
import type { Metadata } from 'next';
import { DemoInvestmentsPage } from '@/demo/components/investments/DemoInvestmentsPage';

export const metadata: Metadata = {
  title: 'Investment Portfolio (Demo) | DhanAI',
  description: 'Verified multi-asset portfolio, index funds, equities, fixed income, and bullion.',
};

export default function Page() {
  return <DemoInvestmentsPage />;
}
