from __future__ import annotations

import argparse
import csv
import json
from collections.abc import Iterable
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.parse import urlencode
from urllib.request import Request, urlopen


ROOT = Path(__file__).resolve().parents[1]
RAW_DIR = ROOT / "data" / "raw"
DEFAULT_OUTPUT_PATH = RAW_DIR / "fanduel_fifa_world_cup_odds.csv"

BOOKMAKER = "FanDuel"
SOURCE_BASE_URL = "https://sbapi.nj.sportsbook.fanduel.com/api/content-managed-page"
SOURCE_PAGE_URL_TEMPLATE = "https://nj.sportsbook.fanduel.com/navigation/{custom_page_id}"
APPLICATION_KEY = "FhMFpcPWXMeyZxOx"


def build_content_page_url(custom_page_id: str, timezone_name: str) -> str:
    params = {
        "currencyCode": "USD",
        "exchangeLocale": "en_US",
        "includePrices": "true",
        "language": "en",
        "regionCode": "NAMERICA",
        "timezone": timezone_name,
        "_ak": APPLICATION_KEY,
        "page": "CUSTOM",
        "customPageId": custom_page_id,
    }
    return f"{SOURCE_BASE_URL}?{urlencode(params)}"


def fetch_page_data(custom_page_id: str, timezone_name: str) -> dict:
    url = build_content_page_url(custom_page_id, timezone_name)
    request = Request(
        url,
        headers={
            "Accept": "application/json",
            "User-Agent": "Mozilla/5.0",
        },
    )
    with urlopen(request, timeout=30) as response:
        return json.load(response)


def build_market_tab_map(page_data: dict[str, Any]) -> dict[str, set[str]]:
    layout = page_data.get("layout", {})
    tabs = layout.get("tabs", {})
    cards = layout.get("cards", {})
    coupons = layout.get("coupons", {})
    market_tabs: dict[str, set[str]] = {}

    for tab in tabs.values():
        title = str(tab.get("title", "")).strip()
        if not title:
            continue

        for card_ref in tab.get("cards", []):
            card = cards.get(str(card_ref.get("id"))) or cards.get(card_ref.get("id"), {})
            for coupon_ref in card.get("coupons", []):
                coupon = coupons.get(str(coupon_ref.get("id"))) or coupons.get(coupon_ref.get("id"), {})
                for block in coupon.get("display", []):
                    for row in block.get("rows", []):
                        for market_id in row.get("marketIds", []):
                            market_tabs.setdefault(str(market_id), set()).add(title)

    return market_tabs


def collect_tab_market_ids(page_data: dict[str, Any], tab_title: str) -> set[str]:
    layout = page_data.get("layout", {})
    tabs = layout.get("tabs", {})
    cards = layout.get("cards", {})
    coupons = layout.get("coupons", {})

    selected_tab = None
    for tab in tabs.values():
        if str(tab.get("title", "")).strip().lower() == tab_title.strip().lower():
            selected_tab = tab
            break

    if selected_tab is None:
        raise ValueError(f"Tab '{tab_title}' was not found in the FanDuel page payload.")

    market_ids: set[str] = set()
    for card_ref in selected_tab.get("cards", []):
        card = cards.get(str(card_ref.get("id"))) or cards.get(card_ref.get("id"), {})
        for coupon_ref in card.get("coupons", []):
            coupon = coupons.get(str(coupon_ref.get("id"))) or coupons.get(coupon_ref.get("id"), {})
            for block in coupon.get("display", []):
                for row in block.get("rows", []):
                    for market_id in row.get("marketIds", []):
                        market_ids.add(str(market_id))

    return market_ids


