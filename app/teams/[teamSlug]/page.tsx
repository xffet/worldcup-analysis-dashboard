import Link from "next/link";
import { notFound } from "next/navigation";

import { FutureMarketTable } from "@/components/future-market-table";
import { MatchCard } from "@/components/match-card";
import { QuickJump } from "@/components/quick-jump";
import { getGroupByCode, getGroups, getMatches, getTeamBySlug, getTeams } from "@/lib/site-data";

type TeamPageProps = {
  params: Promise<{
    teamSlug: string;
  }>;
};

export default async function TeamPage({ params }: TeamPageProps) {
  const { teamSlug } = await params;
  const [team, matches, teams, groups] = await Promise.all([getTeamBySlug(teamSlug), getMatches(), getTeams(), getGroups()]);
  if (!team) {
    notFound();
  }

  const teamMatches = matches.filter(
    (match) => match.home_team.slug === team.team_slug || match.away_team.slug === team.team_slug,
  );
  const group = await getGroupByCode(team.group_code);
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
      <section className="hero-panel compact">
        <div>
          <Link className="back-link" href="/">
            Back to Fixture
          </Link>
          <span className="eyebrow">Team Board</span>
          <h1>{team.display_name}</h1>
          <p>
            Group {team.group_code} • {team.confederation} • {team.related_futures.length} related odds rows
          </p>
        </div>
        <div className="hero-stats single-column">
          <div className="stat-card">
            <span>Matches</span>
            <strong>{team.match_ids.length}</strong>
          </div>
          <div className="stat-card">
            <span>Group</span>
            <strong>{team.group_label}</strong>
          </div>
        </div>
      </section>
      <QuickJump items={quickJumpItems} title="Jump Anywhere" />

      <div className="content-grid team-grid">
        <section className="fixture-column">
          <div className="section-header">
            <h2>Matches</h2>
            <span>{teamMatches.length} fixtures</span>
          </div>
          <div className="match-stack">
            {teamMatches.map((match) => (
              <MatchCard key={match.match_id} match={match} />
            ))}
          </div>
        </section>

        <aside className="side-column">
          <section className="side-panel">
            <div className="side-panel-header">
              <h2>At A Glance</h2>
            </div>
            <div className="mini-stat-list">
              <div className="mini-stat">
                <span>Next match</span>
                <strong>{teamMatches[0] ? `${teamMatches[0].home_team.display_name} vs ${teamMatches[0].away_team.display_name}` : "—"}</strong>
              </div>
              <div className="mini-stat">
                <span>Fixture coverage</span>
                <strong>{teamMatches.filter((match) => match.odds).length} of {teamMatches.length} matches priced</strong>
              </div>
            </div>
          </section>

          {group ? (
            <section className="side-panel">
              <div className="side-panel-header">
                <h2>{group.group_label}</h2>
                <Link href={`/groups/${group.group_code.toLowerCase()}`}>Open group</Link>
              </div>
              <div className="link-cloud">
                {group.teams.map((groupTeam) => (
                  <Link href={`/teams/${groupTeam.slug}`} key={groupTeam.slug}>
                    {groupTeam.display_name}
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          <section className="side-panel wide">
            <div className="side-panel-header">
              <h2>Related Odds</h2>
              <span>{team.related_futures.length}</span>
            </div>
            <FutureMarketTable markets={team.related_futures} emptyLabel="No related odds found for this team." />
          </section>
        </aside>
      </div>
    </main>
  );
}
