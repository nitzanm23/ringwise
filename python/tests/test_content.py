"""RingWise: games, puzzles, lessons and saved data tests."""

from __future__ import annotations

import json
import re

import pytest

from ringwise.board import MAX_DISKS, MAX_DISKS_FOUR_PEGS
from ringwise.lessons import LESSONS, lesson_stars
from ringwise.progress import (
    DEFAULT_SETTINGS,
    HISTORY_SIZE,
    climb_open,
    empty_progress,
    read_progress,
    read_settings,
    record_game,
    record_lesson,
)
from ringwise.puzzles import (
    CLIMB,
    PUZZLES,
    climb_game,
    daily_game,
    free_game,
    game_for,
    puzzle_game,
    seed_from,
    seeded_random,
)
from ringwise.solver import distance

# --- Games ---


def test_every_step_of_the_climb_has_its_true_minimum() -> None:
    assert climb_game(0).minimum == 7
    assert climb_game(5).minimum == 255
    last = climb_game(len(CLIMB) - 1)
    assert (last.disks, last.pegs, last.minimum) == (8, 4, 33)
    with pytest.raises(ValueError, match="no step 11"):
        climb_game(len(CLIMB))


def test_free_play_stays_inside_the_limits() -> None:
    assert free_game(12, 3).disks == MAX_DISKS
    assert free_game(10, 4).disks == MAX_DISKS_FOUR_PEGS
    smallest = free_game(0, 3)
    assert (smallest.disks, smallest.title) == (1, "Free play: 1 disk, 3 pegs")


def test_the_same_seed_gives_the_same_numbers() -> None:
    a, b = seeded_random(seed_from("x")), seeded_random(seed_from("x"))
    first = [a(), a(), a()]
    assert [b(), b(), b()] == first
    assert all(0 <= value < 1 for value in first)


@pytest.mark.parametrize("index", range(len(PUZZLES)))
def test_every_puzzle_is_the_same_each_time_unsolved_with_an_exact_minimum(index: int) -> None:
    puzzle = puzzle_game(index)
    assert puzzle_game(index) == puzzle
    assert puzzle.minimum > 0
    assert puzzle.minimum == distance(puzzle.start, puzzle.pegs, puzzle.goal)


def test_one_daily_puzzle_per_date_with_four_pegs_on_sundays() -> None:
    assert daily_game("2026-12-20") == daily_game("2026-12-20")
    assert daily_game("2026-12-20").pegs == 4
    assert daily_game("2026-12-21").pegs == 3
    assert daily_game("2026-12-21").start != daily_game("2026-12-22").start


def test_ids_lead_back_to_their_games() -> None:
    assert game_for("climb-1") == climb_game(0)
    assert game_for("puzzle-2") == puzzle_game(1)
    assert game_for("daily-2026-12-20") == daily_game("2026-12-20")
    free = game_for("free-5-4")
    assert free is not None and (free.disks, free.pegs) == (5, 4)
    for wrong in ("climb-99", "daily-2026-13-40", "free-x", "nothing"):
        assert game_for(wrong) is None


# --- Lessons ---


def test_lessons_have_unique_ids_a_task_and_valid_answers() -> None:
    assert len({lesson.id for lesson in LESSONS}) == len(LESSONS)
    for lesson in LESSONS:
        assert any(step.kind == "task" for step in lesson.steps)
        for step in lesson.steps:
            if step.kind == "quiz":
                assert 0 <= step.answer < len(step.options)


def test_lesson_tasks_ask_for_the_move_counts_they_really_need() -> None:
    for lesson in LESSONS:
        for step in lesson.steps:
            if step.kind != "task" or step.game is None:
                continue
            game = step.game
            assert game.minimum == distance(game.start, game.pegs, game.goal)
            named = re.search(r"in (\d+) moves", step.prompt)
            if named:
                assert int(named[1]) == game.minimum


def test_lesson_text_has_no_long_dashes_or_semicolons() -> None:
    text = json.dumps([str(lesson) for lesson in LESSONS], ensure_ascii=False)
    assert not re.search("[\u2013\u2014;]", text)


def test_lessons_score_one_star_for_finishing_and_one_each_for_answer_and_fewest() -> None:
    assert lesson_stars(False, False) == 1
    assert lesson_stars(True, True) == 3


# --- Saved data ---


def entry(game_id: str, stars: int, moves: int) -> dict[str, object]:
    return {
        "id": game_id,
        "title": game_id,
        "date": "2026-12-20",
        "moves": moves,
        "minimum": 7,
        "score": 90,
        "stars": stars,
    }


def test_missing_or_broken_settings_fall_back_to_the_defaults() -> None:
    assert read_settings(None) == DEFAULT_SETTINGS
    loaded = read_settings({"view": "3d", "volume": 4, "motion": "fast", "coach": False})
    assert loaded == {**DEFAULT_SETTINGS, "view": "3d", "coach": False}
    assert read_settings({"sound": 1})["sound"] is True


def test_entries_that_dont_check_out_are_dropped() -> None:
    progress = read_progress(
        {
            "best": {"climb-1": {"stars": 3, "moves": 7, "score": 100}, "bad": {"stars": 9}},
            "lessons": {"rule": 2, "two": "three", "four": True},
            "history": [entry("climb-1", 3, 7), {"id": 4}],
        }
    )
    assert list(progress["best"]) == ["climb-1"]
    assert progress["lessons"] == {"rule": 2}
    assert len(progress["history"]) == 1
    assert read_progress("not json") == empty_progress()


def test_the_better_result_is_kept_and_the_history_is_bounded() -> None:
    progress = empty_progress()
    progress = record_game(progress, entry("climb-1", 2, 9))
    progress = record_game(progress, entry("climb-1", 1, 20))
    assert progress["best"]["climb-1"] == {"stars": 2, "moves": 9, "score": 90}
    progress = record_game(progress, entry("climb-1", 3, 7))
    assert progress["best"]["climb-1"]["moves"] == 7
    for _ in range(HISTORY_SIZE + 5):
        progress = record_game(progress, entry("x", 1, 9))
    assert len(progress["history"]) == HISTORY_SIZE


def test_the_climb_opens_one_step_at_a_time_and_lessons_keep_their_best() -> None:
    progress = empty_progress()
    assert climb_open(progress) == 1
    progress = record_game(progress, entry("climb-1", 1, 12))
    progress = record_game(progress, entry("climb-2", 1, 30))
    assert climb_open(progress) == 3
    progress = record_lesson(record_lesson(progress, "rule", 3), "rule", 1)
    assert progress["lessons"]["rule"] == 3
