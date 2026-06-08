import Link from "next/link";

import { FilterBar } from "@/components/filter-bar";
import { MatchCard } from "@/components/match-card";
import { QuickJump } from "@/components/quick-jump";
import {
  formatDateLabel,
  getGroups,
  getMatches,
  getOverview,
  getTeams,
  groupMatchesByDate,
} from "@/lib/site-data";

type HomePageProps = {
  searchParams: Promise<{
    group?: string;
    team?: string;
    stage?: string;
    odds?: string;
  }>;
};

export default async function HomePage({ searchParams }: HomePageProps) {
  const [overview, matches, teams, groups, filters] = await Promise.all([
    getOverview(),
    getMatches(),
    getTeams(),
    getGroups(),
    searchParams,
  ]);

  const filteredMatches = matches.filter((match) => {
    if (filters.group && match.group_code.toLowerCase() !== filters.group.toLowerCase()) {
      return false;
    }
    if (filters.team && match.home_team.slug !== filters.team && match.away_team.slug !== filters.team) {
      return false;
    }
    if (filters.stage && match.stage !== filters.stage) {
      return false;
    }
    if (filters.odds === "posted" && !match.odds) {
      return false;
    }
    return true;
  });

  const groupedMatches = groupMatchesByDate(filteredMatches);
  const stageOptions = [...new Set(matches.map((match) => match.stage))].map((stage) => ({
    value: stage,
    label: stage,
  }));
  const teamOptions = teams.map((team) => ({
    value: team.team_slug,
    label: team.display_name,
  }));
  const groupOptions = groups.map((group) => ({
    value: group.group_code.toLowerCase(),
    label: group.group_label,
  }));
  const quickJumpItems = [
    ...teams.map((team) => ({
      id: `team-${team.team_slug}`,
      label: team.display_name,
      sublabel: `${team.group_label} • ${team.confederation}`,
      href: `/teams/${team.team_slug}`,
      type: "team" as const,
    })),
    ...groups.map((group) => ({
      id: `group-${group.group_code}`,
      label: group.group_label,
      sublabel: group.teams.map((team) => team.display_name).join(" • "),
      href: `/groups/${group.group_code.toLowerCase()}`,
      type: "group" as const,
    })),
    ...matches.map((match) => ({
      id: `match-${match.match_id}`,
      label: `${match.home_team.display_name} vs ${match.away_team.display_name}`,
      sublabel: `${match.match_date} • ${match.stage}${match.group_label ? ` • ${match.group_label}` : ""}`,
      href: `/matches/${match.match_id}`,
      type: "match" as const,
    })),
  ];

  return (
    <main className="page-shell">
      <section className="hero-panel">
        <div>
          <span className="eyebrow">Fixture Board</span>
          <h1>{overview.tournament}</h1>
          <p>
            One screen for the whole tournament: fixture first, then drill into teams and groups when you need context.
          </p>
        </div>
        <div className="hero-stats">
          <div className="stat-card">
            <span>Matches</span>
            <strong>{overview.total_matches}</strong>
          </div>
          <div className="stat-card">
            <span>Posted Match Odds</span>
            <strong>{overview.matches_with_odds}</strong>
          </div>
          <div className="stat-card">
            <span>Future Markets</span>
            <strong>{overview.total_future_markets}</strong>
          </div>
          <div className="stat-card">
            <span>Format</span>
            <strong>
              {overview.format.group_count} groups / {overview.format.best_third_place_qualifiers} best thirds
            </strong>
          </div>
        </div>
      </section>

      <FilterBar groups={groupOptions} teams={teamOptions} stages={stageOptions} />
      <QuickJump items={quickJumpItems} />

      <div className="content-grid">
        <section className="fixture-column">
          <div className="section-header">
            <h2>Fixture</h2>
            <span>{filteredMatches.length} matches in view</span>
          </div>
          {groupedMatches.map((bucket) => (
            <div className="date-bucket" key={bucket.date}>
              <div className="date-bucket-header">
                <h2>{formatDateLabel(bucket.date)}</h2>
                <span>{bucket.matches.length} matches</span>
              </div>
              <div className="match-stack">
                {bucket.matches.map((match) => (
                  <MatchCard key={match.match_id} match={match} />
                ))}
              </div>
            </div>
          ))}
        </section>

        <aside className="side-column">
          <section className="side-panel">
            <div className="side-panel-header">
              <h2>Quick Jumps</h2>
            </div>
            <div className="pill-row">
              <Link className="toolbar-pill active" href="/">
                Reset Filters
              </Link>
              <Link className="toolbar-pill" href="/?odds=posted">
                Only Posted Odds
              </Link>
              <Link className="toolbar-pill" href="/groups/a">
                Open Group A
              </Link>
            </div>
          </section>

          <section className="side-panel">
            <div className="side-panel-header">
              <h2>Quick Teams</h2>
              <span>{teams.length}</span>
            </div>
            <div className="link-cloud">
              {teams.map((team) => (
                <Link href={`/teams/${team.team_slug}`} key={team.team_slug}>
                  {team.display_name}
                </Link>
              ))}
            </div>
          </section>

          <section className="side-panel rules-panel">
            <div className="side-panel-header">
              <h2>Format Snapshot</h2>
            </div>
            <p>
              Top {overview.format.knockout_qualifiers_per_group} in each group plus the best{" "}
              {overview.format.best_third_place_qualifiers} third-place teams reach the Round of 32.
            </p>
            <ul className="rule-list">
              {overview.format.group_tiebreakers.slice(0, 4).map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </main>
  );
}
