'use client';

import React from 'react';
import { EmergencyView } from '@/components/emergency/emergency-view';
import { demoEmergencyFund } from '@/demo/data/emergency';
import { demoExpenses } from '@/demo/data/finances';
import { demoUser } from '@/demo/data/user';
import { calcEmergencyFund, toMonthly } from '@/lib/calculators';

export function DemoEmergencyPage() {
  const monthlyExpenses = demoExpenses.reduce(
    (sum, item) => sum + toMonthly(item.amount, item.frequency),
    0
  );
  const recommendation = calcEmergencyFund(monthlyExpenses, demoUser.occupation || 'SALARY');

  return (
    <EmergencyView
      initialFund={demoEmergencyFund}
      recommendation={recommendation}
      monthlyExpenses={monthlyExpenses}
      deals={[]}
    />
  );
}
