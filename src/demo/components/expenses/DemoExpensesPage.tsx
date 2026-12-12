'use client';

import React from 'react';
import { ExpenseView } from '@/components/finances/expense-view';
import { demoExpenses } from '@/demo/data/finances';

export function DemoExpensesPage() {
  return <ExpenseView initialExpenses={demoExpenses} />;
}
