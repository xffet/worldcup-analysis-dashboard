import Link from "next/link";
import { notFound } from "next/navigation";

import { MatchMarketTable } from "@/components/match-market-table";
import { QuickJump } from "@/components/quick-jump";
import {
  formatEtTime,
  formatPercent,
  formatUpdatedLabel,
  getGroups,
  getMatchById,
  getMatches,
  getTeams,
  impliedProbability,
} from "@/lib/site-data";

type MatchPageProps = {
  params: Promise<{
    matchId: string;
  }>;
};

export default async function MatchPage({ params }: MatchPageProps) {
  const { matchId } = await params;
  const [match, matches, teams, groups] = await Promise.all([
    getMatchById(matchId),
    getMatches(),
    getTeams(),
    getGroups(),
  ]);
  if (!match) {
    notFound();
  }

  const quickJumpItems = [
    ...teams.map((entry) => ({
      id: `team-${entry.team_slug}`,
      label: entry.display_name,
      sublabel: `${entry.group_label} • ${entry.confederation}`,
      href: `/teams/${entry.team_slug}`,
      type: "team" as const,
    })),
    ...groups.map((entry) => ({
      id: `group-${entry.group_code}`,
      label: entry.group_label,
      sublabel: entry.teams.map((member) => member.display_name).join(" • "),
      href: `/groups/${entry.group_code.toLowerCase()}`,
      type: "group" as const,
    })),
    ...matches.map((entry) => ({
      id: `match-${entry.match_id}`,
      label: `${entry.home_team.display_name} vs ${entry.away_team.display_name}`,
      sublabel: `${entry.match_date} • ${entry.stage}${entry.group_label ? ` • ${entry.group_label}` : ""}`,
      href: `/matches/${entry.match_id}`,
      type: "match" as const,
    })),
  ];

  const homeImplied = impliedProbability(match.odds?.home?.decimal_odds);
  const drawImplied = impliedProbability(match.odds?.draw?.decimal_odds);
  const awayImplied = impliedProbability(match.odds?.away?.decimal_odds);

  return (
    <main className="page-shell">
      <section className="hero-panel compact">
        <div>
          <Link className="back-link" href="/">
            Back to Fixture
          </Link>
          <span className="eyebrow">Match Board</span>
          <h1>
            {match.home_team.display_name} vs {match.away_team.display_name}
          </h1>
          <p>
            {formatEtTime(match)} • {match.stage}
            {match.group_label ? ` • ${match.group_label}` : ""}
            <br />
            {match.venue_stadium}, {match.venue_city}, {match.venue_country}
          </p>
        </div>
        <div className="hero-stats">
          <div className="stat-card">
            <span>Odds updated</span>
            <strong>{formatUpdatedLabel(match.odds_last_updated_utc)}</strong>
          </div>
          <div className="stat-card">
            <span>Markets</span>
            <strong>{new Set(match.all_match_markets.map((market) => market.market_id)).size}</strong>
          </div>
          <div className="stat-card">
            <span>Home implied</span>
            <strong>{formatPercent(homeImplied)}</strong>
          </div>
          <div className="stat-card">
            <span>Away implied</span>
            <strong>{formatPercent(awayImplied)}</strong>
          </div>
        </div>
      </section>
      <QuickJump items={quickJumpItems} title="Jump Anywhere" />

      <div className="content-grid team-grid">
        <section className="fixture-column">
          <div className="section-header">
            <h2>All Match Markets</h2>
            <span>{match.all_match_markets.length} odds rows</span>
          </div>
          <MatchMarketTable markets={match.all_match_markets} />
        </section>

        <aside className="side-column">
          <section className="side-panel">
            <div className="side-panel-header">
              <h2>Main Price</h2>
            </div>
            <div className="mini-stat-list">
              <div className="mini-stat">
                <span>{match.home_team.display_name}</span>
                <strong>
                  {match.odds?.home?.american_odds !== null && match.odds?.home?.american_odds !== undefined
                    ? `${match.odds.home.american_odds > 0 ? "+" : ""}${match.odds.home.american_odds}`
                    : "—"}
                </strong>
              </div>
              <div className="mini-stat">
                <span>Draw</span>
                <strong>
                  {match.odds?.draw?.american_odds !== null && match.odds?.draw?.american_odds !== undefined
                    ? `${match.odds.draw.american_odds > 0 ? "+" : ""}${match.odds.draw.american_odds}`
                    : "—"}
                </strong>
              </div>
              <div className="mini-stat">
                <span>{match.away_team.display_name}</span>
                <strong>
                  {match.odds?.away?.american_odds !== null && match.odds?.away?.american_odds !== undefined
                    ? `${match.odds.away.american_odds > 0 ? "+" : ""}${match.odds.away.american_odds}`
                    : "—"}
                </strong>
              </div>
            </div>
          </section>

          <section className="side-panel">
            <div className="side-panel-header">
              <h2>Implied Probabilities</h2>
            </div>
            <div className="mini-stat-list">
              <div className="mini-stat">
                <span>{match.home_team.display_name}</span>
                <strong>{formatPercent(homeImplied)}</strong>
              </div>
              <div className="mini-stat">
                <span>Draw</span>
                <strong>{formatPercent(drawImplied)}</strong>
              </div>
              <div className="mini-stat">
                <span>{match.away_team.display_name}</span>
                <strong>{formatPercent(awayImplied)}</strong>
              </div>
            </div>
          </section>

          <section className="side-panel">
            <div className="side-panel-header">
              <h2>Context</h2>
            </div>
            <div className="link-cloud">
              <Link href={`/teams/${match.home_team.slug}`}>{match.home_team.display_name}</Link>
              <Link href={`/teams/${match.away_team.slug}`}>{match.away_team.display_name}</Link>
              {match.group_code ? (
                <Link href={`/groups/${match.group_code.toLowerCase()}`}>{match.group_label}</Link>
              ) : null}
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}
