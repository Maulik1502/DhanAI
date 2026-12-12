'use client';

import React from 'react';
import { IncomeView } from '@/components/finances/income-view';
import { demoIncomes } from '@/demo/data/finances';

export function DemoIncomePage() {
  return <IncomeView initialIncomes={demoIncomes} />;
}
