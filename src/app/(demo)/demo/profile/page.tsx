import React from 'react';
import type { Metadata } from 'next';
import { DemoProfilePage } from '@/demo/components/profile/DemoProfilePage';

export const metadata: Metadata = {
  title: 'Profile & Settings (Demo) | DhanAI',
  description: 'Investor demographics, risk profile parameters, and tax preferences.',
};

export default function Page() {
  return <DemoProfilePage />;
}
