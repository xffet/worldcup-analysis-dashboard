# World Cup 2026 Analysis

Starter workspace for building a data pipeline and analysis stack around the FIFA World Cup 2026.

This repo is aimed at structured tournament analysis, not blind pick generation. The core idea is to separate:

- stable tournament context
- match and team data
- market odds
- model outputs
- betting decisions and post-match review

## Current scope

The first pass in this repo does three things:

- defines the 2026 tournament structure
- creates clean template datasets for matches, teams, ratings, and odds
- writes a lightweight project skeleton that can be extended into notebooks, a website, or production scripts

## Tournament facts used here

As of `2026-06-07`:

- FIFA World Cup 2026 starts on `2026-06-11`
- the final is on `2026-07-19`
- the tournament has `48` teams, `12` groups, and `104` matches
- the knockout bracket starts with a Round of 32

## Quick start

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -e .
npm install
python scripts/bootstrap_tournament.py
python scripts/fetch_match_schedule.py
python scripts/normalize_reference_data.py
python scripts/fetch_fanduel_odds.py --custom-page-id fifa-world-cup --market-name="" --output data/raw/fanduel_fifa_world_cup_all_odds.csv
python scripts/build_site_data.py
npm run dev
```

## Project layout

- `src/worldcup_analysis/`: package code
- `scripts/bootstrap_tournament.py`: writes reference files and empty templates
- `scripts/fetch_match_schedule.py`: builds the full 104-match fixture CSV
- `scripts/normalize_reference_data.py`: creates join-safe normalized team names
- `scripts/fetch_fanduel_odds.py`: pulls FanDuel content-managed-page odds into CSV
- `scripts/build_site_data.py`: transforms fixture and odds data into website JSON
- `app/`: Next.js website for Fixture, Team, and Group views
- `lib/`: shared website data loaders and types
- `data/reference/`: stable tournament context
- `data/raw/`: raw imports from APIs, books, rankings, or manual files
- `data/site/`: normalized JSON consumed by the website
- `data/processed/`: cleaned datasets for modeling

## Tournament rules encoded here

The project context now includes the expanded 2026 format:

- `48` teams in `12` groups of `4`
- `72` group-stage matches
- top `2` from each group plus the `8` best third-place teams advance
- knockout path is `Round of 32 -> Round of 16 -> Quarter-finals -> Semi-finals -> Third-place play-off -> Final`

The reference JSON also stores group-stage points rules and tiebreaker order for both in-group standings and the best third-place ranking.

## FanDuel odds examples

The FanDuel scraper defaults to the `fifa-world-cup` page and writes `Moneyline (3-way)` prices to `data/raw/fanduel_fifa_world_cup_odds.csv`.

```bash
python scripts/fetch_fanduel_odds.py
```

To fetch a different page or keep every open market:

```bash
python scripts/fetch_fanduel_odds.py --custom-page-id nba
python scripts/fetch_fanduel_odds.py --market-name ""
```

To scrape the `https://nj.sportsbook.fanduel.com/navigation/fifa-world-cup?tab=futures` tab specifically:

```bash
python scripts/fetch_fanduel_odds.py --custom-page-id fifa-world-cup --tab-title Futures --market-name "" --output data/raw/fanduel_fifa_world_cup_futures.csv
```

To pull every currently open market from the World Cup page across all tabs:

```bash
python scripts/fetch_fanduel_odds.py --custom-page-id fifa-world-cup --market-name="" --output data/raw/fanduel_fifa_world_cup_all_odds.csv
```

## Website

The current website MVP is built with `Next.js` and uses `data/site/*.json` as its data source.

- `/`: fixture-first homepage
- `/matches/[matchId]`: individual match page with all available markets
- `/teams/[teamSlug]`: team page with matches and related odds
- `/groups/[groupCode]`: group page with fixtures and group-linked futures

Rebuild the website JSON after refreshing schedule or odds data:

```bash
python scripts/build_site_data.py
```

## Deploy to Vercel

This app is ready to deploy to `Vercel` as a standard `Next.js` project. The website reads committed JSON files from `data/site/`, so you do not need Python in the Vercel build step as long as those JSON files are already up to date in the repo.

### Option 1: GitHub -> Vercel

1. Push this project to a GitHub repository.
2. In Vercel, choose `Add New Project`.
3. Import the GitHub repo.
4. Leave the framework as `Next.js`.
5. Deploy.

### Option 2: Vercel CLI

```bash
npx vercel login
npx vercel
```

For a production deploy after the preview project is created:

```bash
npx vercel --prod
```

Before either deployment path, refresh the committed website data if you have updated schedule or odds inputs:

```bash
python scripts/fetch_fanduel_odds.py --custom-page-id fifa-world-cup --market-name="" --output data/raw/fanduel_fifa_world_cup_all_odds.csv
python scripts/build_site_data.py
```

## Suggested next steps

1. Load official schedule and confirmed team list into `data/raw/`.
2. Add team strength inputs such as Elo, SPI-like ratings, or bookmaker priors.
3. Add historical international match results with features for rest, travel, and confederation strength.
4. Compare model probabilities against closing odds and log expected value by market.

## Caution

If this becomes part of a betting workflow, the only useful standard is closing-line discipline and tracked PnL. Narrative analysis without pricing discipline is noise.
