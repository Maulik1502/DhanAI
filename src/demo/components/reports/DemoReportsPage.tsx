'use client';

import React from 'react';
import { CaReportsView } from '@/components/reports/ca-reports-view';
import { demoUser } from '@/demo/data/user';
import { demoIncomes, demoExpenses } from '@/demo/data/finances';
import { demoInvestments } from '@/demo/data/investments';
import { demoInsurance } from '@/demo/data/insurance';
import { demoTaxProfile } from '@/demo/data/tax';
import { demoBankAccounts } from '@/demo/data/bank-accounts';
import { demoEmergencyFund } from '@/demo/data/emergency';
import { demoCorpus } from '@/demo/data/corpus';
import { demoGoals } from '@/demo/data/goals';

export function DemoReportsPage() {
  return (
    <CaReportsView
      user={demoUser}
      incomes={demoIncomes}
      expenses={demoExpenses}
      investments={demoInvestments}
      insurances={demoInsurance}
      taxProfile={demoTaxProfile}
      bankAccounts={demoBankAccounts}
      emergencyFund={demoEmergencyFund}
      corpus={demoCorpus}
      goals={demoGoals}
    />
  );
}
