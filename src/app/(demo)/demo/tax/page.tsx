import React from 'react';
import type { Metadata } from 'next';
import { DemoTaxPage } from '@/demo/components/tax/DemoTaxPage';

export const metadata: Metadata = {
  title: 'Tax Optimization (Demo) | DhanAI',
  description: 'Old vs New Tax Regime comparison with ₹49,500 calculated annual tax savings.',
};

export default function Page() {
  return <DemoTaxPage />;
}
