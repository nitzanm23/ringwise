"""RingWise: engine tests, through the same JSON calls the page makes."""

from __future__ import annotations

import json
from typing import Any

import pytest

from ringwise import __version__
from ringwise.engine import CALLS, Engine
from ringwise.recursive import recursive_plan


def call(engine: Engine, name: str, *args: object) -> Any:
    return json.loads(engine.call(name, json.dumps(args)))


@pytest.fixture
def engine() -> Engine:
    return Engine()


def test_only_the_listed_calls_run(engine: Engine) -> None:
    with pytest.raises(ValueError, match="Unknown call"):
        engine.call("_session", "[1]")
    with pytest.raises(ValueError, match="Unknown call"):
        engine.call("__init__", "[]")
    assert all(callable(getattr(engine, name)) for name in CALLS)


def test_versions_name_the_engine_and_python(engine: Engine) -> None:
    versions = call(engine, "versions")
    assert versions["Engine"] == __version__
    assert versions["Python"].count(".") == 2


def test_the_catalog_lists_the_climb_puzzles_daily_and_limits(engine: Engine) -> None:
    catalog = call(engine, "catalog", "2026-12-20")
    assert [game["id"] for game in catalog["climb"]][:2] == ["climb-1", "climb-2"]
    assert catalog["daily"]["id"] == "daily-2026-12-20"
    assert catalog["daily"]["pegs"] == 4
    assert catalog["limits"] == {"disks": 10, "disksWithFourPegs": 8}
    with pytest.raises(ValueError):
        call(engine, "catalog", "someday")


def test_a_game_is_played_to_its_review_in_the_fewest_moves(engine: Engine) -> None:
    opened = call(engine, "start", "climb-1")
    session = opened["session"]
    assert opened["state"]["stacks"] == [[2, 1, 0], [], []]
    lifted = call(engine, "select", session, 0)
    assert lifted["selection"] == {"kind": "lift", "peg": 0, "disk": 0, "report": None}
    assert lifted["state"]["held"] == 0
    dropped = call(engine, "select", session, 2)
    assert dropped["selection"]["report"]["verdict"] == "best"
    assert dropped["selection"]["report"]["from"] == 0
    for step in list(recursive_plan(3, 0, 2, 1))[1:]:
        call(engine, "select", session, step.move.source)
        state = call(engine, "select", session, step.move.target)["state"]
    assert state["solved"] and state["moves"] == 7 and state["left"] == 0
    result = call(engine, "review", session)
    assert (result["score"], result["stars"]) == (100, 3)
    assert len(result["reports"]) == 7
    assert {report["verdict"] for report in result["reports"]} == {"best"}
    assert result["parts"][0] == {
        "label": "Solved",
        "points": 30,
        "max": 30,
        "rule": "30 for reaching the goal",
    }


def test_undo_redo_hint_show_me_and_restart_answer_with_the_new_state(engine: Engine) -> None:
    session = call(engine, "start", "climb-1")["session"]
    hint = call(engine, "hint", session)
    assert hint["hint"]["from"] == 0 and hint["state"]["hints"] == 1
    shown = call(engine, "demo_step", session)
    assert shown["report"]["verdict"] == "best" and shown["state"]["watched"]
    undone = call(engine, "undo", session)
    assert undone["report"] is not None and undone["state"]["canRedo"]
    redone = call(engine, "redo", session)
    assert redone["state"]["moves"] == 1
    restarted = call(engine, "restart", session)["state"]
    assert (restarted["moves"], restarted["hints"], restarted["watched"]) == (0, 0, False)
    assert call(engine, "undo", session)["report"] is None


def test_a_closed_or_unknown_session_is_explained(engine: Engine) -> None:
    session = call(engine, "start", "puzzle-1")["session"]
    call(engine, "close", session)
    with pytest.raises(ValueError, match="closed"):
        call(engine, "select", session, 0)
    assert call(engine, "start", "no-such-game") is None
    assert call(engine, "game", "no-such-game") is None


def test_old_sessions_are_let_go(engine: Engine) -> None:
    first = call(engine, "start", "climb-1")["session"]
    for _ in range(10):
        call(engine, "start", "climb-1")
    with pytest.raises(ValueError):
        call(engine, "review", first)


def test_lesson_tasks_start_like_any_game(engine: Engine) -> None:
    lessons = call(engine, "lessons")
    tasks = [step for lesson in lessons for step in lesson["steps"] if step["kind"] == "task"]
    for task in tasks:
        opened = call(engine, "start", task["game"]["id"])
        assert opened["game"] == task["game"]


def test_watch_steps_carry_the_plan_with_its_open_calls(engine: Engine) -> None:
    lessons = call(engine, "lessons")
    watch = next(s for lesson in lessons for s in lesson["steps"] if s["kind"] == "watch")
    plan = watch["plan"]
    assert len(plan) == 2 ** watch["disks"] - 1
    assert plan[0]["calls"][0] == {"count": watch["disks"], "from": 0, "to": 2}
    assert all(step["calls"][-1]["count"] == step["disk"] + 1 for step in plan)


def test_saved_data_is_checked_and_recorded(engine: Engine) -> None:
    assert call(engine, "read_settings", {"view": "3d", "volume": 9})["view"] == "3d"
    entry = {
        "id": "climb-1",
        "title": "Step 1",
        "date": "2026-12-20",
        "moves": 7,
        "minimum": 7,
        "score": 100,
        "stars": 3,
    }
    saved = call(engine, "record_game", {"best": {"x": {"stars": 7}}}, entry)
    assert saved["best"] == {"climb-1": {"stars": 3, "moves": 7, "score": 100}}
    assert call(engine, "climb_open", saved) == 2
    lessons = call(engine, "record_lesson", saved, "rule", 2)["lessons"]
    assert lessons == {"rule": 2}
    assert call(engine, "lesson_stars", True, False) == 2
