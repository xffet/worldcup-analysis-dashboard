from __future__ import annotations

from dataclasses import asdict, dataclass


@dataclass(frozen=True)
class TournamentContext:
    tournament: str
    start_date: str
    end_date: str
    hosts: list[str]
    host_cities: list[str]
    team_count: int
    group_count: int
    groups: list[str]
    group_stage_matches: int
    knockout_rounds: list[str]
    total_matches: int
    knockout_qualifiers_per_group: int
    best_third_place_qualifiers: int
    group_points_rule: dict[str, int]
    group_tiebreakers: list[str]
    best_third_place_tiebreakers: list[str]
    notes: list[str]

    def to_dict(self) -> dict:
        return asdict(self)


WORLD_CUP_2026 = TournamentContext(
    tournament="FIFA World Cup 2026",
    start_date="2026-06-11",
    end_date="2026-07-19",
    hosts=["Canada", "Mexico", "United States"],
    host_cities=[
        "Atlanta",
        "Boston",
        "Dallas",
        "Guadalajara",
        "Houston",
        "Kansas City",
        "Los Angeles",
        "Mexico City",
        "Miami",
        "Monterrey",
        "New York New Jersey",
        "Philadelphia",
        "San Francisco Bay Area",
        "Seattle",
        "Toronto",
        "Vancouver",
    ],
    team_count=48,
    group_count=12,
    groups=[f"Group {label}" for label in "ABCDEFGHIJKL"],
    group_stage_matches=72,
    knockout_rounds=[
        "Round of 32",
        "Round of 16",
        "Quarter-finals",
        "Semi-finals",
        "Third-place play-off",
        "Final",
    ],
    total_matches=104,
    knockout_qualifiers_per_group=2,
    best_third_place_qualifiers=8,
    group_points_rule={"win": 3, "draw": 1, "loss": 0},
    group_tiebreakers=[
        "Points in matches between tied teams",
        "Goal difference in matches between tied teams",
        "Goals scored in matches between tied teams",
        "Overall goal difference",
        "Overall goals scored",
        "Team conduct score",
        "Most recent FIFA/Coca-Cola Men's World Ranking",
    ],
    best_third_place_tiebreakers=[
        "Overall points",
        "Overall goal difference",
        "Overall goals scored",
        "Team conduct score",
        "Most recent FIFA/Coca-Cola Men's World Ranking",
    ],
    notes=[
        "Each team plays three group-stage matches.",
        "Top two teams from each group plus the eight best third-place teams reach the Round of 32.",
        "Finalists can play up to eight matches under the expanded format.",
    ],
)
