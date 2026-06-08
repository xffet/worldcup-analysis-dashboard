from __future__ import annotations

import csv
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC_DIR = ROOT / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

from worldcup_analysis.config import PROCESSED_DIR, RAW_DIR, REFERENCE_DIR
from worldcup_analysis.tournament import WORLD_CUP_2026


def ensure_dirs() -> None:
    for path in (REFERENCE_DIR, RAW_DIR, PROCESSED_DIR):
        path.mkdir(parents=True, exist_ok=True)


def write_json() -> None:
    output_path = REFERENCE_DIR / "world_cup_2026_context.json"
    output_path.write_text(
        json.dumps(WORLD_CUP_2026.to_dict(), indent=2),
        encoding="utf-8",
    )


def write_csv(path, fieldnames, rows) -> None:
    with path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)


def write_hosts() -> None:
    rows = [
        {"host_country": "United States", "host_city": "Atlanta"},
        {"host_country": "United States", "host_city": "Boston"},
        {"host_country": "United States", "host_city": "Dallas"},
        {"host_country": "United States", "host_city": "Houston"},
        {"host_country": "United States", "host_city": "Kansas City"},
        {"host_country": "United States", "host_city": "Los Angeles"},
        {"host_country": "United States", "host_city": "Miami"},
        {"host_country": "United States", "host_city": "New York New Jersey"},
        {"host_country": "United States", "host_city": "Philadelphia"},
        {"host_country": "United States", "host_city": "San Francisco Bay Area"},
        {"host_country": "United States", "host_city": "Seattle"},
        {"host_country": "Canada", "host_city": "Toronto"},
        {"host_country": "Canada", "host_city": "Vancouver"},
        {"host_country": "Mexico", "host_city": "Guadalajara"},
        {"host_country": "Mexico", "host_city": "Mexico City"},
        {"host_country": "Mexico", "host_city": "Monterrey"},
    ]
    write_csv(
        REFERENCE_DIR / "host_cities.csv",
        ["host_country", "host_city"],
        rows,
    )


def write_templates() -> None:
    write_csv(
        RAW_DIR / "teams_template.csv",
        ["team", "fifa_code", "confederation", "group", "seed_pot"],
        [],
    )
    write_csv(
        RAW_DIR / "matches_template.csv",
        [
            "match_id",
            "match_date",
            "stage",
            "group",
            "home_team",
            "away_team",
            "venue_city",
            "venue_country",
        ],
        [],
    )
    write_csv(
        RAW_DIR / "ratings_template.csv",
        ["team", "rating_source", "rating_value", "rating_date"],
        [],
    )
    write_csv(
        RAW_DIR / "odds_template.csv",
        [
            "match_id",
            "bookmaker",
            "market",
            "selection",
            "decimal_odds",
            "captured_at_utc",
        ],
        [],
    )
    write_csv(
        PROCESSED_DIR / "model_features_template.csv",
        [
            "match_id",
            "home_team",
            "away_team",
            "rating_gap",
            "rest_days_gap",
            "travel_distance_gap_km",
            "implied_home_win_prob",
            "implied_draw_prob",
            "implied_away_win_prob",
        ],
        [],
    )


def main() -> None:
    ensure_dirs()
    write_json()
    write_hosts()
    write_templates()
    print("Wrote tournament reference files and dataset templates.")


if __name__ == "__main__":
    main()
