"""RingWise: the engine in Hebrew, and the templates and lessons behind it."""

from __future__ import annotations

import json
import re
from string import Formatter
from typing import Any

from ringwise.board import stacked
from ringwise.coach import hint
from ringwise.engine import Engine
from ringwise.lessons import LESSONS, lessons
from ringwise.lessons_he import HEBREW
from ringwise.progress import read_settings
from ringwise.puzzles import CLIMB, PUZZLES, climb_game, daily_game, game_title, puzzle_game
from ringwise.review import GameLog, review
from ringwise.words import NOUNS, TEXT, counted, language, say

HEBREW_LETTER = re.compile(r"[\u05d0-\u05ea]")


def fields(template: str) -> set[str]:
    return {name for _, name, _, _ in Formatter().parse(template) if name}


def call(engine: Engine, name: str, *args: object) -> Any:
    return json.loads(engine.call(name, json.dumps(args)))


def test_every_template_has_a_hebrew_partner_with_the_same_values() -> None:
    assert TEXT["en"].keys() == TEXT["he"].keys()
    assert NOUNS["en"].keys() == NOUNS["he"].keys()
    for key, english in TEXT["en"].items():
        # English starts some sentences with "Disk", Hebrew has no capitals to start with.
        assert fields(TEXT["he"][key]) <= fields(english) | {"disk"}, key
        assert HEBREW_LETTER.search(TEXT["he"][key]), key


def test_counts_read_naturally_in_both_languages() -> None:
    assert counted("en", 1, "move") == "1 move"
    assert counted("en", 3, "try") == "3 tries"
    assert counted("he", 1, "disk") == "דיסקית אחת"
    assert counted("he", 4, "move") == "4 מהלכים"
    assert language("he") == "he" and language("fr") == "en"


def test_the_coach_explains_in_hebrew() -> None:
    found = hint(stacked(3), 3, 2, "he")
    assert found is not None
    assert found.plan == "דיסקית 3 למוט C"
    assert found.reason == (
        "דיסקית 3 צריכה להגיע למוט C, ולכן קודם שתי הדיסקיות הקטנות ממנה מחכות על מוט B. "
        "הבא בתור: דיסקית 1 למוט C."
    )
    english = hint(stacked(3), 3, 2)
    assert english is not None and english.reason.startswith("Disk 3 has to reach peg C")


def test_the_review_scores_the_same_and_speaks_hebrew() -> None:
    log = GameLog(disks=3, pegs=3, minimum=7, solved=True, hints=1)
    english, hebrew = review(log), review(log, "he")
    assert [p.points for p in english.parts] == [p.points for p in hebrew.parts]
    assert hebrew.parts[0].label == "פתרון"
    assert "רמז אחד" in hebrew.parts[3].rule
    assert hebrew.notes == [say("he", "hints")]


def test_every_lesson_and_step_has_its_hebrew() -> None:
    assert [lesson.id for lesson in LESSONS] == list(HEBREW)
    for english, hebrew in zip(LESSONS, lessons("he"), strict=True):
        assert HEBREW_LETTER.search(hebrew.title) and HEBREW_LETTER.search(hebrew.summary)
        for step, translated in zip(english.steps, hebrew.steps, strict=True):
            assert len(translated.paragraphs) == len(step.paragraphs)
            assert len(translated.options) == len(step.options)
            assert (translated.game, translated.answer, translated.board) == (
                step.game,
                step.answer,
                step.board,
            )
            for name in ("title", "caption", "prompt", "question", "explanation"):
                text = getattr(translated, name)
                assert bool(text) == bool(getattr(step, name)), (english.id, name)
                assert not text or HEBREW_LETTER.search(text), (english.id, name)
            for text in translated.paragraphs:
                assert HEBREW_LETTER.search(text)
    assert lessons("en") is LESSONS


def test_games_keep_their_english_titles_and_get_hebrew_names() -> None:
    games = [climb_game(i) for i in range(len(CLIMB))]
    games += [puzzle_game(i) for i in range(len(PUZZLES))] + [daily_game("2026-12-24")]
    assert all(game_title(game) == game.title for game in games)
    assert game_title(climb_game(0), "he") == "שלב 1: 3 דיסקיות, 3 מוטות"
    assert game_title(puzzle_game(3), "he") == "חידה 4"


def test_the_engine_answers_in_the_language_it_was_given() -> None:
    engine = Engine()
    assert call(engine, "set_language", "he") == "he"
    catalog = call(engine, "catalog", "2026-12-24")
    assert catalog["climb"][0]["title"] == "שלב 1: 3 דיסקיות, 3 מוטות"
    assert call(engine, "lessons")[0]["title"] == "כלל אחד"
    started = call(engine, "start", "climb-1")
    dropped = call(engine, "select", started["session"], 0)
    dropped = call(engine, "select", started["session"], 2)
    assert dropped["selection"]["report"]["message"] == "מהלך מיטבי. נותרו 6."
    assert call(engine, "set_language", "xx") == "en"


def test_saved_history_is_named_in_the_current_language() -> None:
    engine = Engine()
    entry = {
        "id": "climb-2",
        "title": "Step 2: 4 disks, 3 pegs",
        "date": "2026-12-24",
        "moves": 15,
        "minimum": 15,
        "score": 100,
        "stars": 3,
    }
    call(engine, "set_language", "he")
    saved = call(engine, "read_progress", {"history": [entry]})
    assert saved["history"][0]["title"] == "שלב 2: 4 דיסקיות, 3 מוטות"


def test_the_language_setting_starts_on_auto_and_keeps_a_pick() -> None:
    assert read_settings({})["language"] == "auto"
    assert read_settings({"language": "he"})["language"] == "he"
    assert read_settings({"language": "fr"})["language"] == "auto"
