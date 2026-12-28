"""Board rules: what a position is, and which moves are allowed.

A board is a tuple with one entry per disk, smallest disk first, holding the peg the disk sits on.
That is all the state the puzzle has: the order on each peg follows from the rule that a disk
only ever rests on a larger one. Boards are tuples, so they never change in place.
"""

from __future__ import annotations

from typing import NamedTuple

from .words import Language, say

Board = tuple[int, ...]

MIN_PEGS = 3
MAX_PEGS = 4
MAX_DISKS = 10
# Four pegs have 4^n positions, so they stop at 8 disks (65,536 positions).
MAX_DISKS_FOUR_PEGS = 8


class Move(NamedTuple):
    """One move of the top disk from one peg to another."""

    source: int
    target: int


def stacked(disks: int, peg: int = 0) -> Board:
    """A board with every disk on one peg."""
    return (peg,) * disks


def top_disk(board: Board, peg: int) -> int:
    """The smallest disk on a peg, the only one that can move, or -1 when the peg is empty."""
    for disk, on in enumerate(board):
        if on == peg:
            return disk
    return -1


def stacks(board: Board, pegs: int) -> list[list[int]]:
    """The disks on each peg, from the bottom (largest) to the top (smallest)."""
    result: list[list[int]] = [[] for _ in range(pegs)]
    for disk in range(len(board) - 1, -1, -1):
        result[board[disk]].append(disk)
    return result


def can_move(board: Board, move: Move) -> bool:
    """Whether the source has a disk and the target is empty or has a larger top disk."""
    if move.source == move.target:
        return False
    moving = top_disk(board, move.source)
    if moving < 0:
        return False
    below = top_disk(board, move.target)
    return below < 0 or below > moving


def apply_move(board: Board, move: Move) -> Board:
    """The board after a legal move (see can_move)."""
    disk = top_disk(board, move.source)
    return (*board[:disk], move.target, *board[disk + 1 :])


def legal_moves(board: Board, pegs: int) -> list[Move]:
    """Every legal move on a board."""
    return [
        Move(source, target)
        for source in range(pegs)
        for target in range(pegs)
        if can_move(board, Move(source, target))
    ]


def is_solved(board: Board, goal: int) -> bool:
    """Whether every disk sits on the goal peg."""
    return all(peg == goal for peg in board)


def encode(board: Board, pegs: int) -> int:
    """Packs a board into one number, each disk a digit in base pegs (smallest disk lowest)."""
    code = 0
    for peg in reversed(board):
        code = code * pegs + peg
    return code


def decode(code: int, disks: int, pegs: int) -> Board:
    """Unpacks a number from encode back into a board."""
    board = []
    for _ in range(disks):
        code, peg = divmod(code, pegs)
        board.append(peg)
    return tuple(board)


def peg_name(peg: int) -> str:
    """The letter a player sees for a peg: A, B, C, D."""
    return chr(65 + peg)


def disk_name(disk: int, lang: Language = "en") -> str:
    """The name a player sees for a disk: 1 is the smallest."""
    return say(lang, "disk", number=disk + 1)
