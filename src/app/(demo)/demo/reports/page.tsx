import React from 'react';
import type { Metadata } from 'next';
import { DemoReportsPage } from '@/demo/components/reports/DemoReportsPage';

export const metadata: Metadata = {
  title: 'CA Audit Reports (Demo) | DhanAI',
  description: 'Downloadable CA-certified financial statements, tax schedules, and deduction dossiers.',
};

export default function Page() {
  return <DemoReportsPage />;
}
