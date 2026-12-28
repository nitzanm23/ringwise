"""The review after a game, with a score the player can check by hand.

The score has four parts, each with its rule written next to it, so it explains itself: solving
(30), efficiency against the fewest moves (40), placing without blocked tries (20) and playing
without hints or undo (10). Speed never counts. Stars follow the moves alone: three for the
fewest moves without hints, two within a quarter more, one for solving. The words come in the
player's language, from words.py.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field

from .board import disk_name, peg_name
from .coach import Report
from .words import Language, counted, say


@dataclass
class GameLog:
    """What happened in one game, as the session records it."""

    disks: int
    pegs: int
    # The fewest moves from the starting board.
    minimum: int
    # Every attempted move that is still on the board, and every blocked try.
    reports: list[Report] = field(default_factory=list)
    hints: int = 0
    undos: int = 0
    solved: bool = False


@dataclass(frozen=True)
class ScorePart:
    """One line of the score."""

    label: str
    points: int
    max: int
    rule: str


@dataclass(frozen=True)
class Review:
    """The review the end screen shows."""

    score: int
    stars: int
    moves: int
    minimum: int
    parts: list[ScorePart]
    headline: str
    # Specific, short advice from this game.
    notes: list[str]


def moves_made(log: GameLog) -> int:
    """The moves that changed the board, without the blocked tries."""
    return sum(1 for report in log.reports if report.verdict != "blocked")


def review(log: GameLog, lang: Language = "en") -> Review:
    """Scores a game and writes notes from its moves."""
    moves = moves_made(log)
    blocked = len(log.reports) - moves
    efficiency = min(1.0, log.minimum / max(1, moves)) if log.solved else 0.0
    accuracy = moves / (moves + blocked) if moves + blocked else 0.0
    support = log.hints + log.undos
    parts = [
        ScorePart(say(lang, "part_solved"), 30 if log.solved else 0, 30, say(lang, "rule_solved")),
        ScorePart(
            say(lang, "part_efficiency"),
            round_half_up(40 * efficiency),
            40,
            say(lang, "rule_efficiency", minimum=log.minimum, moves=moves),
        ),
        ScorePart(
            say(lang, "part_placing"),
            round_half_up(20 * accuracy) if log.solved else 0,
            20,
            say(lang, "rule_placing", blocked=blocked),
        ),
        ScorePart(
            say(lang, "part_own"),
            round_half_up(10 / (1 + support)) if log.solved else 0,
            10,
            say(
                lang,
                "rule_own",
                hints=counted(lang, log.hints, "hint"),
                undos=counted(lang, log.undos, "undo"),
            ),
        ),
    ]
    if not log.solved:
        stars = 0
    elif moves == log.minimum and log.hints == 0:
        stars = 3
    elif moves <= math.ceil(log.minimum * 1.25):
        stars = 2
    else:
        stars = 1
    return Review(
        score=sum(part.points for part in parts),
        stars=stars,
        moves=moves,
        minimum=log.minimum,
        parts=parts,
        headline=headline(log, moves, stars, lang),
        notes=notes(log, moves, blocked, lang),
    )


def round_half_up(value: float) -> int:
    """Rounds .5 up, as people do, instead of to the nearest even number as round() does."""
    return math.floor(value + 0.5)


def headline(log: GameLog, moves: int, stars: int, lang: Language = "en") -> str:
    """The one line at the top of the review."""
    if not log.solved:
        return say(lang, "not_solved")
    if stars == 3:
        return say(lang, "perfect", moves=counted(lang, moves, "move"))
    if moves == log.minimum:
        return say(lang, "fewest", count=moves, hints=counted(lang, log.hints, "hint"))
    return say(lang, "more", count=moves, extra=moves - log.minimum, minimum=log.minimum)


def notes(log: GameLog, moves: int, blocked: int, lang: Language = "en") -> list[str]:
    """Up to four short notes from this game's moves."""
    result = []
    detours = [r for r in log.reports if r.verdict in ("detour", "undo")]
    if detours:
        first = detours[0]
        index = log.reports.index(first)
        number = sum(1 for r in log.reports[: index + 1] if r.verdict != "blocked")
        result.append(
            say(
                lang,
                "first_detour",
                number=number,
                disk=disk_name(first.disk, lang),
                peg=peg_name(first.move.target),
                added=counted(lang, first.extra, "move"),
            )
        )
    reversals = sum(1 for r in log.reports if r.verdict == "undo")
    if reversals:
        result.append(say(lang, "reversals", moves=counted(lang, reversals, "move_times")))
    worst = max(detours, key=lambda r: r.extra, default=None)
    if worst is not None and worst.extra >= 4:
        result.append(
            say(
                lang,
                "costliest",
                disk=disk_name(worst.disk, lang),
                peg=peg_name(worst.move.target),
                extra=worst.extra,
            )
        )
    if blocked:
        result.append(say(lang, "blocked", tries=counted(lang, blocked, "try_times")))
    if log.hints:
        result.append(say(lang, "hints"))
    if log.solved and moves == log.minimum and log.hints == 0:
        result.append(
            say(lang, "next_bigger", disks=log.disks + 1, moves=2 ** (log.disks + 1) - 1)
            if log.pegs == 3 and log.disks < 10
            else say(lang, "next_puzzle")
        )
    if not result and moves:
        result.append(say(lang, "mostly_short"))
    return result[:4]
