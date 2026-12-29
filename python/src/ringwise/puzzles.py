"""The games a player can start.

Three kinds: the climb (a fixed path from 3 disks to 8, then four pegs), puzzles that start in
the middle of a game, and free play with any size. A puzzle is a scrambled board, a goal peg and
its exact fewest moves, from the distance table. Puzzles come from a seeded random number
generator, so puzzle 7 is the same for everyone, and the daily puzzle follows the date.

A game keeps its English title, which saved history uses. game_title() names it in the player's
language, worked out from its id.
"""

from __future__ import annotations

import datetime
from collections.abc import Callable
from dataclasses import dataclass

from .board import MAX_DISKS, MAX_DISKS_FOUR_PEGS, Board, stacked
from .solver import distance, minimum_moves
from .words import Language, counted, say


@dataclass(frozen=True)
class Game:
    """Everything needed to start a game."""

    id: str
    title: str
    disks: int
    pegs: int
    start: Board
    goal: int
    # The fewest moves from start to goal.
    minimum: int


# The climb: each step opens when the one before it is solved.
CLIMB: tuple[tuple[int, int], ...] = (
    (3, 3),
    (4, 3),
    (5, 3),
    (6, 3),
    (7, 3),
    (8, 3),
    (4, 4),
    (5, 4),
    (6, 4),
    (8, 4),
)

# The puzzle set: disks, pegs, and the window for the fewest moves, from gentle to hard.
PUZZLES: tuple[tuple[int, int, int, int], ...] = (
    (3, 3, 4, 6),
    (4, 3, 7, 10),
    (4, 3, 11, 14),
    (5, 3, 12, 18),
    (5, 3, 19, 25),
    (5, 4, 8, 12),
    (6, 3, 24, 36),
    (6, 3, 37, 50),
    (6, 4, 12, 17),
    (7, 3, 50, 80),
    (7, 4, 16, 24),
    (8, 3, 100, 160),
)


def disks_word(count: int) -> str:
    """1 disk, 2 disks."""
    return f"{count} disk" if count == 1 else f"{count} disks"


def classic_game(disks: int, pegs: int, game_id: str, title: str) -> Game:
    """A full stack carried from the first peg to the last."""
    return Game(
        game_id, title, disks, pegs, stacked(disks, 0), pegs - 1, minimum_moves(disks, pegs)
    )


def climb_game(index: int) -> Game:
    """Step index (0-based) of the climb."""
    if not 0 <= index < len(CLIMB):
        raise ValueError(f"The climb has no step {index + 1}")
    disks, pegs = CLIMB[index]
    return classic_game(
        disks, pegs, f"climb-{index + 1}", f"Step {index + 1}: {disks_word(disks)}, {pegs} pegs"
    )


def free_game(disks: int, pegs: int) -> Game:
    """A free game of any size, kept within the limits."""
    most = MAX_DISKS_FOUR_PEGS if pegs == 4 else MAX_DISKS
    size = min(max(disks, 1), most)
    return classic_game(
        size, pegs, f"free-{size}-{pegs}", f"Free play: {disks_word(size)}, {pegs} pegs"
    )


# --- Seeded puzzles ---
MASK = 0xFFFFFFFF


def imul(a: int, b: int) -> int:
    """32-bit multiplication that wraps around, as in C and JavaScript."""
    return (a * b) & MASK


def seeded_random(seed: int) -> Callable[[], float]:
    """A small, fast seeded random number generator (mulberry32) that returns 0 to 1."""
    state = seed & MASK

    def next_number() -> float:
        """The next number, from 0 up to but not including 1."""
        nonlocal state
        state = (state + 0x6D2B79F5) & MASK
        t = imul(state ^ (state >> 15), state | 1)
        t ^= (t + imul(t ^ (t >> 7), t | 61)) & MASK
        return ((t ^ (t >> 14)) & MASK) / 4294967296

    return next_number


def seed_from(text: str) -> int:
    """Turns text, such as a date, into a seed (FNV-1a)."""
    value = 2166136261
    for char in text:
        value = imul(value ^ ord(char), 16777619)
    return value


def scramble(
    random: Callable[[], float], disks: int, pegs: int, fewest: int, most: int
) -> tuple[Board, int, int]:
    """A scrambled board and a goal whose fewest moves fall between the bounds.

    Every assignment of disks to pegs is a legal position, since each peg's order follows from
    the sizes. Returns the board, the goal, and the fewest moves.
    """
    attempt = 0
    while True:
        start = tuple(int(random() * pegs) for _ in range(disks))
        goal = int(random() * pegs)
        minimum = distance(start, pegs, goal)
        # Give up on the window after many tries rather than loop forever on a narrow one.
        if fewest <= minimum <= most or (attempt > 500 and minimum > 0):
            return start, goal, minimum
        attempt += 1


def puzzle_game(index: int) -> Game:
    """Puzzle number index (0-based) of the set, the same on every device."""
    if not 0 <= index < len(PUZZLES):
        raise ValueError(f"There is no puzzle {index + 1}")
    disks, pegs, fewest, most = PUZZLES[index]
    random = seeded_random(seed_from(f"ringwise-puzzle-{index + 1}"))
    start, goal, minimum = scramble(random, disks, pegs, fewest, most)
    return Game(f"puzzle-{index + 1}", f"Puzzle {index + 1}", disks, pegs, start, goal, minimum)


def daily_game(day: str) -> Game:
    """The daily puzzle for a date (YYYY-MM-DD): 5 or 6 disks, and four pegs on Sundays."""
    weekday = datetime.date.fromisoformat(day).isoweekday() % 7
    random = seeded_random(seed_from(f"ringwise-daily-{day}"))
    pegs = 4 if weekday == 0 else 3
    disks = 6 if pegs == 4 or weekday % 2 == 0 else 5
    fewest, most = (11, 17) if pegs == 4 else (24, 44) if disks == 6 else (14, 24)
    start, goal, minimum = scramble(random, disks, pegs, fewest, most)
    return Game(f"daily-{day}", f"Daily puzzle, {day}", disks, pegs, start, goal, minimum)


def game_title(game: Game, lang: Language = "en") -> str:
    """A game's name in a language, from its id: the same as its title in English."""
    kind, _, rest = game.id.partition("-")
    disks, pegs = counted(lang, game.disks, "disk"), counted(lang, game.pegs, "peg")
    if kind == "climb":
        return say(lang, "climb", number=rest, disks=disks, pegs=pegs)
    if kind == "free":
        return say(lang, "free_play", disks=disks, pegs=pegs)
    if kind == "puzzle":
        return say(lang, "puzzle", number=rest)
    if kind == "daily":
        return say(lang, "daily", day=rest)
    if kind == "lesson":
        return say(lang, "lesson_task")
    return game.title


def game_for(game_id: str) -> Game | None:
    """The game for an id from the URL, such as climb-3 or free-5-4, or None."""
    kind, _, rest = game_id.partition("-")
    try:
        if kind == "climb":
            return climb_game(int(rest) - 1)
        if kind == "puzzle":
            return puzzle_game(int(rest) - 1)
        if kind == "daily":
            datetime.date.fromisoformat(rest)
            return daily_game(rest)
        if kind == "free":
            disks, pegs = (int(part) for part in rest.split("-"))
            return free_game(disks, pegs) if pegs in (3, 4) else None
    except ValueError:
        return None
    return None
