"""RingWise: the saved content tests."""

from __future__ import annotations

import json
from pathlib import Path

from ringwise.board import Move, apply_move, stacked
from ringwise.content import attract_tour, attract_tours

SAVED = Path(__file__).resolve().parents[2] / "src" / "content" / "attract.json"


def test_the_saved_tour_matches_the_coach() -> None:
    saved = json.loads(SAVED.read_text(encoding="utf-8"))
    assert saved == attract_tours(), "Run npm run content to update src/content/attract.json"


def test_the_tour_solves_both_ways_in_the_fewest_moves() -> None:
    tour = attract_tour()
    board = stacked(tour["disks"], 0)
    for leg in tour["legs"]:
        assert len(leg["moves"]) == 15
        for move in leg["moves"]:
            board = apply_move(board, Move(move["from"], move["to"]))
        assert board == stacked(tour["disks"], leg["goal"])
