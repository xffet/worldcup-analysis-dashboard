import { promises as fs } from "node:fs";
import path from "node:path";

export type OddsSelection = {
  selection: string;
  american_odds: number | null;
  decimal_odds: number | null;
};

export type MatchOdds = {
  market: string;
  market_id: string;
  captured_at_utc: string;
  home: OddsSelection | null;
  draw: OddsSelection | null;
  away: OddsSelection | null;
};

export type TeamRef = {
  name: string;
  display_name: string;
  slug: string;
};

export type FutureMarket = {
  market_id: string;
  market_name: string;
  market_type: string;
  selection_id: string;
  selection_name: string;
  selection_handicap: string;
  american_odds: number | null;
  decimal_odds: number | null;
  competition_id: string;
  competition_name: string;
  event_id: string;
  event_name: string;
  event_open_date_utc: string;
  market_time_utc: string;
  captured_at_utc: string;
  market_tabs: string[];
  source_api_url: string;
  source_page_url: string;
  market_bucket: string;
  team_slugs: string[];
  group_codes: string[];
};

export type FutureMarketSection = {
  title: string;
  items: FutureMarket[];
};

export type MatchRecord = {
  match_id: string;
  match_number: number;
  match_date: string;
  kickoff_time_et: string;
  timezone: string;
  stage: string;
  round_code: string;
  group_code: string;
  group_label: string;
  match_label: string;
  venue_stadium: string;
  venue_city: string;
  venue_country: string;
  source_url: string;
  home_team: TeamRef;
  away_team: TeamRef;
  odds: MatchOdds | null;
  odds_last_updated_utc: string;
  all_match_markets: FutureMarket[];
};

export type TeamRecord = {
  team_slug: string;
  team_name: string;
  display_name: string;
  group_code: string;
  group_label: string;
  confederation: string;
  next_match_id: string;
  match_ids: string[];
  related_futures: FutureMarket[];
};

export type GroupTeamRef = TeamRef & {
  confederation: string;
};

export type GroupRecord = {
  group_code: string;
  group_label: string;
  teams: GroupTeamRef[];
  match_ids: string[];
  related_futures: FutureMarket[];
};

export type OverviewRecord = {
  tournament: string;
  start_date: string;
  end_date: string;
  hosts: string[];
  groups: string[];
  total_matches: number;
  matches_with_odds: number;
  total_future_markets: number;
  last_updated_utc: string;
  next_match_id: string;
  format: {
    group_count: number;
    group_stage_matches: number;
    knockout_rounds: string[];
    knockout_qualifiers_per_group: number;
    best_third_place_qualifiers: number;
    group_points_rule: Record<string, number>;
    group_tiebreakers: string[];
    best_third_place_tiebreakers: string[];
  };
};

const SITE_DIR = path.join(process.cwd(), "data", "site");

async function readSiteJson<T>(name: string): Promise<T> {
  const filePath = path.join(SITE_DIR, `${name}.json`);
  const raw = await fs.readFile(filePath, "utf-8");
  return JSON.parse(raw) as T;
}

export async function getOverview(): Promise<OverviewRecord> {
  return readSiteJson<OverviewRecord>("overview");
}

export async function getMatches(): Promise<MatchRecord[]> {
  return readSiteJson<MatchRecord[]>("matches");
}

export async function getTeams(): Promise<TeamRecord[]> {
  return readSiteJson<TeamRecord[]>("teams");
}

export async function getGroups(): Promise<GroupRecord[]> {
  return readSiteJson<GroupRecord[]>("groups");
}

export async function getFutures(): Promise<FutureMarket[]> {
  return readSiteJson<FutureMarket[]>("futures");
}

export async function getMatchById(matchId: string): Promise<MatchRecord | undefined> {
  const matches = await getMatches();
  return matches.find((match) => match.match_id === matchId);
}

