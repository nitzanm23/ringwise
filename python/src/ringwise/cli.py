"""The engine from a terminal: solve a position, or show a puzzle and its shortest solution.

ringwise solve 5              the fewest moves for five disks, move by move
ringwise solve 6 --pegs 4     the same with four pegs
ringwise puzzle 3             puzzle 3 of the set, and how to solve it
ringwise daily 2026-12-20     the daily puzzle for a date
"""

from __future__ import annotations

import argparse
import datetime
from collections.abc import Sequence

from . import __version__
from .board import (
    MAX_DISKS,
    MAX_DISKS_FOUR_PEGS,
    Board,
    apply_move,
    disk_name,
    peg_name,
    stacks,
    top_disk,
)
from .puzzles import PUZZLES, Game, daily_game, free_game, puzzle_game
from .solver import solve


def picture(board: Board, pegs: int) -> str:
    """The board as text, one line per peg with its disks from the bottom up."""
    return "\n".join(
        f"  {peg_name(peg)} | {' '.join(str(disk + 1) for disk in stack)}"
        for peg, stack in enumerate(stacks(board, pegs))
    )


def show(game: Game) -> str:
    """A game's board and its shortest solution, numbered move by move."""
    lines = [
        game.title,
        f"Goal peg {peg_name(game.goal)}, fewest moves {game.minimum}",
        picture(game.start, game.pegs),
    ]
    board = game.start
    for number, move in enumerate(solve(board, game.pegs, game.goal), start=1):
        lines.append(
            f"{number:>4}. {disk_name(top_disk(board, move.source))} "
            f"from {peg_name(move.source)} to {peg_name(move.target)}"
        )
        board = apply_move(board, move)
    return "\n".join(lines)


def main(argv: Sequence[str] | None = None) -> int:
    """Runs one command and returns the exit code."""
    parser = argparse.ArgumentParser(prog="ringwise", description="RingWise in a terminal")
    parser.add_argument("--version", action="version", version=f"%(prog)s {__version__}")
    commands = parser.add_subparsers(dest="command", required=True)
    solve_parser = commands.add_parser("solve", help="the fewest moves for a full stack")
    solve_parser.add_argument("disks", type=int)
    solve_parser.add_argument("--pegs", type=int, choices=(3, 4), default=3)
    puzzle_parser = commands.add_parser("puzzle", help="a puzzle from the set")
    puzzle_parser.add_argument("number", type=int, choices=range(1, len(PUZZLES) + 1))
    daily_parser = commands.add_parser("daily", help="the daily puzzle for a date")
    daily_parser.add_argument("date", nargs="?", default=datetime.date.today().isoformat())
    args = parser.parse_args(argv)

    if args.command == "solve":
        most = MAX_DISKS if args.pegs == 3 else MAX_DISKS_FOUR_PEGS
        if not 1 <= args.disks <= most:
            parser.error(f"disks must be from 1 to {most} with {args.pegs} pegs")
        print(show(free_game(args.disks, args.pegs)))
    elif args.command == "puzzle":
        print(show(puzzle_game(args.number - 1)))
    else:
        try:
            datetime.date.fromisoformat(args.date)
        except ValueError:
            parser.error("the date must look like 2026-12-20")
        print(show(daily_game(args.date)))
    return 0
