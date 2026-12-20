"""RingWise: command line tests."""

from __future__ import annotations

import pytest

from ringwise.cli import main


def test_solve_prints_every_move(capsys: pytest.CaptureFixture[str]) -> None:
    assert main(["solve", "3"]) == 0
    out = capsys.readouterr().out
    assert "fewest moves 7" in out
    assert "   7. disk 1 from A to C" in out


def test_four_pegs_and_a_puzzle(capsys: pytest.CaptureFixture[str]) -> None:
    main(["solve", "5", "--pegs", "4"])
    assert "fewest moves 13" in capsys.readouterr().out
    main(["puzzle", "1"])
    assert "Puzzle 1" in capsys.readouterr().out


def test_the_daily_puzzle_for_a_date(capsys: pytest.CaptureFixture[str]) -> None:
    main(["daily", "2026-12-20"])
    assert "2026-12-20" in capsys.readouterr().out


@pytest.mark.parametrize("args", [["solve", "11"], ["solve", "9", "--pegs", "4"], ["daily", "x"]])
def test_bad_input_is_refused(args: list[str]) -> None:
    with pytest.raises(SystemExit) as stop:
        main(args)
    assert stop.value.code == 2
