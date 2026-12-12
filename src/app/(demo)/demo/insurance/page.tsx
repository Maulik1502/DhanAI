import React from 'react';
import type { Metadata } from 'next';
import { DemoInsurancePage } from '@/demo/components/insurance/DemoInsurancePage';

export const metadata: Metadata = {
  title: 'Insurance Protection (Demo) | DhanAI',
  description: 'AI-driven insurance gap analysis, term adequacy audit, and family healthcare review.',
};

export default function Page() {
  return <DemoInsurancePage />;
}
