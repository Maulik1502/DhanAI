'use client';

import React from 'react';
import { GoalsView } from '@/components/goals/goals-view';
import { demoGoals } from '@/demo/data/goals';
import { demoUser } from '@/demo/data/user';

export function DemoGoalsPage() {
  return (
    <GoalsView
      initialGoals={demoGoals as any[]}
      userRiskLevel={demoUser.riskLevel}
    />
  );
}
