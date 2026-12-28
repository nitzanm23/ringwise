"""The recursive solution, as the Academy teaches it.

To carry n disks from one peg to another: carry the n - 1 smaller disks out of the way to the
spare peg, move the largest disk, then carry the n - 1 disks back on top of it. Each step comes
with the calls that are open when it happens, so a lesson can show "carry 3 disks" holding
"carry 2 disks" inside it. The tests check that this gives the same count as the search.
"""

from __future__ import annotations

from collections.abc import Iterator
from typing import NamedTuple

from .board import Move


class Call(NamedTuple):
    """One open call of the plan: carry this many disks from source to target."""

    disks: int
    source: int
    target: int


class PlanStep(NamedTuple):
    """One move of the plan, the disk it moves, and the calls open at that moment."""

    move: Move
    disk: int
    calls: tuple[Call, ...]


def recursive_plan(
    count: int, source: int, target: int, spare: int, calls: tuple[Call, ...] = ()
) -> Iterator[PlanStep]:
    """Yields the plan for moving disks 0 to count - 1 from source to target."""
    if count == 0:
        return
    open_calls = (*calls, Call(count, source, target))
    yield from recursive_plan(count - 1, source, spare, target, open_calls)
    yield PlanStep(Move(source, target), count - 1, open_calls)
    yield from recursive_plan(count - 1, spare, target, source, open_calls)


def three_peg_minimum(disks: int) -> int:
    """The minimum for three pegs, from T(n) = 2 T(n - 1) + 1 with T(0) = 0."""
    return int(2**disks - 1)


def frame_stewart(disks: int) -> int:
    """The Frame-Stewart count for four pegs.

    Move k disks aside using all four pegs, the other n - k with three pegs, and the k disks
    back, choosing the best k. It is proven optimal for four pegs (Bousch, 2014), and the tests
    compare it with the search.
    """
    best = [0]
    for n in range(1, disks + 1):
        best.append(min(2 * best[k] + three_peg_minimum(n - k) for k in range(n)))
    return best[disks]


def smallest_disk_cycle(disks: int, source: int, target: int) -> list[int]:
    """The circle the smallest disk travels in the fewest-moves three-peg solution."""
    spare = 3 - source - target
    # With an odd number of disks the smallest disk goes straight to the goal first.
    return [source, target, spare] if disks % 2 == 1 else [source, spare, target]
