"""The review after a game, with a score the player can check by hand.

The score has four parts, each with its rule written next to it, so it explains itself: solving
(30), efficiency against the fewest moves (40), placing without blocked tries (20) and playing
without hints or undo (10). Speed never counts. Stars follow the moves alone: three for the
fewest moves without hints, two within a quarter more, one for solving.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field

from .board import disk_name, peg_name
from .coach import Report


@dataclass
class GameLog:
    """What happened in one game, as the session records it."""

    disks: int
    pegs: int
    # The fewest moves from the starting board
    minimum: int
    # Every attempted move that is still on the board, and every blocked try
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
    # Specific, short advice from this game
    notes: list[str]


def plural(count: int, word: str) -> str:
    """The word for a count: 1 move, 2 moves, 1 try, 2 tries."""
    if count == 1:
        return word
    return "tries" if word == "try" else f"{word}s"


def moves_made(log: GameLog) -> int:
    """The moves that changed the board, without the blocked tries."""
    return sum(1 for report in log.reports if report.verdict != "blocked")


def review(log: GameLog) -> Review:
    """Scores a game and writes notes from its moves."""
    moves = moves_made(log)
    blocked = len(log.reports) - moves
    efficiency = min(1.0, log.minimum / max(1, moves)) if log.solved else 0.0
    accuracy = moves / (moves + blocked) if moves + blocked else 0.0
    support = log.hints + log.undos
    parts = [
        ScorePart("Solved", 30 if log.solved else 0, 30, "30 for reaching the goal"),
        ScorePart(
            "Efficiency",
            round_half_up(40 * efficiency),
            40,
            f"40 × fewest moves ÷ your moves ({log.minimum} ÷ {moves})",
        ),
        ScorePart(
            "Clean placing",
            round_half_up(20 * accuracy) if log.solved else 0,
            20,
            f"20 × moves ÷ (moves + blocked tries) ({blocked} blocked)",
        ),
        ScorePart(
            "On your own",
            round_half_up(10 / (1 + support)) if log.solved else 0,
            10,
            f"10 ÷ (1 + hints + undos) ({log.hints} {plural(log.hints, 'hint')}, "
            f"{log.undos} {plural(log.undos, 'undo')})",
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
        headline=headline(log, moves, stars),
        notes=notes(log, moves, blocked),
    )


def round_half_up(value: float) -> int:
    """Rounds .5 up, as people do, instead of to the nearest even number as round() does."""
    return math.floor(value + 0.5)


def headline(log: GameLog, moves: int, stars: int) -> str:
    """The one line at the top of the review."""
    if not log.solved:
        return "Not solved yet. The review covers the moves so far."
    if stars == 3:
        return f"A perfect solve: {moves} {plural(moves, 'move')}, the fewest possible."
    if moves == log.minimum:
        return f"Solved in the fewest moves, {moves}, with {log.hints} {plural(log.hints, 'hint')}."
    return f"Solved in {moves} moves, {moves - log.minimum} more than the fewest ({log.minimum})."


def notes(log: GameLog, moves: int, blocked: int) -> list[str]:
    """Up to four short notes from this game's moves."""
    result = []
    detours = [r for r in log.reports if r.verdict in ("detour", "undo")]
    if detours:
        first = detours[0]
        index = log.reports.index(first)
        number = sum(1 for r in log.reports[: index + 1] if r.verdict != "blocked")
        result.append(
            f"The first detour was move {number}, {disk_name(first.disk)} to peg "
            f"{peg_name(first.move.target)}. It added {first.extra} {plural(first.extra, 'move')}."
        )
    reversals = sum(1 for r in log.reports if r.verdict == "undo")
    if reversals:
        result.append(
            f"{reversals} {plural(reversals, 'move')} took back the move before. "
            "Undo does the same for free, and keeps the count honest."
        )
    worst = max(detours, key=lambda r: r.extra, default=None)
    if worst is not None and worst.extra >= 4:
        result.append(
            f"The costliest move was {disk_name(worst.disk)} to peg "
            f"{peg_name(worst.move.target)}, which added {worst.extra}. "
            "Before a big disk moves, check where the smaller ones must wait."
        )
    if blocked:
        result.append(
            f"{blocked} {plural(blocked, 'try')} put a disk on a smaller one. Look at the top disk "
            "of the destination before you drop."
        )
    if log.hints:
        result.append(
            "Hints are there to learn from. "
            "Next time, say the next move to yourself before you ask."
        )
    if log.solved and moves == log.minimum and log.hints == 0:
        result.append(
            f"Next step: try {log.disks + 1} disks. It takes {2 ** (log.disks + 1) - 1} moves."
            if log.pegs == 3 and log.disks < 10
            else "Next step: try a puzzle that starts in the middle of a game."
        )
    if not result and moves:
        result.append("Most moves were on a shortest route. Aim for no detours next time.")
    return result[:4]
