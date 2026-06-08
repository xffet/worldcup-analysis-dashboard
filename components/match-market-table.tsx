import type { FutureMarket } from "@/lib/site-data";

type MatchMarketTableProps = {
  markets: FutureMarket[];
};

function groupByMarket(markets: FutureMarket[]): Array<{ marketId: string; marketName: string; items: FutureMarket[] }> {
  const grouped = new Map<string, { marketId: string; marketName: string; items: FutureMarket[] }>();

  for (const market of markets) {
    const key = `${market.market_id}::${market.market_name}`;
    const existing = grouped.get(key);
    if (existing) {
      existing.items.push(market);
      continue;
    }
    grouped.set(key, {
      marketId: market.market_id,
      marketName: market.market_name,
      items: [market],
    });
  }

  return [...grouped.values()];
}

export function MatchMarketTable({ markets }: MatchMarketTableProps) {
  if (markets.length === 0) {
    return <div className="empty-panel">No detailed markets available for this match yet.</div>;
  }

  const grouped = groupByMarket(markets);

  return (
    <div className="future-market-stack">
      {grouped.map((group) => (
        <section className="future-market-card" key={group.marketId}>
          <header className="future-market-header">
            <h3>{group.marketName}</h3>
            <span>{group.items.length} selections</span>
          </header>
          <div className="future-market-table">
            <div className="future-market-row future-market-head">
              <span>Selection</span>
              <span>American</span>
              <span>Decimal</span>
            </div>
            {group.items.map((item) => (
              <div className="future-market-row" key={`${item.market_id}-${item.selection_id}`}>
                <span>{item.selection_name}</span>
                <strong>{item.american_odds !== null ? `${item.american_odds > 0 ? "+" : ""}${item.american_odds}` : "—"}</strong>
                <span>{item.decimal_odds ? item.decimal_odds.toFixed(2) : "—"}</span>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
