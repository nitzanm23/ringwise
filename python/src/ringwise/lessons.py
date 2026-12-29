"""The Academy's lessons, as data.

Six short lessons go from the one rule to the recursive plan and the four-peg puzzle. Each has
a few steps: something to read, a recursion to watch, a board to solve, and a question to answer.
A lesson's stars come from the first answer to its question and from solving its task in the
fewest moves, the same skills the coach watches in a normal game.

The lessons are written here in English. lessons() gives them in the player's language, with
the Hebrew words from lessons_he.py laid over the same steps.
"""

from __future__ import annotations

from dataclasses import dataclass, replace
from typing import Literal

from .board import Board
from .lessons_he import HEBREW
from .puzzles import Game, classic_game
from .solver import distance
from .words import Language


@dataclass(frozen=True)
class Step:
    """One step of a lesson. Which fields it uses depends on its kind."""

    kind: Literal["read", "watch", "task", "quiz"]
    title: str = ""
    paragraphs: tuple[str, ...] = ()
    # A board to look at while reading: disks, pegs, the board, and the goal peg.
    board: tuple[int, int, Board, int] | None = None
    # How many disks the recursion replays.
    disks: int = 0
    caption: str = ""
    prompt: str = ""
    game: Game | None = None
    # A task that only counts when solved in the fewest moves.
    fewest: bool = False
    question: str = ""
    options: tuple[str, ...] = ()
    answer: int = 0
    explanation: str = ""


@dataclass(frozen=True)
class Lesson:
    """One lesson of the Academy."""

    id: str
    title: str
    summary: str
    steps: tuple[Step, ...]


def from_board(game_id: str, start: Board, pegs: int, goal: int) -> Game:
    """A game that starts from a given board, for tasks that begin halfway."""
    return Game(game_id, "Lesson task", len(start), pegs, start, goal, distance(start, pegs, goal))


