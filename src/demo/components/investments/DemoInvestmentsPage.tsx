'use client';

import React from 'react';
import { InvestmentsView } from '@/components/investments/investments-view';
import { demoInvestments } from '@/demo/data/investments';
import { demoGoals } from '@/demo/data/goals';

export function DemoInvestmentsPage() {
  const mappedGoals = demoGoals.map((g) => ({
    id: g.id,
    name: g.name,
    emoji: g.emoji,
  }));

  return (
    <InvestmentsView
      initialInvestments={demoInvestments as any[]}
      goals={mappedGoals}
    />
  );
}
