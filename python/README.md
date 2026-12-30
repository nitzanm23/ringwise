# ringwise

The game engine of [RingWise](https://github.com/nitzanm23/ringwise), the Tower of Hanoi with a
coach. The rules, the shortest paths, the coach, the scoring, the puzzles, and the lessons are all
here, in plain Python with only the standard library. The web game runs this package in the
browser with Pyodide, and the desktop app runs it in the computer's own Python and shows the
game's page in a native window.

```bash
pip install -e ./python
ringwise solve 5                     # the fewest moves for five disks, move by move
ringwise puzzle 3                    # a puzzle from the set, and how to solve it
```

| Module         | What it does                                                                          |
| -------------- | ------------------------------------------------------------------------------------- |
| `board.py`     | What a position is, which moves are allowed, and packing a board into one number      |
| `solver.py`    | Breadth-first search from the goal: the fewest moves from every position               |
| `recursive.py` | The recursive plan with its open calls, the three-peg formula, Frame-Stewart           |
| `coach.py`     | The verdict on each move (best, detour, undo, blocked) and hints with their reasons    |
| `review.py`    | The score out of 100, its four parts with their rules, the stars, and the notes          |
| `session.py`   | One game in progress: lift and drop, undo and redo, hints, Show me                     |
| `puzzles.py`   | The climb, seeded puzzles, the daily puzzle, and free play                              |
| `lessons.py`   | The Academy's six lessons                                                              |
| `progress.py`  | Checks saved progress and settings, and records games and lessons                      |
| `engine.py`    | Every call the page makes, as JSON in and JSON out, through an allowlist               |
| `content.py`   | The self-solving board's tour, recorded for the product page                           |
| `cli.py`       | The `ringwise` command                                                                 |

## The desktop app

`desktop/` shows the game's page, built into `desktop/ui/` by `npm run build:desktop`, in a
pywebview window, and keeps progress and settings in a save file in the user's app data folder.

```bash
npm ci && npm run build:desktop      # from the repository root
pip install -e "./python[desktop]"
ringwise-desktop                     # open the game
ringwise-desktop --self-test         # check the built app without a window
```

| Module                | What it does                                                                     | Needs     |
| --------------------- | -------------------------------------------------------------------------------- | --------- |
| `desktop/app.py`      | The window, the command line, and the app's name and icon on macOS               | pywebview |
| `desktop/api.py`      | What the page calls through `window.pywebview.api`: the engine, load, save, versions | Nothing |
| `desktop/store.py`    | The save files: one JSON file per kind, written through a temporary file         | Nothing   |
| `desktop/selftest.py` | Checks the bundled page, plays a game through the engine, saves and loads        | Nothing   |

The save folder is `~/Library/Application Support/RingWise` on macOS, `%APPDATA%\RingWise` on
Windows, and `$XDG_DATA_HOME/ringwise` (or `~/.local/share/ringwise`) on Linux. `--data <folder>`
uses another folder.

```bash
pip install -e ".[dev]"
pytest && ruff check . && ruff format --check . && mypy
```
