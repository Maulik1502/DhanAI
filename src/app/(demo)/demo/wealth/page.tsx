import React from 'react';
import type { Metadata } from 'next';
import { DemoWealthPage } from '@/demo/components/wealth/DemoWealthPage';

export const metadata: Metadata = {
  title: 'Banks & Networth (Demo) | DhanAI',
  description: 'Operating balances, idle cash sweep alerts, and consolidated liquid holdings.',
};

export default function Page() {
  return <DemoWealthPage />;
}
