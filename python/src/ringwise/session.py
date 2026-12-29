"""One game in progress, without any screen.

The session holds the board, the lifted peg, the moves made with the coach's report on each, and
the hints and undos used. The game screen sends it clicks and keys and draws what it returns.
Undo is free: an undone move leaves the count, and only the undo itself is noted for the review.
Blocked tries stay in the log, since they say something about the placing. The coach and the
review write in the session's language.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

from .board import Board, Move, apply_move, is_solved, top_disk
from .coach import Hint, Report, hint, judge
from .puzzles import Game
from .review import GameLog, Review, moves_made, review
from .solver import distance
from .words import Language


@dataclass(frozen=True)
class Selection:
    """What a click on a peg did: lift, drop (with the report), cancel, empty, or done."""

    kind: Literal["lift", "drop", "cancel", "empty", "done"]
    peg: int
    disk: int = -1
    report: Report | None = None


class Session:
    """A game from its first board to the goal."""

    def __init__(self, game: Game, lang: Language = "en") -> None:
        self.game = game
        self.lang: Language = lang
        self.board: Board = game.start
        self.held: int | None = None
        self.reports: list[Report] = []
        self.hints = 0
        self.undos = 0
        self.watched = False
        self._redo: list[Report] = []

    @property
    def solved(self) -> bool:
        """Whether every disk is on the goal peg."""
        return is_solved(self.board, self.game.goal)

    @property
    def left(self) -> int:
        """The fewest moves left from the current board."""
        return distance(self.board, self.game.pegs, self.game.goal)

    def select(self, peg: int) -> Selection:
        """A click or key on a peg: lift its top disk, drop the lifted one, or put it back."""
        if self.solved:
            return Selection("done", peg)
        if self.held is None:
            disk = top_disk(self.board, peg)
            if disk < 0:
                return Selection("empty", peg)
            self.held = peg
            return Selection("lift", peg, disk)
        source, self.held = self.held, None
        if source == peg:
            return Selection("cancel", peg)
        report = self.move(Move(source, peg))
        return Selection("drop", peg, report.disk, report)

    def move(self, move: Move) -> Report:
        """Attempts a move, records the coach's report, and applies it when it is legal."""
        self.held = None
        report = judge(
            self.board, move, self.game.pegs, self.game.goal, self._last_move(), self.lang
        )
        self.reports.append(report)
        if report.verdict != "blocked":
            self.board = apply_move(self.board, move)
            self._redo.clear()
        return report

    def undo(self) -> Report | None:
        """Takes back the last move, or returns None when there is none."""
        self.held = None
        for index in range(len(self.reports) - 1, -1, -1):
            report = self.reports[index]
            if report.verdict == "blocked":
                continue
            del self.reports[index]
            self.board = apply_move(self.board, Move(report.move.target, report.move.source))
            self._redo.append(report)
            self.undos += 1
            return report
        return None

    def redo(self) -> Report | None:
        """Makes the last undone move again, or returns None."""
        if not self._redo:
            return None
        self.held = None
        report = self._redo.pop()
        self.reports.append(report)
        self.board = apply_move(self.board, report.move)
        return report

    @property
    def can_undo(self) -> bool:
        """Whether there is a move to take back."""
        return any(report.verdict != "blocked" for report in self.reports)

    @property
    def can_redo(self) -> bool:
        """Whether there is an undone move to make again."""
        return bool(self._redo)

    def ask_hint(self) -> Hint | None:
        """The next move with its reason, counted as help."""
        self.held = None
        found = hint(self.board, self.game.pegs, self.game.goal, self.lang)
        if found:
            self.hints += 1
        return found

    def demo_step(self) -> tuple[Hint, Report] | None:
        """Plays the coach's next move for "Show me". A game finished this way is not scored."""
        found = hint(self.board, self.game.pegs, self.game.goal, self.lang)
        if found is None:
            return None
        self.watched = True
        return found, self.move(found.move)

    def restart(self) -> None:
        """Starts the same game again from its first board."""
        self.board = self.game.start
        self.held = None
        self.reports = []
        self._redo = []
        self.hints = 0
        self.undos = 0
        self.watched = False

    @property
    def moves(self) -> int:
        """Moves on the board now: undone moves and blocked tries don't count."""
        return moves_made(self.log())

    def log(self) -> GameLog:
        """The record the review scores."""
        return GameLog(
            disks=self.game.disks,
            pegs=self.game.pegs,
            minimum=self.game.minimum,
            reports=list(self.reports),
            hints=self.hints,
            undos=self.undos,
            solved=self.solved,
        )

    def review(self) -> Review:
        """The review of the game so far."""
        return review(self.log(), self.lang)

    def _last_move(self) -> Move | None:
        for report in reversed(self.reports):
            if report.verdict != "blocked":
                return report.move
        return None
