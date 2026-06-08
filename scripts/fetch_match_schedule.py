from __future__ import annotations

import csv
import html
import re
from datetime import datetime
from pathlib import Path
from urllib.request import Request, urlopen


ROOT = Path(__file__).resolve().parents[1]
REFERENCE_DIR = ROOT / "data" / "reference"
OUTPUT_PATH = REFERENCE_DIR / "world_cup_2026_matches.csv"
SOURCE_URL = "https://worldcuphub.io/en/schedule"

CITY_TO_COUNTRY = {
    "Atlanta": "United States",
    "Boston": "United States",
    "Dallas": "United States",
    "Guadalajara": "Mexico",
    "Houston": "United States",
    "Kansas City": "United States",
    "Los Angeles": "United States",
    "Mexico City": "Mexico",
    "Miami": "United States",
    "Monterrey": "Mexico",
    "New York": "United States",
    "Philadelphia": "United States",
    "San Francisco": "United States",
    "Seattle": "United States",
    "Toronto": "Canada",
    "Vancouver": "Canada",
}

ROUND_CODE_TO_STAGE = {
    "R32": "Round of 32",
    "R16": "Round of 16",
    "QF": "Quarter-finals",
    "SF": "Semi-finals",
    "3rd": "Third-place play-off",
    "Final": "Final",
}


def fetch_html(url: str) -> str:
    request = Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urlopen(request, timeout=30) as response:
        return response.read().decode("utf-8", "ignore")


def strip_tags(value: str) -> str:
    without_comments = re.sub(r"<!--.*?-->", "", value, flags=re.S)
    without_tags = re.sub(r"<.*?>", "", without_comments, flags=re.S)
    return html.unescape(without_tags).replace("\xa0", " ").strip()


def parse_date_label(label: str) -> str:
    parsed = datetime.strptime(label, "%A, %B %d, %Y")
    return parsed.strftime("%Y-%m-%d")


def parse_match_cell(cell_html: str) -> tuple[str, str, str, str]:
    match_name_match = re.search(r'font-bold[^>]*>(.*?)</span>', cell_html, re.S)
    stadium_match = re.search(r'font-normal[^>]*>(.*?)</span>', cell_html, re.S)
    match_name = strip_tags(match_name_match.group(1))
    stadium = strip_tags(stadium_match.group(1))

    if " vs " in match_name:
        home_team, away_team = [part.strip() for part in match_name.split(" vs ", 1)]
    else:
        home_team, away_team = match_name, ""

    return match_name, home_team, away_team, stadium


def derive_stage(round_code: str) -> tuple[str, str]:
    if round_code.startswith("Grp "):
        return "Group Stage", round_code.replace("Grp ", "")
    return ROUND_CODE_TO_STAGE[round_code], ""


def parse_schedule(page_html: str) -> list[dict[str, str]]:
    sections = re.findall(
        r'<section><h3[^>]*>(.*?)</h3><div class="mt-6"><div class="hidden md:block"><table.*?<tbody>(.*?)</tbody></table>',
        page_html,
        re.S,
    )

    rows: list[dict[str, str]] = []
    match_number = 1

    for date_label_html, body_html in sections:
        match_date = parse_date_label(strip_tags(date_label_html))
        body_rows = re.findall(r'<tr class=".*?">(.*?)</tr>', body_html, re.S)

        for row_html in body_rows:
            cells = re.findall(r"<td[^>]*>(.*?)</td>", row_html, re.S)
            kickoff_et = strip_tags(cells[0])
            match_name, home_team, away_team, stadium = parse_match_cell(cells[1])
            round_code = strip_tags(cells[2])
            venue_city = strip_tags(cells[3])
            stage, group = derive_stage(round_code)

            rows.append(
                {
                    "match_number": str(match_number),
                    "match_date": match_date,
                    "kickoff_time_et": kickoff_et,
                    "timezone": "ET",
                    "stage": stage,
                    "round_code": round_code,
                    "group": group,
                    "match_label": match_name,
                    "home_team": home_team,
                    "away_team": away_team,
                    "venue_stadium": stadium,
                    "venue_city": venue_city,
                    "venue_country": CITY_TO_COUNTRY[venue_city],
                    "source_url": SOURCE_URL,
                }
            )
            match_number += 1

    return rows


def write_csv(rows: list[dict[str, str]]) -> None:
    fieldnames = [
        "match_number",
        "match_date",
        "kickoff_time_et",
        "timezone",
        "stage",
        "round_code",
        "group",
        "match_label",
        "home_team",
        "away_team",
        "venue_stadium",
        "venue_city",
        "venue_country",
        "source_url",
    ]

    REFERENCE_DIR.mkdir(parents=True, exist_ok=True)
    with OUTPUT_PATH.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)


def main() -> None:
    page_html = fetch_html(SOURCE_URL)
    rows = parse_schedule(page_html)
    if len(rows) != 104:
        raise ValueError(f"Expected 104 matches, found {len(rows)}")
    write_csv(rows)
    print(f"Wrote {len(rows)} matches to {OUTPUT_PATH}")


if __name__ == "__main__":
    main()
