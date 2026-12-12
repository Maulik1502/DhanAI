import React from 'react';
import type { Metadata } from 'next';
import { DemoFinancesPage } from '@/demo/components/finances/DemoFinancesPage';

export const metadata: Metadata = {
  title: 'Finances & P&L (Demo) | DhanAI',
  description: 'Cashflow overview, savings rate ratio, and automated standing deductions.',
};

export default function Page() {
  return <DemoFinancesPage />;
}
