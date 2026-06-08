import { groupFuturesByMarketName, groupFuturesBySection, type FutureMarket } from "@/lib/site-data";

type FutureMarketTableProps = {
  markets: FutureMarket[];
  emptyLabel: string;
};

export function FutureMarketTable({ markets, emptyLabel }: FutureMarketTableProps) {
  if (markets.length === 0) {
    return <div className="empty-panel">{emptyLabel}</div>;
  }

  const sections = groupFuturesBySection(markets);

  return (
    <div className="future-market-stack">
      {sections.map((section) => (
        <section className="future-market-section" key={section.title}>
          <div className="section-header minor">
            <h2>{section.title}</h2>
            <span>{section.items.length} rows</span>
          </div>
          {groupFuturesByMarketName(section.items).map((group) => (
            <section className="future-market-card" key={`${section.title}-${group.marketName}`}>
              <header className="future-market-header">
                <h3>{group.marketName}</h3>
                <span>{group.items.length} prices</span>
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
        </section>
      ))}
    </div>
  );
}
