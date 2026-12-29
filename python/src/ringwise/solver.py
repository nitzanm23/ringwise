"""Exact distances to the goal from every position, by breadth-first search.

One search starts at the goal (every disk on the goal peg) and walks the moves backwards, which
works because every move can be undone. It records how many moves each of the pegs^disks
positions needs. With that table, the coach, the hints, the solver, and the puzzle generator all
ask the same question: how far is this board from the goal?

The largest table is 4 pegs and 8 disks, 65,536 positions. Tables are kept, one per size and
goal, for as long as the program runs.
"""

from __future__ import annotations

from array import array
from functools import cache

from .board import Board, Move, apply_move, encode, legal_moves

UNSEEN = 0xFFFF


@cache
def distance_table(disks: int, pegs: int, goal: int) -> array[int]:
    """Moves to the goal for every encoded board (see encode in board.py)."""
    size = pegs**disks
    distances: array[int] = array("H", [UNSEEN]) * size
    # Each disk's digit weight in the code, so a move changes the code by (to - from) * weight.
    weight = [pegs**disk for disk in range(disks)]
    start = encode((goal,) * disks, pegs)
    distances[start] = 0
    queue = [start]
    tops = [-1] * pegs
    for code in queue:
        step = distances[code] + 1
        # The top of each peg is its smallest disk, so read the digits from the smallest disk up.
        for peg in range(pegs):
            tops[peg] = -1
        rest = code
        for disk in range(disks):
            rest, peg = divmod(rest, pegs)
            if tops[peg] < 0:
                tops[peg] = disk
        for source in range(pegs):
            disk = tops[source]
            if disk < 0:
                continue
            for target in range(pegs):
                below = tops[target]
                if target == source or 0 <= below < disk:
                    continue
                neighbor = code + (target - source) * weight[disk]
                if distances[neighbor] == UNSEEN:
                    distances[neighbor] = step
                    queue.append(neighbor)
    return distances


def distance(board: Board, pegs: int, goal: int) -> int:
    """The fewest moves from a board to the goal."""
    return distance_table(len(board), pegs, goal)[encode(board, pegs)]


def best_moves(board: Board, pegs: int, goal: int) -> list[Move]:
    """The moves that bring the board one move closer to the goal. Empty when it is solved."""
    here = distance(board, pegs, goal)
    if here == 0:
        return []
    return [
        move
        for move in legal_moves(board, pegs)
        if distance(apply_move(board, move), pegs, goal) == here - 1
    ]


def solve(board: Board, pegs: int, goal: int) -> list[Move]:
    """A shortest list of moves from a board to the goal."""
    moves = []
    while best := best_moves(board, pegs, goal):
        moves.append(best[0])
        board = apply_move(board, best[0])
    return moves


def minimum_moves(disks: int, pegs: int) -> int:
    """The fewest moves to carry a full stack from the first peg to the last."""
    if pegs == 3:
        return int(2**disks - 1)
    return distance((0,) * disks, pegs, pegs - 1)
