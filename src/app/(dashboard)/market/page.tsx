import { getOrRefreshMarketSnapshot } from '@/lib/market/market-service';
import { MarketView } from '@/components/market/market-view';

export default async function MarketPage() {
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
