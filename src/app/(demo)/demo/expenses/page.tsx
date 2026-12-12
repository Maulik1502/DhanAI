import React from 'react';
import type { Metadata } from 'next';
import { DemoExpensesPage } from '@/demo/components/expenses/DemoExpensesPage';

export const metadata: Metadata = {
  title: 'Expenses & EMIs (Demo) | DhanAI',
  description: 'Fixed living expenses, debt servicing, home loan and auto lease commitments.',
};

export default function Page() {
  return <DemoExpensesPage />;
}
