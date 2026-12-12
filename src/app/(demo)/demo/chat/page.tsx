import React from 'react';
import type { Metadata } from 'next';
import { DemoChatPage } from '@/demo/components/chat/DemoChatPage';

export const metadata: Metadata = {
  title: 'AI Copilot Advisor (Demo) | DhanAI',
  description: 'Interactive demo AI financial copilot with simulated portfolio reasoning.',
};

export default function Page() {
  return <DemoChatPage />;
}
