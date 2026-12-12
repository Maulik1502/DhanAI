import React from 'react';
import type { Metadata } from 'next';
import { DemoCorpusPage } from '@/demo/components/corpus/DemoCorpusPage';

export const metadata: Metadata = {
  title: 'Corpus Builder (Demo) | DhanAI',
  description: 'Retirement corpus projections, compound interest trajectory, and FIRE planning.',
};

export default function Page() {
  return <DemoCorpusPage />;
}
