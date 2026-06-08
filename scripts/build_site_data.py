from __future__ import annotations

import csv
import json
import sys
import unicodedata
from collections import defaultdict
from datetime import datetime
from pathlib import Path
from typing import Any


ROOT = Path(__file__).resolve().parents[1]
SRC_DIR = ROOT / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

from worldcup_analysis.teams import canonicalize_team_name


REFERENCE_DIR = ROOT / "data" / "reference"
RAW_DIR = ROOT / "data" / "raw"
SITE_DIR = ROOT / "data" / "site"

MATCHES_PATH = REFERENCE_DIR / "world_cup_2026_matches_normalized.csv"
GROUPS_PATH = REFERENCE_DIR / "world_cup_2026_groups_normalized.csv"
CONTEXT_PATH = REFERENCE_DIR / "world_cup_2026_context.json"
ODDS_PATH = RAW_DIR / "fanduel_fifa_world_cup_all_odds.csv"


TEAM_ALIASES = {
    "Bosnia": "Bosnia and Herzegovina",
    "USA": "United States",
    "USMNT": "United States",
    "South Korea": "Korea Republic",
    "Korea Republic": "Korea Republic",
    "Türkiye": "Turkiye",
    "Turkey": "Turkiye",
    "Ivory Coast": "Cote d'Ivoire",
    "IR Iran": "IR Iran",
    "Iran": "IR Iran",
    "Cape Verde": "Cabo Verde",
    "DR Congo": "Congo DR",
}


def read_csv(path: Path) -> list[dict[str, str]]:
    with path.open(newline="", encoding="utf-8") as handle:
        return list(csv.DictReader(handle))


