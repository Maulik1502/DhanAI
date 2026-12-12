import React from 'react';
import type { Metadata } from 'next';
import { DemoGoalDetail } from '@/demo/components/goals/DemoGoalDetail';

interface PageProps {
  params: Promise<{ id: string }>;
}

export const metadata: Metadata = {
  title: 'Goal Details (Demo) | DhanAI',
  description: 'In-depth goal trajectory, instrument allocation, and SIP pacing analysis.',
};

export default async function Page({ params }: PageProps) {
  const resolvedParams = await params;
  return <DemoGoalDetail goalId={resolvedParams.id} />;
}
