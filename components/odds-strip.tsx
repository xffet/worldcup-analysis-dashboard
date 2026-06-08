import type { MatchOdds } from "@/lib/site-data";

type OddsStripProps = {
  odds: MatchOdds | null;
};

function OddsCell({
  label,
  value,
}: {
  label: string;
  value: { selection: string; american_odds: number | null; decimal_odds: number | null } | null;
}) {
  return (
    <div className="odds-cell">
      <span className="odds-label">{label}</span>
      <strong>{value?.american_odds !== null && value?.american_odds !== undefined ? `${value.american_odds > 0 ? "+" : ""}${value.american_odds}` : "—"}</strong>
      <span className="odds-decimal">{value?.decimal_odds ? value.decimal_odds.toFixed(2) : "—"}</span>
    </div>
  );
}

export function OddsStrip({ odds }: OddsStripProps) {
  if (!odds) {
    return <div className="odds-empty">Odds not posted yet</div>;
  }

  return (
    <div className="odds-strip">
      <OddsCell label="Home" value={odds.home} />
      <OddsCell label="Draw" value={odds.draw} />
      <OddsCell label="Away" value={odds.away} />
    </div>
  );
}
