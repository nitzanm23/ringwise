"""A check of the packaged app that needs no window: the release workflow runs it on each build.

It checks that the built game is inside the app, with every script and style its page loads,
then plays a whole game through the same calls the page makes and checks its review, and writes
and reads back a save. A file missing from the installer fails here instead of on someone's
computer.
"""

from __future__ import annotations

import json
import re
import sys
import tempfile
from pathlib import Path
from typing import Any

from ..recursive import recursive_plan
from .api import DesktopApi
from .store import Store


def page_files(ui: Path) -> list[Path]:
    """The scripts and styles the game's page links to, as files in the ui folder."""
    html = (ui / "index.html").read_text(encoding="utf-8")
    links = re.findall(r'(?:src|href)="\./([^"]+\.(?:js|css))"', html)
    return [ui / link for link in links]


def play_a_game(api: DesktopApi) -> bool:
    """Plays step 1 of the climb in the fewest moves, through call(), and checks the review."""

    def call(name: str, *args: object) -> Any:
        """One engine call, the way the page makes it: JSON in, JSON out."""
        answer = api.call(name, json.dumps(args))
        assert isinstance(answer, str), answer
        return json.loads(answer)

    opened = call("start", "climb-1")
    session = opened["session"]
    for step in recursive_plan(3, 0, 2, 1):
        call("select", session, step.move.source)
        call("select", session, step.move.target)
    result = call("review", session)
    return bool(result["score"] == 100 and result["stars"] == 3)


def run(ui: Path) -> int:
    """Print one line per step and return 0 when every step passed."""
    checks: list[tuple[str, bool]] = []
    page = ui / "index.html"
    checks.append(("game page", page.is_file()))
    if page.is_file():
        files = page_files(ui)
        checks.append(("page scripts and styles", bool(files) and all(f.is_file() for f in files)))
        checks.append(("brand files", (ui / "brand" / "logo-dark.svg").is_file()))
    with tempfile.TemporaryDirectory() as folder:
        api = DesktopApi(Store(Path(folder)))
        try:
            checks.append(("a game played to its review", play_a_game(api)))
        # Any failure here, of any kind, is a failed check.
        except Exception as error:
            checks.append((f"a game played to its review ({error})", False))
        saved = json.dumps({"best": {"climb-1": {"stars": 3, "moves": 7, "score": 100}}})
        checks.append(("save", api.save("progress", saved) is None))
        checks.append(("load", api.load("progress") == saved))
        checks.append(("refuse a bad save", api.save("progress", "{not json") is not None))
        checks.append(("versions", "Engine" in api.versions()))
    # A Windows app built without a console has no stdout. The exit code still tells.
    for name, passed in checks:
        if sys.stdout is not None:
            print(f"{'ok' if passed else 'FAILED'}  {name}")
    return 0 if all(passed for _, passed in checks) else 1
