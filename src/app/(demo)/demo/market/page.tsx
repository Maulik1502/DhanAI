import React from 'react';
import type { Metadata } from 'next';
import { getOrRefreshMarketSnapshot } from '@/lib/market/market-service';
import { MarketView } from '@/components/market/market-view';

export const metadata: Metadata = {
  title: 'Market & News (Demo) | DhanAI',
  description: 'Global benchmark indices, mutual fund NAVs, fixed deposit yields, and financial news.',
};

export default async function Page() {
  const snapshot = await getOrRefreshMarketSnapshot(false);

  return (
    <MarketView
      initialIndices={snapshot.indices}
      initialSession={snapshot.session}
      initialMutualFunds={snapshot.mutualFunds}
      initialStocks={snapshot.stocks}
      initialFixedIncome={snapshot.fixedIncome}
    />
  );
}
