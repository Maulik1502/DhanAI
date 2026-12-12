'use client';

import React from 'react';
import { TaxView } from '@/components/tax/tax-view';
import { demoIncomes, demoExpenses } from '@/demo/data/finances';
import { demoInvestments } from '@/demo/data/investments';
import { demoInsurance } from '@/demo/data/insurance';
import { demoTaxProfile } from '@/demo/data/tax';
import { demoUser } from '@/demo/data/user';

export function DemoTaxPage() {
  return (
    <TaxView
      incomes={demoIncomes}
      expenses={demoExpenses}
      investments={demoInvestments}
      insurances={demoInsurance}
      taxProfile={demoTaxProfile}
      user={demoUser}
    />
  );
}
