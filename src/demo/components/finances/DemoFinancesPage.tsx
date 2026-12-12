'use client';

import React from 'react';
import { FinancesManagerView } from '@/components/finances/finances-manager-view';
import { demoIncomes, demoExpenses } from '@/demo/data/finances';

export function DemoFinancesPage() {
  return (
    <FinancesManagerView
      initialIncomes={demoIncomes}
      initialExpenses={demoExpenses}
    />
  );
}