def write_json(path: Path, payload: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")


def slugify(value: str) -> str:
    normalized = unicodedata.normalize("NFKD", value)
    ascii_only = normalized.encode("ascii", "ignore").decode("ascii")
    compact = []
    previous_dash = False

    for char in ascii_only.lower():
        if char.isalnum():
            compact.append(char)
            previous_dash = False
            continue
        if not previous_dash:
            compact.append("-")
            previous_dash = True

    return "".join(compact).strip("-")


def normalize_team_label(value: str) -> str:
    stripped = value.strip()
    if not stripped:
        return stripped
    if stripped in TEAM_ALIASES:
        stripped = TEAM_ALIASES[stripped]
    return canonicalize_team_name(stripped)


def parse_match_event_name(event_name: str) -> tuple[str, str] | None:
    if " v " not in event_name:
        return None
    home, away = event_name.split(" v ", 1)
    return normalize_team_label(home), normalize_team_label(away)


def kickoff_sort_key(match_row: dict[str, str]) -> str:
    return f"{match_row['match_date']}T{match_row['kickoff_time_et']}"


def build_group_lookup(group_rows: list[dict[str, str]]) -> tuple[dict[str, str], dict[str, list[dict[str, str]]]]:
    team_to_group: dict[str, str] = {}
    groups: dict[str, list[dict[str, str]]] = defaultdict(list)

    for row in group_rows:
        team_name = normalize_team_label(row["team"])
        team_to_group[team_name] = row["group"]
        groups[row["group"]].append(
            {
                "name": team_name,
                "display_name": row["team_display"],
                "slug": slugify(team_name),
                "confederation": row["confederation"],
            }
        )

    return team_to_group, dict(groups)


def build_match_records(
    match_rows: list[dict[str, str]],
    team_to_group: dict[str, str],
) -> tuple[list[dict[str, Any]], dict[tuple[str, str], dict[str, Any]], dict[str, dict[str, Any]]]:
    matches: list[dict[str, Any]] = []
    match_by_teams: dict[tuple[str, str], dict[str, Any]] = {}
    match_by_id: dict[str, dict[str, Any]] = {}

    for row in sorted(match_rows, key=kickoff_sort_key):
        home_team = normalize_team_label(row["home_team"])
        away_team = normalize_team_label(row["away_team"])
        match_id = row["match_number"]
        group_code = row["group"] or team_to_group.get(home_team, "")

        record: dict[str, Any] = {
            "match_id": match_id,
            "match_number": int(row["match_number"]),
            "match_date": row["match_date"],
            "kickoff_time_et": row["kickoff_time_et"],
            "timezone": row["timezone"],
            "stage": row["stage"],
            "round_code": row["round_code"],
            "group_code": group_code,
            "group_label": f"Group {group_code}" if group_code else "",
            "match_label": row["match_label"],
            "venue_stadium": row["venue_stadium"],
            "venue_city": row["venue_city"],
            "venue_country": row["venue_country"],
            "source_url": row["source_url"],
            "home_team": {
                "name": home_team,
                "display_name": row["home_team_display"],
                "slug": slugify(home_team),
            },
            "away_team": {
                "name": away_team,
                "display_name": row["away_team_display"],
                "slug": slugify(away_team),
            },
            "odds": None,
            "odds_last_updated_utc": "",
            "all_match_markets": [],
        }
        matches.append(record)
        match_by_teams[(home_team, away_team)] = record
        match_by_id[match_id] = record

    return matches, match_by_teams, match_by_id


def build_market_entry(row: dict[str, str]) -> dict[str, Any]:
    american_odds = row["american_odds"]
    decimal_odds = row["decimal_odds"]
    return {
        "market_id": row["market_id"],
        "market_name": row["market_name"],
        "market_type": row["market_type"],
        "selection_id": row["selection_id"],
        "selection_name": row["selection_name"],
        "selection_handicap": row["selection_handicap"],
        "american_odds": int(float(american_odds)) if american_odds else None,
        "decimal_odds": float(decimal_odds) if decimal_odds else None,
        "competition_id": row["competition_id"],
        "competition_name": row["competition_name"],
        "event_id": row["event_id"],
        "event_name": row["event_name"],
        "event_open_date_utc": row["event_open_date_utc"],
        "market_time_utc": row["market_time_utc"],
        "captured_at_utc": row["captured_at_utc"],
        "market_tabs": [part.strip() for part in row["market_tabs"].split("|") if part.strip()],
        "source_api_url": row["source_api_url"],
        "source_page_url": row["source_page_url"],
    }


def market_bucket(row: dict[str, str]) -> str:
    tabs = {part.strip() for part in row["market_tabs"].split("|") if part.strip()}
    market_name = row["market_name"]
    event_name = row["event_name"]

    if "Games" in tabs and " v " in event_name:
        return "match"
    if market_name.startswith("Group "):
        return "group_future"
    if "Groups" in tabs:
        return "group_future"
    if "Player" in market_name or "Golden Boot" in market_name:
        return "player_future"
    if "USA" in tabs or "USMNT" in market_name:
        return "team_future"
    return "tournament_future"


def attach_match_odds(matches_by_teams: dict[tuple[str, str], dict[str, Any]], odds_rows: list[dict[str, str]]) -> tuple[int, list[dict[str, str]]]:
    unmatched: list[dict[str, str]] = []
    matched_rows = 0
    three_way: dict[str, dict[str, Any]] = {}

    for row in odds_rows:
        if market_bucket(row) != "match":
            continue

        parsed = parse_match_event_name(row["event_name"])
        if not parsed:
            unmatched.append(row)
            continue

        match_record = matches_by_teams.get(parsed)
        if match_record is None:
            unmatched.append(row)
            continue

        market = build_market_entry(row)
        match_record["all_match_markets"].append(market)
        matched_rows += 1

        if row["market_name"] != "Moneyline (3-way)":
            continue

        bundle = three_way.setdefault(
            match_record["match_id"],
            {
                "market": row["market_name"],
                "market_id": row["market_id"],
                "captured_at_utc": row["captured_at_utc"],
                "home": None,
                "draw": None,
                "away": None,
            },
        )

        selection_name = normalize_team_label(row["selection_name"]) if row["selection_name"] != "Draw" else "Draw"
        selection_payload = {
            "selection": row["selection_name"],
            "american_odds": int(float(row["american_odds"])) if row["american_odds"] else None,
            "decimal_odds": float(row["decimal_odds"]) if row["decimal_odds"] else None,
        }

        if selection_name == match_record["home_team"]["name"]:
            bundle["home"] = selection_payload
        elif selection_name == match_record["away_team"]["name"]:
            bundle["away"] = selection_payload
        elif selection_name == "Draw":
            bundle["draw"] = selection_payload

    for match_record in matches_by_teams.values():
        all_markets = match_record["all_match_markets"]
        all_markets.sort(key=lambda item: (item["market_time_utc"], item["market_name"], item["selection_name"]))
        odds = three_way.get(match_record["match_id"])
        if odds:
            match_record["odds"] = odds
            match_record["odds_last_updated_utc"] = odds["captured_at_utc"]

    return matched_rows, unmatched


def related_teams_for_market(row: dict[str, str], known_teams: list[str]) -> list[str]:
    related: set[str] = set()
    selection_team = normalize_team_label(row["selection_name"])
    if selection_team in known_teams:
        related.add(selection_team)

    combined_text = f"{row['market_name']} {row['selection_name']}"
    for team_name in known_teams:
        if team_name in combined_text:
            related.add(team_name)
            continue
        for alias, canonical in TEAM_ALIASES.items():
            if canonical == team_name and alias in combined_text:
                related.add(team_name)

    return sorted(related)


def related_groups_for_market(row: dict[str, str]) -> list[str]:
    related: set[str] = set()
    combined_text = f"{row['market_name']} {row['selection_name']} {row['market_tabs']}"
    for code in "ABCDEFGHIJKL":
        if f"Group {code}" in combined_text:
            related.add(code)
    return sorted(related)


def build_future_markets(
    odds_rows: list[dict[str, str]],
    known_teams: list[str],
) -> tuple[list[dict[str, Any]], dict[str, list[dict[str, Any]]], dict[str, list[dict[str, Any]]]]:
    futures: list[dict[str, Any]] = []
    futures_by_team: dict[str, list[dict[str, Any]]] = defaultdict(list)
    futures_by_group: dict[str, list[dict[str, Any]]] = defaultdict(list)

    for row in odds_rows:
        bucket = market_bucket(row)
        if bucket == "match":
            continue

        market = build_market_entry(row)
        market["market_bucket"] = bucket
        market["team_slugs"] = [slugify(team) for team in related_teams_for_market(row, known_teams)]
        market["group_codes"] = related_groups_for_market(row)
        futures.append(market)

        for team_slug in market["team_slugs"]:
            futures_by_team[team_slug].append(market)
        for group_code in market["group_codes"]:
            futures_by_group[group_code].append(market)

    for collection in (futures,):
        collection.sort(key=lambda item: (item["market_name"], item["selection_name"], item["decimal_odds"] or 0))
    for items in futures_by_team.values():
        items.sort(key=lambda item: (item["market_name"], item["selection_name"]))
    for items in futures_by_group.values():
        items.sort(key=lambda item: (item["market_name"], item["selection_name"]))

    return futures, dict(futures_by_team), dict(futures_by_group)


def build_teams_payload(
    group_lookup: dict[str, list[dict[str, str]]],
    matches: list[dict[str, Any]],
    futures_by_team: dict[str, list[dict[str, Any]]],
) -> list[dict[str, Any]]:
    matches_by_team: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for match in matches:
        matches_by_team[match["home_team"]["slug"]].append(match)
        matches_by_team[match["away_team"]["slug"]].append(match)

    payload: list[dict[str, Any]] = []
    for group_code, teams in group_lookup.items():
        for team in teams:
            team_matches = sorted(matches_by_team[team["slug"]], key=lambda item: (item["match_date"], item["kickoff_time_et"]))
            payload.append(
                {
                    "team_slug": team["slug"],
                    "team_name": team["name"],
                    "display_name": team["display_name"],
                    "group_code": group_code,
                    "group_label": f"Group {group_code}",
                    "confederation": team["confederation"],
                    "next_match_id": team_matches[0]["match_id"] if team_matches else "",
                    "match_ids": [match["match_id"] for match in team_matches],
                    "related_futures": futures_by_team.get(team["slug"], []),
                }
            )

    payload.sort(key=lambda item: item["team_name"])
    return payload


def build_groups_payload(
    group_lookup: dict[str, list[dict[str, str]]],
    matches: list[dict[str, Any]],
    futures_by_group: dict[str, list[dict[str, Any]]],
) -> list[dict[str, Any]]:
    match_ids_by_group: dict[str, list[str]] = defaultdict(list)
    for match in matches:
        if match["group_code"]:
            match_ids_by_group[match["group_code"]].append(match["match_id"])

    payload: list[dict[str, Any]] = []
    for group_code, teams in sorted(group_lookup.items()):
        payload.append(
            {
                "group_code": group_code,
                "group_label": f"Group {group_code}",
                "teams": teams,
                "match_ids": match_ids_by_group.get(group_code, []),
                "related_futures": futures_by_group.get(group_code, []),
            }
        )
    return payload


def build_overview_payload(
    context: dict[str, Any],
    matches: list[dict[str, Any]],
    futures: list[dict[str, Any]],
) -> dict[str, Any]:
    updated_candidates = [match["odds_last_updated_utc"] for match in matches if match["odds_last_updated_utc"]]
    updated_candidates.extend(item["captured_at_utc"] for item in futures if item["captured_at_utc"])
    next_match_id = matches[0]["match_id"] if matches else ""

    return {
        "tournament": context["tournament"],
        "start_date": context["start_date"],
        "end_date": context["end_date"],
        "hosts": context["hosts"],
        "groups": context["groups"],
        "total_matches": context["total_matches"],
        "matches_with_odds": sum(1 for match in matches if match["odds"] is not None),
        "total_future_markets": len({item["market_id"] for item in futures}),
        "last_updated_utc": max(updated_candidates) if updated_candidates else "",
        "next_match_id": next_match_id,
        "format": {
            "group_count": context["group_count"],
            "group_stage_matches": context["group_stage_matches"],
            "knockout_rounds": context["knockout_rounds"],
            "knockout_qualifiers_per_group": context["knockout_qualifiers_per_group"],
            "best_third_place_qualifiers": context["best_third_place_qualifiers"],
            "group_points_rule": context["group_points_rule"],
            "group_tiebreakers": context["group_tiebreakers"],
            "best_third_place_tiebreakers": context["best_third_place_tiebreakers"],
        },
    }


def main() -> None:
    context = json.loads(CONTEXT_PATH.read_text(encoding="utf-8"))
    match_rows = read_csv(MATCHES_PATH)
    group_rows = read_csv(GROUPS_PATH)
    odds_rows = read_csv(ODDS_PATH)

    team_to_group, group_lookup = build_group_lookup(group_rows)
    matches, matches_by_teams, _ = build_match_records(match_rows, team_to_group)
    matched_rows, unmatched_rows = attach_match_odds(matches_by_teams, odds_rows)
    known_teams = [team["name"] for teams in group_lookup.values() for team in teams]
    futures, futures_by_team, futures_by_group = build_future_markets(odds_rows, known_teams)
    teams_payload = build_teams_payload(group_lookup, matches, futures_by_team)
    groups_payload = build_groups_payload(group_lookup, matches, futures_by_group)
    overview_payload = build_overview_payload(context, matches, futures)

    write_json(SITE_DIR / "matches.json", matches)
    write_json(SITE_DIR / "teams.json", teams_payload)
    write_json(SITE_DIR / "groups.json", groups_payload)
    write_json(SITE_DIR / "futures.json", futures)
    write_json(SITE_DIR / "overview.json", overview_payload)

    print(f"Wrote site JSON files to {SITE_DIR}")
    print(f"Matched {matched_rows} match-odds rows to fixtures")
    print(f"Unmatched match-odds rows: {len(unmatched_rows)}")


if __name__ == "__main__":
    main()
