import React from 'react';
import type { Metadata } from 'next';
import { DemoEmergencyPage } from '@/demo/components/emergency/DemoEmergencyPage';

export const metadata: Metadata = {
  title: 'Emergency Fund (Demo) | DhanAI',
  description: 'Liquid cash reserves, monthly emergency allocations, and milestone tracking.',
};

export default function Page() {
  return <DemoEmergencyPage />;
}