LESSONS: tuple[Lesson, ...] = (
    Lesson(
        "rule",
        "One rule",
        "What you may move, and what you may not.",
        (
            Step(
                "read",
                title="Move one disk at a time",
                paragraphs=(
                    "The whole stack starts on peg A. Your job is to rebuild it on the goal peg, "
                    "marked with a flag.",
                    "You can only move the top disk of a peg, and a disk can only land on an empty "
                    "peg or on a larger disk. That is the only rule.",
                    "Click a peg to lift its top disk, then click where it should go. You can also "
                    "drag it, or use the keys 1, 2, and 3.",
                ),
                board=(3, 3, (0, 0, 0), 2),
            ),
            Step(
                "task",
                title="Your first stack",
                prompt="Move the two disks to peg C.",
                game=classic_game(2, 3, "lesson-rule", "Lesson task"),
            ),
            Step(
                "quiz",
                question="Disk 3 is on top of peg A and disk 1 is on top of peg B. Can disk 3 move "
                "to peg B?",
                options=(
                    "Yes, any disk can move anywhere",
                    "No, it would land on a smaller disk",
                    "Only if peg C is full",
                ),
                answer=1,
                explanation="Disk 3 is larger than disk 1, and a disk can only land on a larger "
                "one or on an empty peg.",
            ),
        ),
    ),
    Lesson(
        "two",
        "Three moves for two",
        "The smallest plan, and why it is the smallest.",
        (
            Step(
                "read",
                title="Out of the way, across, back on top",
                paragraphs=(
                    "With two disks, the big one can only move when the small one is not on it, "
                    "and not on the peg where the big one is going.",
                    "So the small disk steps aside to the spare peg, the big disk crosses, and the "
                    "small disk lands back on top. Three moves, and no plan can do it in fewer.",
                    "Keep this pattern in mind. Every larger stack is built from it.",
                ),
                board=(2, 3, (1, 0), 2),
            ),
            Step(
                "task",
                title="Three moves, no more",
                prompt="Move the two disks to peg C in 3 moves.",
                game=classic_game(2, 3, "lesson-two", "Lesson task"),
                fewest=True,
            ),
            Step(
                "quiz",
                question="The small disk sits on the big one on peg A, and the goal is peg C. "
                "Where should the small disk go first?",
                options=("Peg B, the spare", "Peg C, the goal", "It doesn't matter"),
                answer=0,
                explanation="On peg C it would block the big disk. On peg B it is out of the way, "
                "and the big disk can go straight to C.",
            ),
        ),
    ),
    Lesson(
        "backward",
        "Think backward",
        "Start from the move that matters most.",
        (
            Step(
                "read",
                title="Find the big move",
                paragraphs=(
                    "In every solution there is one move that matters most: the largest disk "
                    "moving to the goal. It can only happen when every other disk is out of its "
                    "way.",
                    "Out of its way means one place exactly: stacked on the third peg, the one "
                    "that is neither its start nor the goal.",
                    "So instead of asking what to do now, ask what the board must look like just "
                    "before the big move, and work toward that.",
                ),
                board=(3, 3, (1, 1, 0), 2),
            ),
            Step(
                "task",
                title="Halfway there",
                prompt="The two small disks are already waiting on peg B. Finish the job on peg C, "
                "in the fewest moves.",
                game=from_board("lesson-backward", (1, 1, 0), 3, 2),
                fewest=True,
            ),
            Step(
                "quiz",
                question="Four disks start on peg A, with peg C as the goal. Where must disks 1, 2 "
                "and 3 be just before disk 4 moves?",
                options=("On peg C", "Stacked on peg B", "Spread over B and C"),
                answer=1,
                explanation="Disk 4 needs peg A clear above it and peg C empty, so all three "
                "smaller disks must be stacked on peg B.",
            ),
        ),
    ),
    Lesson(
        "recursion",
        "The plan inside the plan",
        "Recursion, and where 2^n - 1 comes from.",
        (
            Step(
                "watch",
                title="Watch the plan repeat itself",
                disks=4,
                caption="To move 4 disks, move 3 aside, move disk 4, and move the 3 back. Moving "
                "3 is the same plan with 2, and so on. The color shows how deep each move is in "
                "the plan.",
            ),
            Step(
                "read",
                title="Counting the moves",
                paragraphs=(
                    "If T(n) is the number of moves for n disks, the plan says T(n) = T(n - 1) + 1 "
                    "+ T(n - 1), which is 2 T(n - 1) + 1.",
                    "Starting from T(1) = 1, that gives 1, 3, 7, 15, 31, and so on. Each is one "
                    "less than a power of two: T(n) = 2^n - 1.",
                    "Ten disks take 1,023 moves. The legend's 64 golden disks would take about "
                    "585 billion years at one move a second.",
                ),
            ),
            Step(
                "task",
                title="Three disks, seven moves",
                prompt="Use the plan: two disks aside, the big one across, two disks back. Solve "
                "in 7 moves.",
                game=classic_game(3, 3, "lesson-recursion", "Lesson task"),
                fewest=True,
            ),
            Step(
                "quiz",
                question="How many moves does it take to solve 5 disks with 3 pegs?",
                options=("25", "31", "32"),
                answer=1,
                explanation="2^5 - 1 = 31. Or from the plan: 15 moves for 4 disks, 1 for the big "
                "one, and 15 again.",
            ),
        ),
    ),
    Lesson(
        "rhythm",
        "The small disk's rhythm",
        "A rule you can follow without counting.",
        (
            Step(
                "read",
                title="Every other move",
                paragraphs=(
                    "In the fewest-moves solution, the smallest disk moves on every odd move: the "
                    "1st, the 3rd, the 5th. On the even moves there is always exactly one legal "
                    "move that doesn't touch it.",
                    "The smallest disk also travels in a fixed circle. With an odd number of disks "
                    "it goes A, C, B, A, and so on. With an even number it goes A, B, C, A.",
                    "So you can solve any stack with two habits: move the smallest disk one step "
                    "around its circle, then make the only other move.",
                ),
            ),
            Step(
                "task",
                title="Four disks by rhythm",
                prompt="Four is even, so the smallest disk circles A, B, C. Solve in 15 moves.",
                game=classic_game(4, 3, "lesson-rhythm", "Lesson task"),
                fewest=True,
            ),
            Step(
                "quiz",
                question="You are solving 5 disks from A to C. Where does the smallest disk go on "
                "the first move?",
                options=("Peg B", "Peg C"),
                answer=1,
                explanation="Five is odd, so the smallest disk circles A, C, B, and its first move "
                "is to C.",
            ),
        ),
    ),
    Lesson(
        "four",
        "A fourth peg",
        "One more peg, far fewer moves.",
        (
            Step(
                "read",
                title="Split the stack",
                paragraphs=(
                    "With four pegs you can park some small disks on one spare peg, then move the "
                    "rest with the three pegs that are left, then bring the parked disks back.",
                    "Choosing how many to park is the whole puzzle. For 4 disks, park 1 or 2, and "
                    "the job takes 9 moves instead of 15.",
                    "This method is called Frame-Stewart. It was proven to be the best for four "
                    "pegs only in 2014.",
                ),
                board=(4, 4, (0, 0, 0, 0), 3),
            ),
            Step(
                "task",
                title="Nine moves",
                prompt="Move the four disks to peg D in 9 moves.",
                game=classic_game(4, 4, "lesson-four", "Lesson task"),
                fewest=True,
            ),
            Step(
                "quiz",
                question="Why does a fourth peg save so many moves?",
                options=(
                    "Disks can be placed on smaller disks",
                    "Part of the stack waits aside while the rest moves with three pegs",
                    "Two disks can move at once",
                ),
                answer=1,
                explanation="The rule doesn't change. The extra peg lets you split the stack, and "
                "two smaller problems cost far less than one large one.",
            ),
        ),
    ),
)


def lessons(lang: Language = "en") -> tuple[Lesson, ...]:
    """Every lesson in a language."""
    if lang == "en":
        return LESSONS
    return tuple(
        replace(
            lesson,
            title=HEBREW[lesson.id]["title"],
            summary=HEBREW[lesson.id]["summary"],
            steps=tuple(
                replace(step, **words)
                for step, words in zip(lesson.steps, HEBREW[lesson.id]["steps"], strict=True)
            ),
        )
        for lesson in LESSONS
    )


def lesson_stars(first_answer_right: bool, task_in_fewest: bool) -> int:
    """A lesson's stars: one for finishing, one for the first answer, one for the fewest moves."""
    return 1 + int(first_answer_right) + int(task_in_fewest)
