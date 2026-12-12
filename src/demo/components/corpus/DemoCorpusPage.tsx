'use client';

import React from 'react';
import { CorpusView } from '@/components/corpus/corpus-view';
import { demoCorpus } from '@/demo/data/corpus';
import { demoUser } from '@/demo/data/user';
import { calcCorpusProjections, CORPUS_RETURNS } from '@/lib/calculators';

export function DemoCorpusPage() {
  const riskLevel = demoUser.riskLevel || 'MODERATE';
  const allocation =
    CORPUS_RETURNS[riskLevel] || { equity: 0.5, debt: 0.4, gold: 0.1, expectedReturn: 11 };
  const projections = calcCorpusProjections(
    demoCorpus.monthlyInvestment,
    demoCorpus.currentValue,
    allocation.expectedReturn
  );

  return (
    <CorpusView
      corpus={{
        currentValue: demoCorpus.currentValue,
        monthlyInvestment: demoCorpus.monthlyInvestment,
        targetAmount: demoCorpus.targetAmount,
        expectedReturn: allocation.expectedReturn,
      }}
      projections={projections as any}
      allocation={allocation}
      riskLevel={riskLevel}
    />
  );
}
