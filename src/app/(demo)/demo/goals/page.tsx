import React from 'react';
import type { Metadata } from 'next';
import { DemoGoalsPage } from '@/demo/components/goals/DemoGoalsPage';

export const metadata: Metadata = {
  title: 'Goals Tracker (Demo) | DhanAI',
  description: 'Track SIP-linked financial goals with automated pacing and gap alerts.',
};

export default function Page() {
  return <DemoGoalsPage />;
}
