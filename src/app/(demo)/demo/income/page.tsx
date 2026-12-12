import React from 'react';
import type { Metadata } from 'next';
import { DemoIncomePage } from '@/demo/components/income/DemoIncomePage';

export const metadata: Metadata = {
  title: 'Income Sources (Demo) | DhanAI',
  description: 'Verified recurring income streams, payroll, advisory fees, and rental yields.',
};

export default function Page() {
  return <DemoIncomePage />;
}
