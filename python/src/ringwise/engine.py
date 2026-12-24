"""Every call the game makes, in JSON, the same in the browser and on the desktop.

The game's screens never touch the rules themselves. They ask this Engine: what games there are,
what a click on a peg does, what the coach says, how a game scores. In the browser a Web Worker
runs it in Pyodide, and in the desktop app pywebview calls it directly. Both go through call(),
which takes the method's name and its arguments as JSON text and answers in JSON text, and only
runs the methods listed in CALLS.

The screens set the language once with set_language. From then on every name, lesson, reason
and review comes back in it.
"""

from __future__ import annotations

import datetime
import json
import platform
from dataclasses import asdict
from typing import Any

from . import __version__, progress
from .board import MAX_DISKS, MAX_DISKS_FOUR_PEGS, stacks
from .coach import Hint, Report
from .lessons import LESSONS, Lesson, Step, lesson_stars, lessons
from .puzzles import (
    CLIMB,
    PUZZLES,
    Game,
    climb_game,
    daily_game,
    game_for,
    game_title,
    puzzle_game,
)
from .recursive import recursive_plan
from .review import Review
from .session import Selection, Session
from .words import Language, language, say

# The methods call() may run, which are all the game needs
CALLS = frozenset(
    {
        "versions",
        "set_language",
        "catalog",
        "lessons",
        "game",
        "start",
        "select",
        "undo",
        "redo",
        "hint",
        "demo_step",
        "restart",
        "review",
        "close",
        "read_progress",
        "read_settings",
        "record_game",
        "record_lesson",
        "climb_open",
        "lesson_stars",
    }
)

# Sessions kept at once: a game, a lesson task, and room for a few left open
MAX_SESSIONS = 8


def game_json(game: Game, lang: Language = "en") -> dict[str, Any]:
    """A game as the screens read it, named in the player's language."""
    return {
        "id": game.id,
        "title": game_title(game, lang),
        "disks": game.disks,
        "pegs": game.pegs,
        "start": list(game.start),
        "goal": game.goal,
        "minimum": game.minimum,
    }


def report_json(report: Report | None) -> dict[str, Any] | None:
    """A move report, with the move as from and to."""
    if report is None:
        return None
    return {
        "from": report.move.source,
        "to": report.move.target,
        "disk": report.disk,
        "verdict": report.verdict,
        "extra": report.extra,
        "left": report.left,
        "message": report.message,
    }


def hint_json(hint: Hint | None) -> dict[str, Any] | None:
    """A hint, with its move as from and to."""
    if hint is None:
        return None
    return {
        "from": hint.move.source,
        "to": hint.move.target,
        "disk": hint.disk,
        "left": hint.left,
        "plan": hint.plan,
        "reason": hint.reason,
    }


def review_json(result: Review) -> dict[str, Any]:
    """A review, part by part."""
    return asdict(result)


def step_json(step: Step, lang: Language = "en") -> dict[str, Any]:
    """A lesson step, with only the fields its kind uses."""
    if step.kind == "read":
        data: dict[str, Any] = {"title": step.title, "paragraphs": list(step.paragraphs)}
        if step.board:
            disks, pegs, board, goal = step.board
            data["board"] = {"disks": disks, "pegs": pegs, "start": list(board), "goal": goal}
        return {"kind": "read", **data}
    if step.kind == "watch":
        plan = [
            {
                "from": item.move.source,
                "to": item.move.target,
                "disk": item.disk,
                "calls": [
                    {"count": call.disks, "from": call.source, "to": call.target}
                    for call in item.calls
                ],
            }
            for item in recursive_plan(step.disks, 0, 2, 1)
        ]
        return {
            "kind": "watch",
            "title": step.title,
            "disks": step.disks,
            "caption": step.caption,
            "plan": plan,
        }
    if step.kind == "task":
        assert step.game is not None
        return {
            "kind": "task",
            "title": step.title,
            "prompt": step.prompt,
            "game": game_json(step.game, lang),
            "fewest": step.fewest,
        }
    return {
        "kind": "quiz",
        "question": step.question,
        "options": list(step.options),
        "answer": step.answer,
        "explanation": step.explanation,
    }


def lesson_json(lesson: Lesson, lang: Language = "en") -> dict[str, Any]:
    """A lesson with its steps."""
    return {
        "id": lesson.id,
        "title": lesson.title,
        "summary": lesson.summary,
        "steps": [step_json(step, lang) for step in lesson.steps],
    }


