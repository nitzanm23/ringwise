"""The coach, which judges each move and explains the next one.

Judging uses the exact distances from solver.py: a move that brings the board one move closer is
a best move, and any other legal move adds a known number of moves. Explaining uses the recursive
plan for three pegs: the largest disk that is not on its target sets the goal, and every smaller
disk has to wait on the third peg first. That chain of goals is what a hint says in words. With
four pegs the coach names the best move and the moves left, without a plan.

Every message comes in the player's language, from the templates in words.py.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

from .board import Board, Move, apply_move, can_move, disk_name, peg_name, top_disk
from .solver import best_moves, distance
from .words import Language, all_of, counted, say

Verdict = Literal["best", "detour", "undo", "blocked"]


@dataclass(frozen=True)
class Report:
    """The coach's view of one attempted move."""

    move: Move
    disk: int
    verdict: Verdict
    # Moves this move added to the shortest solution: 0 for a best move.
    extra: int
    # Moves left to the goal after the move.
    left: int
    message: str


@dataclass(frozen=True)
class Goal:
    """One goal in the chain: a disk that has to reach a peg."""

    disk: int
    peg: int


@dataclass(frozen=True)
class Hint:
    """A suggested move, with the goal behind it and the reason in words."""

    move: Move
    disk: int
    left: int
    plan: str
    reason: str


def capital(text: str) -> str:
    """The text with its first letter in capitals."""
    return text[:1].upper() + text[1:]


def goal_chain(board: Board, goal: int) -> list[Goal]:
    """The chain of goals for three pegs.

    It runs from the largest disk that is out of place down to the disk that can move now, and
    is empty when the board is solved.
    """
    chain = []
    target = goal
    for disk in range(len(board) - 1, -1, -1):
        peg = board[disk]
        if peg == target:
            continue
        chain.append(Goal(disk, target))
        # Before this disk can move, every smaller disk has to wait on the third peg.
        target = 3 - peg - target
    return chain


def names(disk: int, lang: Language) -> dict[str, str]:
    """A disk's name for the templates: as it starts a sentence, and inside one."""
    name = disk_name(disk, lang)
    return {"disk": name, "Disk": capital(name)}


def hint(board: Board, pegs: int, goal: int, lang: Language = "en") -> Hint | None:
    """The next move with its reason, or None when the board is solved."""
    left = distance(board, pegs, goal)
    if left == 0:
        return None
    if pegs == 3:
        chain = goal_chain(board, goal)
        big, step = chain[0], chain[-1]
        move = Move(board[step.disk], step.peg)
        big_peg = peg_name(big.peg)
        plan = say(lang, "plan", disk=disk_name(big.disk, lang), peg=big_peg)
        if len(chain) == 1:
            reason = say(lang, "free", **names(big.disk, lang), peg=big_peg)
        else:
            spare = 3 - board[big.disk] - big.peg
            if big.disk == 1:
                waiting = say(lang, "wait_one")
            else:
                waiting = say(lang, "wait_many", count=all_of(lang, big.disk))
            reason = say(
                lang,
                "chain",
                **names(big.disk, lang),
                peg=big_peg,
                waiting=waiting,
                spare=peg_name(spare),
                next=disk_name(step.disk, lang),
                next_peg=peg_name(step.peg),
            )
        return Hint(move, step.disk, left, plan, reason)
    # Four pegs: of the best moves, prefer the one that moves the smallest disk, as people do.
    move = min(best_moves(board, pegs, goal), key=lambda m: top_disk(board, m.source))
    disk = top_disk(board, move.source)
    return Hint(
        move,
        disk,
        left,
        say(lang, "plan_four", left=left),
        say(lang, "four", **names(disk, lang), peg=peg_name(move.target)),
    )


def judge(
    board: Board,
    move: Move,
    pegs: int,
    goal: int,
    previous: Move | None = None,
    lang: Language = "en",
) -> Report:
    """Judges a move before it is made. The previous move tells an undo apart from a detour."""
    disk = top_disk(board, move.source)
    if not can_move(board, move):
        below = top_disk(board, move.target)
        message = (
            say(lang, "empty", peg=peg_name(move.source))
            if disk < 0
            else say(lang, "smaller", **names(disk, lang), below=disk_name(below, lang))
        )
        return Report(move, disk, "blocked", 0, distance(board, pegs, goal), message)
    before = distance(board, pegs, goal)
    left = distance(apply_move(board, move), pegs, goal)
    extra = left - before + 1
    if extra == 0:
        home = disk == len(board) - 1 and move.target == goal
        if left == 0:
            message = say(lang, "solved")
        elif home:
            message = say(lang, "home")
        else:
            message = say(lang, "best", left=left)
        return Report(move, disk, "best", 0, left, message)
    if previous is not None and previous == Move(move.target, move.source):
        message = say(lang, "takeback")
        return Report(move, disk, "undo", extra, left, message)
    better = hint(board, pegs, goal, lang)
    assert better is not None
    message = say(
        lang,
        "detour",
        added=counted(lang, extra, "move"),
        disk=disk_name(better.disk, lang),
        peg=peg_name(better.move.target),
    )
    return Report(move, disk, "detour", extra, left, message)
