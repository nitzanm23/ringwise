"""What the page shows before Python is running: the self-solving board's moves and captions.

The product page and the home screen open with a board that solves four disks with the coach's
reason under each move, then carries them back. The product page never starts Pyodide, so this
tour is worked out here once, in each language, and saved as src/content/attract.json
(python/scripts/write_content.py). A test checks the saved file still matches, so it can't drift
from the coach.
"""

from __future__ import annotations

from typing import Any

from .board import Board, apply_move, stacked
from .coach import hint
from .solver import distance
from .words import LANGUAGES, Language, say

TOUR_DISKS = 4


def leg(board: Board, goal: int, lang: Language = "en") -> dict[str, Any]:
    """The coach's moves from a board to a goal peg, each with its reason."""
    moves = []
    while found := hint(board, 3, goal, lang):
        moves.append({"from": found.move.source, "to": found.move.target, "reason": found.reason})
        board = apply_move(board, found.move)
    return {"goal": goal, "moves": moves}


def attract_tour(lang: Language = "en") -> dict[str, Any]:
    """Four disks from peg A to C, then back to A, with the line shown after each leg."""
    there = leg(stacked(TOUR_DISKS, 0), 2, lang)
    back = leg(stacked(TOUR_DISKS, 2), 0, lang)
    fewest = distance(stacked(TOUR_DISKS, 0), 3, 2)
    return {
        "disks": TOUR_DISKS,
        "legs": [there, back],
        "solved": say(lang, "tour_solved", fewest=fewest),
    }


def attract_tours() -> dict[str, Any]:
    """The tour in every language, as attract.json holds it."""
    return {lang: attract_tour(lang) for lang in LANGUAGES}