class Engine:
    """The open game sessions, and every call the game's screens make."""

    def __init__(self) -> None:
        self.lang: Language = "en"
        self._sessions: dict[int, Session] = {}
        self._next = 1
        # Lesson tasks start from these games, which aren't in the catalog
        self._lesson_games = {
            step.game.id: step.game for lesson in LESSONS for step in lesson.steps if step.game
        }

    def call(self, name: str, args: str) -> str:
        """Runs one of the CALLS with its arguments as a JSON array, and answers in JSON text."""
        if name not in CALLS:
            raise ValueError(f"Unknown call: {name}")
        result = getattr(self, name)(*json.loads(args))
        return json.dumps(result)

    # --- What there is to play ---

    def versions(self) -> dict[str, str]:
        """The engine's version and the Python it runs on."""
        return {"Engine": __version__, "Python": platform.python_version()}

    def set_language(self, lang: str) -> str:
        """Sets the language the engine answers in, "en" or "he", and returns the one it set."""
        self.lang = language(lang)
        return self.lang

    def catalog(self, day: str) -> dict[str, Any]:
        """The climb, the puzzle set, the daily puzzle for a date, and the size limits."""
        datetime.date.fromisoformat(day)
        return {
            "climb": [game_json(climb_game(i), self.lang) for i in range(len(CLIMB))],
            "puzzles": [game_json(puzzle_game(i), self.lang) for i in range(len(PUZZLES))],
            "daily": game_json(daily_game(day), self.lang),
            "limits": {"disks": MAX_DISKS, "disksWithFourPegs": MAX_DISKS_FOUR_PEGS},
        }

    def lessons(self) -> list[dict[str, Any]]:
        """Every lesson with its steps."""
        return [lesson_json(lesson, self.lang) for lesson in lessons(self.lang)]

    def game(self, game_id: str) -> dict[str, Any] | None:
        """The game for an id, or None for an id that doesn't exist."""
        found = game_for(game_id) or self._lesson_games.get(game_id)
        return game_json(found, self.lang) if found else None

    # --- Playing ---

    def start(self, game_id: str) -> dict[str, Any] | None:
        """Opens a session for a game and returns its id, the game and the first state."""
        found = game_for(game_id) or self._lesson_games.get(game_id)
        if found is None:
            return None
        session_id = self._next
        self._next += 1
        self._sessions[session_id] = Session(found, self.lang)
        while len(self._sessions) > MAX_SESSIONS:
            del self._sessions[min(self._sessions)]
        session = self._sessions[session_id]
        return {
            "session": session_id,
            "game": game_json(found, self.lang),
            "state": self._state(session),
        }

    def select(self, session_id: int, peg: int) -> dict[str, Any]:
        """A click or key on a peg: lift, drop, put back, or nothing."""
        session = self._session(session_id)
        choice: Selection = session.select(int(peg))
        return {
            "selection": {
                "kind": choice.kind,
                "peg": choice.peg,
                "disk": choice.disk,
                "report": report_json(choice.report),
            },
            "state": self._state(session),
        }

    def undo(self, session_id: int) -> dict[str, Any]:
        """Takes back the last move."""
        session = self._session(session_id)
        return {"report": report_json(session.undo()), "state": self._state(session)}

    def redo(self, session_id: int) -> dict[str, Any]:
        """Makes the last undone move again."""
        session = self._session(session_id)
        return {"report": report_json(session.redo()), "state": self._state(session)}

    def hint(self, session_id: int) -> dict[str, Any]:
        """The next move with its reason, counted as help."""
        session = self._session(session_id)
        return {"hint": hint_json(session.ask_hint()), "state": self._state(session)}

    def demo_step(self, session_id: int) -> dict[str, Any]:
        """Plays one move of "Show me", with the reason the coach gives for it."""
        session = self._session(session_id)
        step = session.demo_step()
        found, report = step if step else (None, None)
        return {
            "hint": hint_json(found),
            "report": report_json(report),
            "state": self._state(session),
        }

    def restart(self, session_id: int) -> dict[str, Any]:
        """Starts the same game again."""
        session = self._session(session_id)
        session.restart()
        return {"state": self._state(session)}

    def review(self, session_id: int) -> dict[str, Any]:
        """The review of the game so far, with every move for the move list."""
        session = self._session(session_id)
        return {
            **review_json(session.review()),
            "reports": [report_json(report) for report in session.reports],
        }

    def close(self, session_id: int) -> None:
        """Forgets a session the game no longer shows."""
        self._sessions.pop(session_id, None)

    # --- Saved data ---

    def read_progress(self, raw: object) -> dict[str, Any]:
        """Saved progress, checked entry by entry, with its history named in the language."""
        return self._named(progress.read_progress(raw))

    def read_settings(self, raw: object) -> dict[str, Any]:
        """Saved settings, checked value by value."""
        return progress.read_settings(raw)

    def record_game(self, saved: object, entry: dict[str, Any]) -> dict[str, Any]:
        """Progress with a finished game added."""
        return self._named(progress.record_game(progress.read_progress(saved), entry))

    def record_lesson(self, saved: object, lesson_id: str, stars: int) -> dict[str, Any]:
        """Progress with a finished lesson added."""
        return self._named(progress.record_lesson(progress.read_progress(saved), lesson_id, stars))

    def climb_open(self, saved: object) -> int:
        """How many steps of the climb are open."""
        return progress.climb_open(progress.read_progress(saved))

    def lesson_stars(self, first_answer_right: bool, task_in_fewest: bool) -> int:
        """A lesson's stars."""
        return lesson_stars(bool(first_answer_right), bool(task_in_fewest))

    # --- Internals ---

    def _named(self, saved: dict[str, Any]) -> dict[str, Any]:
        """Progress whose history names each game in the language, whatever it was saved in."""
        history = []
        for entry in saved["history"]:
            found = game_for(entry["id"]) or self._lesson_games.get(entry["id"])
            history.append({**entry, "title": game_title(found, self.lang)} if found else entry)
        return {**saved, "history": history}

    def _session(self, session_id: int) -> Session:
        session = self._sessions.get(int(session_id))
        if session is None:
            raise ValueError(say(self.lang, "closed"))
        return session

    @staticmethod
    def _state(session: Session) -> dict[str, Any]:
        return {
            "board": list(session.board),
            "stacks": stacks(session.board, session.game.pegs),
            "held": session.held,
            "moves": session.moves,
            "left": session.left,
            "solved": session.solved,
            "canUndo": session.can_undo,
            "canRedo": session.can_redo,
            "hints": session.hints,
            "undos": session.undos,
            "watched": session.watched,
        }
