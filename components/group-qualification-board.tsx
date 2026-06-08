import Link from "next/link";

import { bestDecimalOdds, type GroupRecord, type TeamRecord } from "@/lib/site-data";

type GroupQualificationBoardProps = {
  group: GroupRecord;
  teams: TeamRecord[];
};

function normalizeLabel(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[^\x00-\x7F]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function exactTeamMarket(team: TeamRecord, marketName: string) {
  const acceptableSelections = new Set([
    normalizeLabel(team.team_name),
    normalizeLabel(team.display_name),
    normalizeLabel(team.team_name.replace("United States", "USA")),
    normalizeLabel(team.team_name.replace("Turkiye", "Türkiye")),
  ]);

  return team.related_futures.filter(
    (market) =>
      market.market_name === marketName &&
      acceptableSelections.has(normalizeLabel(market.selection_name)),
  );
}

function renderOdds(value: number | null) {
  return value ? value.toFixed(2) : "—";
}

export function GroupQualificationBoard({ group, teams }: GroupQualificationBoardProps) {
  const rows = group.teams
    .map((groupTeam) => {
      const team = teams.find((candidate) => candidate.team_slug === groupTeam.slug);
      if (!team) {
        return null;
      }

      const groupWinnerOdds = bestDecimalOdds(exactTeamMarket(team, `${group.group_label} Winner`));
      const reachR16Odds = bestDecimalOdds(exactTeamMarket(team, "To Reach Round of 16"));
      const tournamentWinnerOdds = bestDecimalOdds(exactTeamMarket(team, "Tournament Winner"));

      return {
        team,
        groupWinnerOdds,
        reachR16Odds,
        tournamentWinnerOdds,
      };
    })
    .filter((row): row is NonNullable<typeof row> => row !== null)
    .sort((left, right) => {
      const leftValue = left.groupWinnerOdds ?? Number.POSITIVE_INFINITY;
      const rightValue = right.groupWinnerOdds ?? Number.POSITIVE_INFINITY;
      return leftValue - rightValue;
    });

  return (
    <section className="side-panel wide">
      <div className="side-panel-header">
        <h2>Qualification Tracker</h2>
        <span>Pre-tournament market read</span>
      </div>
      <div className="qualification-table">
        <div className="qualification-row qualification-head">
          <span>Team</span>
          <span>Win Group</span>
          <span>Reach R16</span>
          <span>Win Cup</span>
        </div>
        {rows.map((row) => (
          <div className="qualification-row" key={row.team.team_slug}>
            <span>
              <Link href={`/teams/${row.team.team_slug}`}>{row.team.display_name}</Link>
            </span>
            <strong>{renderOdds(row.groupWinnerOdds)}</strong>
            <strong>{renderOdds(row.reachR16Odds)}</strong>
            <strong>{renderOdds(row.tournamentWinnerOdds)}</strong>
          </div>
        ))}
      </div>
      <p className="qualification-note">
        The first two teams in {group.group_label} qualify automatically. Third place can still advance as one of the
        best eight third-placed teams across all twelve groups. FanDuel's currently posted round-progression market
        here is <code>To Reach Round of 16</code>, not a direct <code>To Reach Round of 32</code> price.
      </p>
    </section>
  );
}