export async function getTeamBySlug(teamSlug: string): Promise<TeamRecord | undefined> {
  const teams = await getTeams();
  return teams.find((team) => team.team_slug === teamSlug);
}

export async function getGroupByCode(groupCode: string): Promise<GroupRecord | undefined> {
  const groups = await getGroups();
  return groups.find((group) => group.group_code.toLowerCase() === groupCode.toLowerCase());
}

export function groupMatchesByDate(matches: MatchRecord[]): Array<{ date: string; matches: MatchRecord[] }> {
  const grouped = new Map<string, MatchRecord[]>();

  for (const match of matches) {
    const bucket = grouped.get(match.match_date) ?? [];
    bucket.push(match);
    grouped.set(match.match_date, bucket);
  }

  return [...grouped.entries()].map(([date, dateMatches]) => ({
    date,
    matches: dateMatches,
  }));
}

export function formatDateLabel(value: string): string {
  const date = new Date(`${value}T00:00:00`);
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(date);
}

export function formatEtTime(match: MatchRecord): string {
  return `${match.kickoff_time_et} ${match.timezone}`;
}

export function formatUpdatedLabel(value: string): string {
  if (!value) {
    return "No odds yet";
  }

  const date = new Date(value);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  }).format(date);
}

export function impliedProbability(decimalOdds: number | null | undefined): number | null {
  if (!decimalOdds || decimalOdds <= 0) {
    return null;
  }
  return 1 / decimalOdds;
}

export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined) {
    return "—";
  }
  return `${(value * 100).toFixed(1)}%`;
}

export function bestDecimalOdds(markets: FutureMarket[]): number | null {
  const values = markets
    .map((market) => market.decimal_odds)
    .filter((value): value is number => value !== null && value !== undefined);

  if (values.length === 0) {
    return null;
  }

  return Math.min(...values);
}

export function groupFuturesByMarketName(markets: FutureMarket[]): Array<{ marketName: string; items: FutureMarket[] }> {
  const grouped = new Map<string, FutureMarket[]>();
  for (const market of markets) {
    const bucket = grouped.get(market.market_name) ?? [];
    bucket.push(market);
    grouped.set(market.market_name, bucket);
  }
  return [...grouped.entries()].map(([marketName, items]) => ({
    marketName,
    items,
  }));
}

function sectionTitleForMarket(market: FutureMarket): string {
  const marketName = market.market_name;
  const tabs = new Set(market.market_tabs);

  if (marketName.includes("Group") || market.group_codes.length > 0) {
    return "Group Markets";
  }
  if (
    marketName.includes("Goalscorer") ||
    marketName.includes("Golden Boot") ||
    marketName.includes("Player to Score")
  ) {
    return "Scoring Markets";
  }
  if (
    marketName.includes("To Reach") ||
    marketName.includes("Stage of Elimination") ||
    marketName.includes("Runner Up") ||
    marketName.includes("Tournament Winner")
  ) {
    return "Tournament Path";
  }
  if (tabs.has("USA") || marketName.includes("Top Team") || marketName.includes("Goals Scored") || marketName.includes("Goals Conceded")) {
    return "Team Specials";
  }
  if (tabs.has("Player Futures")) {
    return "Player Futures";
  }
  return "Other Markets";
}

export function groupFuturesBySection(markets: FutureMarket[]): FutureMarketSection[] {
  const grouped = new Map<string, FutureMarket[]>();
  for (const market of markets) {
    const title = sectionTitleForMarket(market);
    const bucket = grouped.get(title) ?? [];
    bucket.push(market);
    grouped.set(title, bucket);
  }

  const orderedTitles = [
    "Tournament Path",
    "Group Markets",
    "Team Specials",
    "Scoring Markets",
    "Player Futures",
    "Other Markets",
  ];

  return orderedTitles
    .map((title) => ({
      title,
      items: grouped.get(title) ?? [],
    }))
    .filter((section) => section.items.length > 0);
}
