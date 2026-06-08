import Link from "next/link";

import { formatEtTime, formatUpdatedLabel, type MatchRecord } from "@/lib/site-data";
import { OddsStrip } from "@/components/odds-strip";

type MatchCardProps = {
  match: MatchRecord;
};

export function MatchCard({ match }: MatchCardProps) {
  return (
    <article className="match-card">
      <div className="match-card-top">
        <div>
          <span className="kicker">{formatEtTime(match)}</span>
          <h3 className="match-title">
            <Link href={`/teams/${match.home_team.slug}`}>{match.home_team.display_name}</Link>
            <span className="match-title-separator">vs</span>
            <Link href={`/teams/${match.away_team.slug}`}>{match.away_team.display_name}</Link>
          </h3>
        </div>
        <div className="match-meta-right">
          {match.group_code ? (
            <Link className="group-pill" href={`/groups/${match.group_code.toLowerCase()}`}>
              {match.group_label}
            </Link>
          ) : (
            <span className="group-pill knockout">{match.stage}</span>
          )}
        </div>
      </div>

      <div className="match-subline">
        <span>{match.stage}</span>
        <span>{match.venue_stadium}</span>
        <span>
          {match.venue_city}, {match.venue_country}
        </span>
      </div>

      <OddsStrip odds={match.odds} />

      <div className="match-footer">
        <span>Updated {formatUpdatedLabel(match.odds_last_updated_utc)}</span>
        <Link className="detail-link" href={`/matches/${match.match_id}`}>
          Open match
        </Link>
      </div>
    </article>
  );
}
