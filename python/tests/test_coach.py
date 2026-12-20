"""RingWise: coach, session and review tests."""

from __future__ import annotations

from ringwise.board import Move, stacked
from ringwise.coach import hint, judge
from ringwise.puzzles import classic_game
from ringwise.review import Review, round_half_up
from ringwise.session import Session
from ringwise.solver import solve


def new_session(disks: int = 3) -> Session:
    return Session(classic_game(disks, 3, "t", "Test"))


# --- Judging a move ---


def test_a_shortest_route_move_is_best_with_the_moves_left() -> None:
    report = judge(stacked(3), Move(0, 2), 3, 2)
    assert (report.verdict, report.extra, report.left, report.disk) == ("best", 0, 6, 0)


def test_a_detour_counts_its_extra_moves_and_names_the_better_move() -> None:
    report = judge(stacked(3), Move(0, 1), 3, 2)
    assert (report.verdict, report.extra) == ("detour", 1)
    assert "disk 1 to peg C" in report.message


def test_taking_back_the_last_move_is_told_apart_from_a_detour() -> None:
    report = judge((2, 0, 0), Move(2, 0), 3, 2, previous=Move(0, 2))
    assert (report.verdict, report.extra) == ("undo", 2)


def test_a_blocked_move_is_explained() -> None:
    report = judge((1, 0), Move(0, 1), 3, 2)
    assert report.verdict == "blocked"
    assert report.message == "Disk 2 can't go on disk 1, which is smaller."


def test_the_move_that_brings_the_largest_disk_home_is_marked() -> None:
    assert "largest disk is home" in judge((1, 1, 0), Move(0, 2), 3, 2).message


# --- Hints ---


def test_a_hint_explains_the_goal_behind_the_next_move() -> None:
    found = hint(stacked(4), 3, 2)
    assert found is not None
    assert found.move == Move(0, 1)
    assert found.plan == "disk 4 to C"
    assert "3 smaller disks wait on peg B" in found.reason


def test_a_hint_says_when_the_big_disk_is_free_to_go() -> None:
    found = hint((1, 1, 0), 3, 2)
    assert found is not None
    assert found.reason == "Disk 3 is free and peg C has room for it. Move it there."


def test_four_pegs_get_a_best_move_and_a_solved_board_gets_none() -> None:
    found = hint(stacked(5), 4, 3)
    assert found is not None
    assert found.left == 13
    assert judge(stacked(5), found.move, 4, 3).verdict == "best"
    assert hint(stacked(3, 2), 3, 2) is None


# --- The session ---


def test_a_game_is_played_to_the_end_by_lifting_and_dropping() -> None:
    session = new_session()
    assert session.select(2).kind == "empty"
    lifted = session.select(0)
    assert (lifted.kind, lifted.peg, lifted.disk) == ("lift", 0, 0)
    assert session.select(0).kind == "cancel"
    for move in solve(session.board, 3, 2):
        session.select(move.source)
        session.select(move.target)
    assert session.solved
    assert session.moves == 7
    assert session.select(0).kind == "done"


def test_blocked_tries_stay_in_the_log_but_off_the_board() -> None:
    session = new_session(2)
    session.move(Move(0, 1))
    assert session.move(Move(0, 1)).verdict == "blocked"
    assert session.board == (1, 0)
    assert session.moves == 1
    assert len(session.reports) == 2


def test_undo_is_free_and_redo_makes_the_same_move() -> None:
    session = new_session()
    session.move(Move(0, 1))
    session.move(Move(0, 2))
    undone = session.undo()
    assert undone is not None and undone.move == Move(0, 2)
    assert (session.board, session.moves, session.undos) == ((1, 0, 0), 1, 1)
    redone = session.redo()
    assert redone is not None and redone.move == Move(0, 2)
    assert session.board == (1, 2, 0)
    session.move(Move(1, 2))
    assert not session.can_redo


def test_hints_are_counted_and_restart_starts_clean() -> None:
    session = new_session()
    session.select(0)
    session.ask_hint()
    assert session.held is None
    session.move(Move(0, 2))
    session.restart()
    assert (session.hints, session.undos, session.held, session.reports) == (0, 0, None, [])
    assert session.board == (0, 0, 0)


def test_show_me_plays_the_coachs_move_and_marks_the_game_watched() -> None:
    session = new_session()
    step = session.demo_step()
    assert step is not None
    found, report = step
    assert report.move == found.move and report.verdict == "best"
    assert session.watched
    session.restart()
    assert not session.watched


# --- The review ---


def play(moves: list[Move], hints: int = 0) -> Review:
    session = new_session()
    for _ in range(hints):
        session.ask_hint()
    for move in moves:
        session.move(move)
    return session.review()


def test_the_fewest_moves_on_your_own_score_100_and_three_stars() -> None:
    result = play(solve((0, 0, 0), 3, 2))
    assert (result.score, result.stars, result.moves, result.minimum) == (100, 3, 7, 7)
    assert [part.points for part in result.parts] == [30, 40, 20, 10]
    assert "try 4 disks" in result.notes[0]


def test_a_slower_solve_is_scored_by_its_rules_and_the_first_detour_named() -> None:
    result = play([Move(0, 1), Move(1, 2), *solve((2, 0, 0), 3, 2)])
    assert (result.moves, result.stars) == (8, 2)
    assert result.parts[1].points == round_half_up(40 * 7 / 8)
    assert result.notes[0] == "The first detour was move 1, disk 1 to peg B. It added 1 move."


def test_hints_take_the_help_points_down_and_keep_three_stars_off() -> None:
    result = play(solve((0, 0, 0), 3, 2), hints=1)
    assert result.parts[3].points == 5
    assert result.stars == 2
    assert result.headline == "Solved in the fewest moves, 7, with 1 hint."


def test_an_unsolved_game_gets_no_score_and_no_stars() -> None:
    result = play([Move(0, 2)])
    assert (result.score, result.stars) == (0, 0)
    assert "Not solved" in result.headline


def test_rounding_goes_half_up_like_the_page() -> None:
    assert [round_half_up(x) for x in (0.5, 1.5, 2.5, 35.49)] == [1, 2, 3, 35]
