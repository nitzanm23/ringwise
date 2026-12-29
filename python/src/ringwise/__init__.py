"""RingWise: the Tower of Hanoi with a coach, written in Python.

The rules, the solver, the coach, the scoring, the puzzles, and the lessons all live in this
package, and engine.py puts them behind one JSON call. The web game runs this same package in
the browser with Pyodide, and the desktop app (the desktop subpackage) runs it in the computer's
own Python and shows the game's page in a native window. The page itself is TypeScript, and only
draws, animates, and plays sound.

    board, solver, recursive     the rules, the shortest paths, and the recursion behind them
    coach, review                the verdict on each move, and the review of a whole game
    session, puzzles, lessons    one game in progress, what there is to play, and the academy
    progress, engine             saved data, and the calls the page makes
"""

__version__ = "1.1.1"
