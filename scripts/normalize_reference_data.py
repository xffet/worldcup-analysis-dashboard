from __future__ import annotations

import csv
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SRC_DIR = ROOT / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

from worldcup_analysis.teams import canonicalize_team_name


REFERENCE_DIR = ROOT / "data" / "reference"
GROUPS_PATH = REFERENCE_DIR / "world_cup_2026_groups.csv"
MATCHES_PATH = REFERENCE_DIR / "world_cup_2026_matches.csv"
NORMALIZED_GROUPS_PATH = REFERENCE_DIR / "world_cup_2026_groups_normalized.csv"
NORMALIZED_MATCHES_PATH = REFERENCE_DIR / "world_cup_2026_matches_normalized.csv"


def read_csv(path: Path) -> list[dict[str, str]]:
    with path.open(newline="", encoding="utf-8") as handle:
        return list(csv.DictReader(handle))


def write_csv(path: Path, fieldnames: list[str], rows: list[dict[str, str]]) -> None:
    with path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)


def normalize_groups() -> list[dict[str, str]]:
    rows = read_csv(GROUPS_PATH)
    normalized = []
    for row in rows:
        out = dict(row)
        out["team_display"] = row["team"]
        out["team"] = canonicalize_team_name(row["team"])
        normalized.append(out)
    return normalized


def normalize_matches() -> list[dict[str, str]]:
    rows = read_csv(MATCHES_PATH)
    normalized = []
    for row in rows:
        out = dict(row)
        out["home_team_display"] = row["home_team"]
        out["away_team_display"] = row["away_team"]
        out["home_team"] = canonicalize_team_name(row["home_team"])
        out["away_team"] = canonicalize_team_name(row["away_team"])
        normalized.append(out)
    return normalized


def main() -> None:
    groups = normalize_groups()
    matches = normalize_matches()

    group_fieldnames = ["group", "team", "team_display", "confederation"]
    match_fieldnames = [
        "match_number",
        "match_date",
        "kickoff_time_et",
        "timezone",
        "stage",
        "round_code",
        "group",
        "match_label",
        "home_team",
        "home_team_display",
        "away_team",
        "away_team_display",
        "venue_stadium",
        "venue_city",
        "venue_country",
        "source_url",
    ]

    write_csv(NORMALIZED_GROUPS_PATH, group_fieldnames, groups)
    write_csv(NORMALIZED_MATCHES_PATH, match_fieldnames, matches)

    print(f"Wrote normalized group file to {NORMALIZED_GROUPS_PATH}")
    print(f"Wrote normalized match file to {NORMALIZED_MATCHES_PATH}")


if __name__ == "__main__":
    main()
