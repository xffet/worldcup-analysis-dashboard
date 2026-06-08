import Link from "next/link";
import { notFound } from "next/navigation";

import { GroupQualificationBoard } from "@/components/group-qualification-board";
import { FutureMarketTable } from "@/components/future-market-table";
import { MatchCard } from "@/components/match-card";
import { QuickJump } from "@/components/quick-jump";
import { getGroupByCode, getGroups, getMatches, getTeams } from "@/lib/site-data";

type GroupPageProps = {
  params: Promise<{
    groupCode: string;
  }>;
};

export default async function GroupPage({ params }: GroupPageProps) {
  const { groupCode } = await params;
  const [group, matches, teams, groups] = await Promise.all([getGroupByCode(groupCode), getMatches(), getTeams(), getGroups()]);
  if (!group) {
    notFound();
  }

  const groupMatches = matches.filter((match) => match.group_code.toLowerCase() === group.group_code.toLowerCase());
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
          <span className="eyebrow">Group Board</span>
          <h1>{group.group_label}</h1>
          <p>{group.teams.map((team) => team.display_name).join(" • ")}</p>
        </div>
        <div className="hero-stats single-column">
          <div className="stat-card">
            <span>Group Matches</span>
            <strong>{group.match_ids.length}</strong>
          </div>
          <div className="stat-card">
            <span>Related Futures</span>
            <strong>{group.related_futures.length}</strong>
          </div>
        </div>
      </section>
      <QuickJump items={quickJumpItems} title="Jump Anywhere" />

      <div className="content-grid team-grid">
        <section className="fixture-column">
          <div className="section-header">
            <h2>Fixtures</h2>
            <span>{groupMatches.length} games</span>
          </div>
          <div className="match-stack">
            {groupMatches.map((match) => (
              <MatchCard key={match.match_id} match={match} />
            ))}
          </div>
        </section>

        <aside className="side-column">
          <GroupQualificationBoard group={group} teams={teams} />

          <section className="side-panel">
            <div className="side-panel-header">
              <h2>Qualification Context</h2>
            </div>
            <div className="mini-stat-list">
              <div className="mini-stat">
                <span>Automatic spots</span>
                <strong>Top 2 go straight to the Round of 32</strong>
              </div>
              <div className="mini-stat">
                <span>Third place route</span>
                <strong>Best 8 third-place teams also advance</strong>
              </div>
            </div>
          </section>

          <section className="side-panel">
            <div className="side-panel-header">
              <h2>Teams</h2>
            </div>
            <div className="link-cloud">
              {group.teams.map((team) => (
                <Link href={`/teams/${team.slug}`} key={team.slug}>
                  {team.display_name}
                </Link>
              ))}
            </div>
          </section>

          <section className="side-panel wide">
            <div className="side-panel-header">
              <h2>Group Odds</h2>
              <span>{group.related_futures.length}</span>
            </div>
            <FutureMarketTable markets={group.related_futures} emptyLabel="No group-linked odds found." />
          </section>
        </aside>
      </div>
    </main>
  );
}
