"""RingWise: board, solver and recursion tests."""

from __future__ import annotations

import pytest

from ringwise.board import (
    Board,
    Move,
    apply_move,
    can_move,
    decode,
    encode,
    legal_moves,
    stacked,
    stacks,
    top_disk,
)
from ringwise.coach import goal_chain
from ringwise.recursive import frame_stewart, recursive_plan, smallest_disk_cycle
from ringwise.solver import UNSEEN, best_moves, distance, distance_table, minimum_moves, solve

# --- The board ---


def test_only_the_smallest_disk_on_a_peg_can_lift() -> None:
    board: Board = (1, 0, 1, 0)
    assert top_disk(board, 0) == 1
    assert top_disk(board, 1) == 0
    assert top_disk(board, 2) == -1
    assert stacks(board, 3) == [[3, 1], [2, 0], []]


def test_refuses_a_larger_disk_on_a_smaller_one_an_empty_source_and_a_move_in_place() -> None:
    board: Board = (1, 0)
    assert not can_move(board, Move(0, 1))
    assert can_move(board, Move(1, 0))
    assert not can_move(board, Move(2, 0))
    assert not can_move(board, Move(0, 0))


def test_a_move_returns_a_new_board() -> None:
    board = stacked(3)
    assert apply_move(board, Move(0, 2)) == (2, 0, 0)
    assert board == (0, 0, 0)


def test_every_board_packs_and_unpacks() -> None:
    assert all(encode(decode(code, 5, 4), 4) == code for code in range(4**5))


# --- Distances ---


@pytest.mark.parametrize("disks", range(1, 11))
def test_a_full_stack_on_three_pegs_takes_two_to_the_n_minus_one(disks: int) -> None:
    assert distance(stacked(disks, 0), 3, 2) == 2**disks - 1


def test_four_pegs_match_the_frame_stewart_counts() -> None:
    assert [frame_stewart(disks) for disks in range(1, 9)] == [1, 3, 5, 9, 13, 17, 25, 33]
    assert all(minimum_moves(disks, 4) == frame_stewart(disks) for disks in range(1, 9))


def test_the_search_reaches_every_position() -> None:
    distances = distance_table(6, 3, 2)
    assert UNSEEN not in distances
    # The farthest positions from a full stack on three pegs are exactly 2^n - 1 away
    assert max(distances) == 63


@pytest.mark.parametrize(
    ("board", "pegs", "goal"),
    [((2, 0, 1, 1, 0), 3, 1), ((3, 1, 0, 2, 2, 1), 4, 0), (stacked(7, 1), 3, 0)],
)
def test_solve_takes_exactly_the_distance_and_ends_on_the_goal(
    board: Board, pegs: int, goal: int
) -> None:
    moves = solve(board, pegs, goal)
    assert len(moves) == distance(board, pegs, goal)
    for move in moves:
        assert can_move(board, move)
        board = apply_move(board, move)
    assert board == stacked(len(board), goal)


def test_the_best_moves_are_exactly_the_ones_that_lower_the_distance() -> None:
    board: Board = (0, 2, 1, 0, 2)
    best = set(best_moves(board, 3, 2))
    for move in legal_moves(board, 3):
        change = distance(apply_move(board, move), 3, 2) - distance(board, 3, 2)
        assert (change == -1) == (move in best)


# --- The recursive plan ---


@pytest.mark.parametrize("disks", range(1, 9))
def test_the_recursive_plan_is_legal_and_as_short_as_the_search(disks: int) -> None:
    plan = list(recursive_plan(disks, 0, 2, 1))
    assert len(plan) == distance(stacked(disks), 3, 2)
    board = stacked(disks)
    for step in plan:
        assert top_disk(board, step.move.source) == step.disk
        assert can_move(board, step.move)
        board = apply_move(board, step.move)
    assert board == stacked(disks, 2)


def test_the_largest_disk_moves_once_with_only_the_outer_call_open() -> None:
    plan = list(recursive_plan(4, 0, 2, 1))
    big = [step for step in plan if step.disk == 3]
    assert [(step.move, len(step.calls)) for step in big] == [(Move(0, 2), 1)]
    assert max(len(step.calls) for step in plan) == 4
    assert plan[0].calls[-1].disks == 1


@pytest.mark.parametrize("disks", [4, 5])
def test_the_smallest_disk_goes_around_the_circle_the_academy_describes(disks: int) -> None:
    cycle = smallest_disk_cycle(disks, 0, 2)
    smallest = [step.move for step in recursive_plan(disks, 0, 2, 1) if step.disk == 0]
    for index, move in enumerate(smallest):
        assert move == Move(cycle[index % 3], cycle[(index + 1) % 3])


@pytest.mark.parametrize("disks", range(1, 7))
def test_the_goal_chain_always_points_at_a_shortest_move(disks: int) -> None:
    distances = distance_table(disks, 3, 2)
    for code, here in enumerate(distances):
        board = decode(code, disks, 3)
        chain = goal_chain(board, 2)
        if here == 0:
            assert chain == []
            continue
        nearest = chain[-1]
        move = Move(board[nearest.disk], nearest.peg)
        assert can_move(board, move)
        assert distances[encode(apply_move(board, move), 3)] == here - 1
