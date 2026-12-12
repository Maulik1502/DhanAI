import React from 'react';
import type { Metadata } from 'next';
import { DemoAlertsPage } from '@/demo/components/alerts/DemoAlertsPage';

export const metadata: Metadata = {
  title: 'Alerts (Demo) | DhanAI',
  description: 'Proactive portfolio monitoring, tax notifications, and risk warnings.',
};

export default function Page() {
  return <DemoAlertsPage />;
}
