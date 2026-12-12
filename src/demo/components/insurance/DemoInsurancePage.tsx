'use client';

import React from 'react';
import { InsuranceProtectionView } from '@/components/insurance/insurance-view';
import { demoInsurance } from '@/demo/data/insurance';
import { demoIncomes, demoExpenses } from '@/demo/data/finances';
import { demoUser } from '@/demo/data/user';
import { recommendInsuranceCoverage, toMonthly } from '@/lib/calculators';

export function DemoInsurancePage() {
  const annualIncome = demoIncomes.reduce(
    (sum, item) => sum + toMonthly(item.amount, item.frequency) * 12,
    0
  );
  const annualExpenses = demoExpenses.reduce(
    (sum, item) => sum + toMonthly(item.amount, item.frequency) * 12,
    0
  );
  const totalEmi = demoExpenses
    .filter((e) => e.isEMI)
    .reduce((sum, item) => sum + toMonthly(item.amount, item.frequency), 0);

  const outstandingLoans = totalEmi * 60;
  const dependentsCount = demoUser.dependents || 2;

  const recommendation = recommendInsuranceCoverage({
    annualIncome: annualIncome || 1824000,
    annualExpenses: annualExpenses || 966000,
    totalOutstandingLoans: outstandingLoans,
    dependentsCount,
    hasParentsDependent: false,
  });

  return (
    <InsuranceProtectionView
      insurance={demoInsurance as any[]}
      insuranceDeals={[]}
      recommendation={recommendation}
      metrics={{
        annualIncome,
        annualExpenses,
        totalEmi,
        dependentsCount,
      }}
    />
  );
}