def iter_rows(
    page_data: dict[str, Any],
    market_name_filter: str | None,
    captured_at_utc: str,
    custom_page_id: str,
    tab_title: str | None,
) -> Iterable[dict[str, str]]:
    attachments = page_data.get("attachments", {})
    events = attachments.get("events", {})
    competitions = attachments.get("competitions", {})
    markets = attachments.get("markets", {})
    allowed_market_ids = collect_tab_market_ids(page_data, tab_title) if tab_title else None
    market_tab_map = build_market_tab_map(page_data)

    for market in markets.values():
        market_id = str(market.get("marketId", ""))
        if allowed_market_ids is not None and market_id not in allowed_market_ids:
            continue

        if market.get("marketStatus") != "OPEN":
            continue

        market_name = market.get("marketName", "")
        if market_name_filter and market_name != market_name_filter:
            continue

        event = events.get(str(market.get("eventId"))) or events.get(market.get("eventId"), {})
        competition = competitions.get(str(market.get("competitionId"))) or competitions.get(
            market.get("competitionId"),
            {},
        )

        for runner in market.get("runners", []):
            odds = runner.get("winRunnerOdds", {})
            american = odds.get("americanDisplayOdds", {}).get("americanOdds")
            decimal = odds.get("trueOdds", {}).get("decimalOdds", {}).get("decimalOdds")

            if decimal is None:
                continue

            market_tabs = sorted(market_tab_map.get(market_id, []))
            yield {
                "bookmaker": BOOKMAKER,
                "custom_page_id": custom_page_id,
                "competition_id": str(market.get("competitionId", "")),
                "competition_name": competition.get("name", ""),
                "event_id": str(market.get("eventId", "")),
                "event_name": event.get("name", ""),
                "event_open_date_utc": event.get("openDate", ""),
                "market_id": market_id,
                "market_name": market_name,
                "market_type": market.get("marketType", ""),
                "market_time_utc": market.get("marketTime", ""),
                "selection_id": str(runner.get("selectionId", "")),
                "selection_name": runner.get("runnerName", ""),
                "selection_handicap": str(runner.get("handicap", "")),
                "american_odds": str(american if american is not None else ""),
                "decimal_odds": str(decimal),
                "captured_at_utc": captured_at_utc,
                "tab_title": tab_title or "",
                "market_tabs": " | ".join(market_tabs),
                "source_api_url": build_content_page_url(custom_page_id, "America/New_York"),
                "source_page_url": SOURCE_PAGE_URL_TEMPLATE.format(custom_page_id=custom_page_id),
            }


def write_csv(output_path: Path, rows: list[dict[str, str]]) -> None:
    if not rows:
        raise ValueError("No odds rows were parsed from FanDuel.")

    output_path.parent.mkdir(parents=True, exist_ok=True)
    fieldnames = list(rows[0].keys())
    with output_path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Fetch FanDuel odds into a CSV file.")
    parser.add_argument(
        "--custom-page-id",
        default="fifa-world-cup",
        help="FanDuel custom page id to fetch, for example fifa-world-cup or nba.",
    )
    parser.add_argument(
        "--market-name",
        default="Moneyline (3-way)",
        help="Exact FanDuel market name filter. Use --market-name '' to keep every open market.",
    )
    parser.add_argument(
        "--tab-title",
        default="",
        help="Optional FanDuel tab title filter, for example Futures or Games.",
    )
    parser.add_argument(
        "--timezone",
        default="America/New_York",
        help="Timezone string passed to FanDuel's content-managed-page endpoint.",
    )
    parser.add_argument(
        "--output",
        default=str(DEFAULT_OUTPUT_PATH),
        help="Output CSV path.",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    captured_at_utc = datetime.now(timezone.utc).replace(microsecond=0).isoformat()
    market_name_filter = args.market_name or None
    tab_title = args.tab_title or None

    page_data = fetch_page_data(args.custom_page_id, args.timezone)
    rows = list(iter_rows(page_data, market_name_filter, captured_at_utc, args.custom_page_id, tab_title))
    output_path = Path(args.output)
    write_csv(output_path, rows)

    print(f"Wrote {len(rows)} rows to {output_path}")


if __name__ == "__main__":
    main()
