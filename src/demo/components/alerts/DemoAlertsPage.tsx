'use client';

import React from 'react';
import { AlertsView } from '@/components/alerts/alerts-view';
import { demoAlerts } from '@/demo/data/alerts';

export function DemoAlertsPage() {
  const mappedAlerts = demoAlerts.map((a) => ({
    id: a.id,
    type: a.type,
    title: a.title,
    message: a.message,
    read: a.read,
    createdAt: new Date().toISOString(),
  }));

  return <AlertsView initialAlerts={mappedAlerts} />;
}
