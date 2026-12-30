<a id="top"></a>

<div align="center">

  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./public/brand/logo-dark.svg" />
    <img src="./public/brand/logo.svg" alt="RingWise logo" width="420" />
  </picture>

  <h1>🗼 RingWise</h1>

  <h3>The Tower of Hanoi with a coach that knows the shortest way from every position, written in Python. It judges each move, explains the best one, and teaches the recursion behind it, in 2D or 3D, in the browser through Pyodide and as a desktop game for macOS and Windows.</h3>

  <p>
    <a href="https://nitzanm23.github.io/ringwise/">
      <img src="https://img.shields.io/badge/🎮_Play_Now-Live_Demo-4CAF50?style=for-the-badge" alt="Play the live demo" />
    </a>
    <a href="https://github.com/nitzanm23/ringwise/releases/latest">
      <img src="https://img.shields.io/badge/⬇️_Download-macOS_&_Windows-4FE0B0?style=for-the-badge" alt="Download the desktop game" />
    </a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Python-3776AB?logo=python&logoColor=white" alt="Python" />
    <img src="https://img.shields.io/badge/Pyodide-654FF0?logo=webassembly&logoColor=white" alt="Pyodide" />
    <img src="https://img.shields.io/badge/pywebview-3776AB?logo=python&logoColor=white" alt="pywebview" />
    <img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Three.js-000000?logo=threedotjs&logoColor=white" alt="Three.js" />
    <img src="https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white" alt="Vite" />
    <img src="https://img.shields.io/badge/PyInstaller-3776AB?logo=python&logoColor=white" alt="PyInstaller" />
    <img src="https://img.shields.io/badge/Tests-pytest_+_Vitest-0A9EDC?logo=pytest&logoColor=white" alt="Tested with pytest and Vitest" />
    <a href="https://github.com/nitzanm23/ringwise/actions/workflows/ci.yml">
      <img src="https://github.com/nitzanm23/ringwise/actions/workflows/ci.yml/badge.svg" alt="CI status" />
    </a>
  </p>

</div>

<p align="center">
  <img src="./docs/demo.gif" alt="RingWise demo: three disks, two best moves, a detour the coach points out, an undo, a hint with its reason, a switch to 3D in the middle of the game, the rest of the solve, and the review with its score" width="640" />
</p>

---

## 🎯 Overview

**RingWise** is the Tower of Hanoi, the puzzle where you carry a stack of disks from one peg to another, one disk at a time, never putting a larger disk on a smaller one. The puzzle is old. What RingWise adds is a coach that knows the exact distance to the goal from every position the board can reach, so it can say after every move whether it was the best one, how many moves a detour cost, and what the plan behind the next move is.

There are four ways to play: a climb of ten steps from 3 disks to 8 and then four pegs, a daily puzzle, twelve puzzles that start in the middle of a game, and free play with any size. Six short lessons in the Academy teach the thinking behind the solution, from the one rule to recursion and the four-peg method. Every solve ends with a review: a score out of 100 with the rule for each part written beside it, and notes on where the moves went off the shortest route.

The game is one Python package. The rules, the solver, the coach, the scoring, the puzzles, and the lessons all live in `python/src/ringwise/`, behind one JSON call. On the [website](https://nitzanm23.github.io/ringwise/app/) that package runs in the browser through Pyodide, in a Web Worker. The [desktop game](#-getting-started) runs it in the computer's own Python and shows the game in a pywebview window, packed with PyInstaller into a `.dmg` and a Windows installer. The screen itself is TypeScript, and only draws, animates, and plays sound. The `ringwise` command line solves any position from a terminal.

> **Scope:** A portfolio demonstration. The installers are not signed with a paid Apple or Microsoft certificate yet, so the first launch needs one extra click (the [product page](https://nitzanm23.github.io/ringwise/#download) shows how). The score describes one game of this puzzle. It is not a measure of intelligence, and speed never counts.

---

## 🎮 How to Play

1. **Move the stack:** Click a peg to lift its top disk, then click the peg where it should go. You can also drag the disk, tap on a phone, or use the keys 1 to 4. A disk may only land on an empty peg or on a larger disk. The goal peg is marked.
2. **Listen to the coach:** After each move a note says **Best move**, **Detour** (with the number of moves it added and the better move), **Took back**, or **Not allowed** (with the reason). Each move also leaves a colored mark in the trace under the board.
3. **Ask for help when you need it:** **Hint** shows the next move on the board and explains the plan behind it. **Undo** is free. **Show me** plays the rest of the solution with the reason for each move, and then the game is not scored.
4. **Read the review:** A solve opens the review with the score, the stars, the four parts of the score with their rules, and the coach's notes.
5. **Switch views any time:** 2D and 3D show the same game, and switching keeps everything, even a lifted disk. In 3D, drag the background to turn the board and double-click to face it again.

| Key                      | Action                                  |
| ------------------------ | --------------------------------------- |
| `1` `2` `3` `4`          | Lift from a peg, or drop on it          |
| `←` `→`, `Enter`/`Space` | Move between pegs, lift or drop         |
| `Escape`                 | Put the lifted disk back                |
| `U` or `Ctrl+Z`          | Undo                                    |
| `Shift+Ctrl+Z`           | Redo                                    |
| `H`                      | Hint, with its reason                   |
| `R`, `V`, `?`            | Start over, switch 2D and 3D, shortcuts |

---

## ✨ Features

- **A coach that knows every position:** For each puzzle size and goal, one breadth-first search from the goal gives the fewest moves from every position, up to 65,536 of them. A best move lowers that number by one. Any other move adds a known number, and the coach says which move would have been better.
- **Hints with reasons:** With three pegs, the hint follows the recursive plan: the largest disk that is out of place sets the goal, and every smaller disk has to wait on the third peg first. The hint says that in words, such as "Disk 5 has to reach peg C, so the 4 smaller disks wait on peg B first. Next: disk 1 to peg B."
- **A review you can check by hand:** Solved (30), efficiency against the fewest moves (40), placing without blocked tries (20), and playing without hints or undo (10). Each line shows its rule and the numbers that went into it.
- **The Academy:** Six lessons, each with something to read, a board to solve with the coach, and one question. One lesson replays the recursion slowly, with the plan's open steps beside the board, so "carry 3 disks" visibly contains "carry 2 disks".
- **Four ways to play:** The climb opens one step at a time. The daily puzzle is a scrambled board seeded by the date, the same for everyone. Puzzles start in the middle of a game with the goal on any peg. Free play goes from 1 to 10 disks, with three or four pegs.
- **Four pegs:** The same coach works for the four-peg puzzle, where the Frame-Stewart method (proven optimal for four pegs in 2014) needs 33 moves for 8 disks instead of 255.
- **2D and 3D:** The 2D board is SVG, with glass disks that carry their numbers. The 3D board is drawn with Three.js and loads only when it is chosen.
- **Desktop game:** A native window for macOS and Windows, with saves in the app data folder and its own icon in the Dock and on the taskbar.
- **Sound without files:** Every sound is made with the Web Audio API. Larger disks land on lower notes.
- **English and Hebrew:** The product page, the web game, and the desktop game all come in both languages, with a Hebrew product page at [`/he/`](https://nitzanm23.github.io/ringwise/he/) and a right to left game. The coach's reasons, the six lessons, and the reviews are written by the engine in Hebrew too. A first visit follows the browser's or the system's language, the choice in Settings is remembered, and the Windows installer speaks Hebrew on a Hebrew Windows.
- **Accessible:** Every peg is a real button with a label that says what is on it, the whole game works from the keyboard, the coach's notes are read out by screen readers, and reduced motion turns off the animation.

---

## 🧠 Technical Highlights

- **Distances by breadth-first search:** A board is a tuple with the peg of each disk, smallest first, which packs into one number in base 3 or 4. The search runs backwards from the goal over these numbers, since every move can be undone, and fills an `array('H')`. The largest table, 4 pegs and 8 disks (65,536 positions), takes about a quarter of a second and is cached with `functools.cache` for the rest of the session.
- **Two solvers that check each other:** The Academy's recursive solution and the coach's goal chain are tested against the breadth-first search from every three-peg position up to 6 disks, and the Frame-Stewart formula against the search for four pegs up to 8 disks.
- **One package, two ways to run it:** `engine.py` puts every call the screen makes behind `Engine.call(name, args)`: JSON in, JSON out, and only names on an allowlist. The web app runs it in a Web Worker with Pyodide, and the desktop app calls it through pywebview's `js_api`. The screen sees one `Engine` interface with two classes behind it, `BrowserEngine` and `DesktopEngine`.
- **Standard library only:** The engine needs nothing but Python itself, so Pyodide loads no extra packages. The build copies Pyodide from npm onto the site, so the page never loads Python from a CDN, and the product page doesn't load Python at all: its self-solving board plays a tour the Python coach recorded into `src/content/attract.json`, and a test fails if that file drifts from the coach.
- **Every click goes through Python, in order:** The play screen sends each choice to the engine and draws the state that comes back. Choices are chained, so a quick second click waits for the first move to land, and at most four can wait, so mashing a key doesn't pile up moves.
- **Python starts while the game is already showing:** On a first visit Pyodide takes a second or two to start. Meanwhile the boot screen plays the recorded tour, so the wait already shows what the game is.
- **One view interface:** The 2D and 3D boards implement the same `BoardView`: show a board, lift a disk, animate a move, show a hint, follow a drag, and say which peg is under the pointer. Switching views swaps one object, so the game never notices.
- **Three.js on demand:** The 3D view is a dynamic import, so the 2D game never downloads Three.js. The build check fails if Three.js ever lands in the first download. The 3D scene renders only when something moves.
- **Seeded puzzles:** Puzzles and the daily puzzle come from a small seeded random number generator (mulberry32, with 32-bit masks in Python), so puzzle 7 and today's puzzle are the same on every device, and their fewest moves come from the same distance table.
- **Saves that can't break the game:** Saved data is checked field by field by `progress.py` when it loads, and anything damaged falls back to the default. In the desktop app, Python writes each save to a temporary file and moves it into place, so a crash never leaves half a save.
- **Installers built in CI:** On a version tag, GitHub Actions builds the app with PyInstaller on macOS (Apple silicon and Intel) and Windows, runs `--self-test` on each build (the bundled game, a whole game played through the engine to its review, a save, and a load), then makes the `.dmg` images and an Inno Setup installer and publishes a release.
- **The engine speaks both languages:** The coach's reasons, the review, and the game names come from templates in `words.py`, and the lessons' Hebrew lies over the English steps in `lessons_he.py`, so the boards, tasks, and answers stay in one place. `Engine.set_language` switches every answer after it. A game keeps its English title in saved history, and the engine names it in the current language when progress loads. Tests check that every template has a Hebrew partner with the same values, and every lesson step has its Hebrew.
- **One page source, typed messages:** `index.html` is the English product page and marks its text with `data-i18n` keys. A Vite plugin (`scripts/hebrew-page.ts`) builds `/he/` from the finished English page with the Hebrew from `src/i18n/page-he.ts`, sets it right to left, and fails the build if a key has no Hebrew. The screens build themselves from typed English and Hebrew catalogs (`src/i18n/messages.ts`), so TypeScript checks that both languages take the same values. Changing the language rebuilds the open screen without reloading Python.
- **Right to left by logical sides:** The layout mirrors through `inset-inline-start` and `margin-inline-end`, arrows that point along the reading direction mirror, and the board keeps peg A on the left. Rubik follows the Latin fonts in the stack and downloads only where Hebrew shows.
- **A quiet console:** Pyodide makes a shared memory as it loads, for a sleep this project never uses, and browsers warn about that on any site that isn't cross-origin isolated, which GitHub Pages can't be. The build changes that one line so the memory is made on first use (`scripts/lazy-memory.mjs`, with a test).

---

## 🏗️ Architecture

```mermaid
flowchart LR
    package["python/src/ringwise<br/>board, solver, coach, review,<br/>session, puzzles, lessons, engine"] --> worker["src/app/engine/worker.ts<br/>Pyodide in a Web Worker"]
    package --> desktop["ringwise/desktop<br/>pywebview window, save files"]
    package --> cli["ringwise command<br/>solve, puzzle, daily"]
    package --> tour["src/content/attract.json<br/>the recorded tour"]
    worker --> screens["src/app<br/>screens, 2D and 3D views"]
    desktop --> screens
    tour --> site["index.html<br/>product page, downloads"]
```

| Part                           | Responsibility                                                                       | Runs on               |
| ------------------------------ | ------------------------------------------------------------------------------------ | --------------------- |
| `python/src/ringwise/`         | Rules, distances, the recursive plan, the coach, reviews, sessions, puzzles, lessons | Python 3.12+, Pyodide |
| `python/src/ringwise/desktop/` | The pywebview window, the save files, the API the page calls, the self-test          | macOS, Windows, Linux |
| `src/app/engine/`              | The engine's types, its browser and desktop classes, and the Pyodide worker          | Browser, desktop game |
| `src/app/screens/`             | Home, the climb, puzzles, the Academy, the play screen, and the lesson player        | Browser, desktop game |
| `src/app/board/`               | The layout both views share, the 2D view, the 3D view, the self-solving board        | Browser, desktop game |
| `src/app/ui/`                  | Dialogs, the review, the shortcuts, the credit lines, the confetti                   | Browser, desktop game |
| `src/site/`                    | The product page's self-solving board, its Menu button, and its download button      | Browser               |
| `src/i18n/`                    | The language machinery, the screens' messages, the Hebrew product page text          | Browser, desktop game |
| `packaging/`                   | The PyInstaller spec, app icons, the Windows installer, the macOS disk image         | GitHub Actions        |

### Why the screen has no UI framework

The screen is plain TypeScript, with no React. Most of what it shows is the board, which Three.js draws in 3D, or SVG in the 2D view, and both animate every move with their own code. Around it are four screens, addressed by the URL hash, and a few dialogs: each screen is a function that fills the page and returns a cleanup. A framework such as React would be the usual choice for the menus and dialogs of a larger app, and [MaskLight](https://github.com/nitzanm23/masklight#moving-the-editor-to-react-130) shows that move in 1.3.0. Here the board is the work, and the screens around it stay small enough to build directly.

---

## 🧪 Testing

**127 Python tests** with pytest, and **66 TypeScript tests** with Vitest:

```bash
cd python && pytest    # the rules, the coach, the review, the content, the engine, the desktop app
npm test               # the package inside Pyodide, the app against it in a simulated browser, the pages
```

| File                                 | What it checks                                                                                                                                                                       |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `python/tests/test_board.py`         | Board rules, encoding, 2^n - 1 and Frame-Stewart against the search, solutions from any board, the recursive plan, and the goal chain                                                |
| `python/tests/test_coach.py`         | Best moves, detours and their cost, undo and blocked moves, hints and their reasons, the session, Show me, the review's score and notes                                              |
| `python/tests/test_content.py`       | The climb, free play limits, seeded and daily puzzles, game ids, the lessons' tasks and questions, saved data with damaged entries                                                   |
| `python/tests/test_engine.py`        | Every call through `Engine.call` as JSON: the allowlist, a full game to its review, undo, redo, hints, Show me, closed sessions                                                      |
| `python/tests/test_saved_content.py` | The product page's recorded tour matches the coach, and solves both ways in the fewest moves                                                                                         |
| `python/tests/test_hebrew.py`        | Every template with a Hebrew partner, the coach, the review, and the lessons in Hebrew, the engine after set_language, history named in the language                                 |
| `python/tests/test_cli.py`           | The `ringwise` command: solve, four pegs, a puzzle, the daily puzzle, refused input                                                                                                  |
| `python/tests/test_store.py`         | Saving and loading, damaged and refused saves, no temporary files left, each system's app data folder                                                                                |
| `python/tests/test_app.py`           | The desktop API and its errors, the engine through it, the self-test on a complete and a broken build, the app's command line                                                        |
| `tests/python.test.ts`               | The package inside Pyodide, in Node, with the worker's own glue code, and the answers' shapes. The browser engine matches replies by id                                              |
| `tests/lazy-memory.test.ts`          | The change to Pyodide's shared memory, made against the real Pyodide file                                                                                                            |
| `tests/app.test.ts`                  | The app in happy-dom against the real engine in Pyodide: routing, a locked step, a full game to the review, a refused move, hints, undo, the game in Hebrew, and the language switch |
| `tests/i18n.test.ts`                 | The Hebrew product page, the first visit script, how the game picks its language, both catalogs, the tour in both languages, the font preloads                                       |
| `tests/ui.test.ts`                   | Every keyboard shortcut, the board layout, the compact board for phones, the path of a move                                                                                          |
| `tests/pages.test.ts`                | Both pages' heads, icons, the download links, the footer, the lessons as the engine names them, the sitemap, and the version in 3 places                                             |
| `tests/menu.test.ts`                 | The Menu button on narrow screens: hidden without the script, opens with focus on the first link, closes on Escape, a link, or a click outside                                       |

CI also runs Ruff and mypy in strict mode on the Python package, on Python 3.12 and 3.14.

---

## 🧰 Tech Stack

- **Python 3.12+**, standard library only, for the whole game engine
- **Pyodide 314** (Python 3.14 in WebAssembly), in a Web Worker, for the web game
- **pywebview 6** for the desktop window, **PyInstaller** for the app, **Inno Setup** for the Windows installer
- **TypeScript 6.0 (strict)** and **Vite 8** for the screen, with no UI framework
- **Three.js** for the 3D board, loaded on demand
- **Fonts:** Bricolage Grotesque and Atkinson Hyperlegible Next, and Rubik for Hebrew, self-hosted with Fontsource
- **pytest**, **Ruff**, **mypy** (strict), **Vitest** with **happy-dom**, **ESLint 10 + typescript-eslint**, **Prettier**
- **GitHub Actions:** Python checks, site checks, HTML validation, Lighthouse CI, GitHub Pages deployment, and release builds for macOS and Windows

---

## 📁 Project Structure

```text
ringwise/
├── index.html              # the product page: hero, how it plays, the coach, Academy, downloads
├── app/index.html          # the game, on the website and in the desktop app
├── python/
│   ├── src/ringwise/       # board, solver, recursive, coach, review, session, puzzles, lessons,
│   │   │                   # progress, engine (the JSON calls), content, cli, words and
│   │   │                   # lessons_he (the Hebrew)
│   │   └── desktop/        # app (window), api, store (save files), selftest, icon
│   ├── scripts/            # write_content.py: records the product page's tour
│   ├── tests/              # pytest tests
│   └── pyproject.toml      # package, Ruff, mypy, pytest settings
├── src/
│   ├── app/                # app (routing, settings, dialogs), store, sound, keys, dom
│   │   ├── engine/         # types, protocol, glue, the Pyodide worker, browser and desktop engines
│   │   ├── screens/        # home, menus (climb, puzzles, Academy), play, lesson
│   │   ├── board/          # pegs, layout, the 2D and 3D views, the self-solving board
│   │   └── ui/             # dialog, review, help, credit, confetti
│   ├── content/            # attract.json, the tour the Python coach recorded
│   ├── i18n/               # the language, the screens' messages, the Hebrew product page text
│   ├── site/               # the product page's script, Menu button, and download platform
│   └── styles/             # tokens, base, board, site, and app/ (screens, play, dialogs, narrow)
├── packaging/              # PyInstaller spec, app icons, Inno Setup script, disk image script
├── scripts/                # hebrew-page.ts, prepare-python.mjs (Pyodide into public/python/), lazy-memory.mjs, verify-build.mjs
├── tests/                  # Vitest tests
├── docs/                   # demo GIF, screenshots, signatures
├── public/                 # logo, icons, screenshots for the product page, social preview, manifest, sitemap
└── .github/                # CI and release workflows, Dependabot, html-validate, and Lighthouse settings
```

---

## 🚀 Getting Started

### The desktop game

Download it from the [releases page](https://github.com/nitzanm23/ringwise/releases/latest): a `.dmg` for macOS 14 or later (Apple silicon or Intel), or an installer for Windows 10 or 11. To run it from the source instead, build the game into the package first:

```bash
npm ci
npm run build:desktop
pip install -e "./python[desktop]"
ringwise-desktop
```

While working on the game, `npm run dev:desktop` serves it with hot reload, and `ringwise-desktop --ui http://localhost:5174/ --debug` shows it in the app's window with the real engine and save files behind it and the web inspector open. `ringwise-desktop --data <folder>` keeps the saves in another folder.

### The engine from a terminal

The package works on its own, with nothing but Python 3.12+:

```bash
pip install -e ./python
ringwise solve 5              # the fewest moves for five disks, move by move
ringwise solve 6 --pegs 4     # the same with four pegs
ringwise puzzle 3             # puzzle 3 of the set, and how to solve it
ringwise daily 2026-12-20     # the daily puzzle for a date
```

### The website and the web game

Requires Node.js 24 (see `.nvmrc`) or 22.13+:

```bash
npm ci
npm run dev
```

`npm run dev`, `npm run build`, and `npm test` first copy Pyodide from `node_modules` into `public/python/`. Then open the address Vite prints (usually `http://localhost:5173`), and `/app/` for the game.

| Command                 | Purpose                                                          |
| ----------------------- | ---------------------------------------------------------------- |
| `npm run dev`           | Development server for the product page and the web game         |
| `npm run dev:desktop`   | Development server for the desktop app's game (port 5174)        |
| `npm test`              | Run the TypeScript tests, and the package inside Pyodide         |
| `npm run check`         | Type check, ESLint, Prettier check, and tests                    |
| `npm run build`         | Type check, production build to `dist/`, and build verification  |
| `npm run build:desktop` | Build the game into `python/src/ringwise/desktop/ui/`            |
| `npm run content`       | Record the product page's tour again after a change to the coach |
| `npm run preview`       | Serve the production build                                       |

### CI, deployment & releases

Every push and pull request runs [`ci.yml`](.github/workflows/ci.yml) with two jobs. The Python job runs Ruff, mypy, and pytest on Python 3.12 and 3.14. The site job runs `npm run check`, the production build with `DEPLOY_BASE=/ringwise/`, the desktop build, `html-validate` on both pages, and Lighthouse CI, which fails the run if Accessibility, Best Practices, or SEO drop below 95, if Performance drops below 80 on the median of three runs, or if a page's JavaScript outgrows its budget. Pushes to `main` that pass both publish that same `dist/` folder to GitHub Pages.

A version tag runs [`release.yml`](.github/workflows/release.yml), which builds, self-tests, and packs the app on three runners and publishes a GitHub release. To release, raise the version in `python/pyproject.toml`, `python/src/ringwise/__init__.py`, and `package.json` (a test checks they match), then:

```bash
git tag -s v1.1.1 -m "RingWise 1.1.1" && git push origin v1.1.1
```

Dependabot opens grouped quarterly updates for npm, pip, and the workflows' actions.

---

## 📸 Screenshots

<table>
  <tr>
    <td width="64%" valign="top"><img src="./docs/screenshots/play-3d.jpg" alt="The 3D board with six disks in the middle of a game: glossy rings on brass pegs, a hint ghost on peg A, and the coach explaining that disk 6 has to reach peg C while the five smaller disks wait on peg B" width="100%" /></td>
    <td width="18%" valign="top"><img src="./docs/screenshots/mobile-play.jpg" alt="The game on a phone in 2D: four disks, a hint arc from peg B to peg A, and the coach's reason under the board" width="100%" /></td>
    <td width="18%" valign="top"><img src="./docs/screenshots/mobile-3d.jpg" alt="The game on a phone in 3D: four rings on three pegs and the coach saying Best move" width="100%" /></td>
  </tr>
</table>

<details>
  <summary>More views (2D, home, the review, a lesson, the Academy, puzzles, the product page)</summary>
  <br />
  <img src="./docs/screenshots/play-2d.jpg" alt="The 2D board with five disks: disk 2 lifted above peg C, the goal" width="49%" />
  <img src="./docs/screenshots/home.jpg" alt="The home screen: the title, a board the coach solves by itself with its reason underneath, and the five ways to play" width="49%" />
  <img src="./docs/screenshots/review.jpg" alt="The review after a solve: a score of 99, two stars, the four parts of the score with their rules, a note on the first detour, and the trace of moves" width="49%" />
  <img src="./docs/screenshots/lesson.jpg" alt="The lesson on recursion: four disks on the board, and the open steps of the plan, from carry 4 disks down to move disk 1" width="49%" />
  <img src="./docs/screenshots/academy.jpg" alt="The Academy: six lessons with their stars" width="49%" />
  <img src="./docs/screenshots/puzzles.jpg" alt="The puzzles: today's daily puzzle and the set of twelve, with sizes, fewest moves, and best results" width="49%" />
  <img src="./docs/screenshots/mobile-home.jpg" alt="The home screen on a phone" width="24%" />
  <img src="./docs/screenshots/product-page.jpg" alt="The product page: the headline Every move, explained, centered over a wide stage where the board solves itself" width="49%" />
</details>

---

## 🔭 Possible Improvements

- Signing and notarizing the installers with an Apple Developer ID and a Windows code signing certificate, so the first launch needs no extra click.
- Explained plans for four pegs, not just the best move: which disks to park, and why that many.
- A puzzle editor, to set up any position and share it as a link.
- Browser end-to-end tests (for example Playwright) that drag disks in the real 2D and 3D views.
- Caching Pyodide with a service worker, so a second visit starts Python without downloading it again.

---

## 🙏 Credits & License

- **Artwork:** The logo, the mark, and the app icon are my own design.
- **Sounds:** Made in the browser with the Web Audio API. There are no audio files.
- **Libraries:** Pyodide (MPL 2.0, with the one change in `scripts/lazy-memory.mjs` made at build time), Three.js (MIT), pywebview (BSD), PyInstaller (GPL 2.0 with an exception that allows any license for the apps it builds).
- **Fonts:** Bricolage Grotesque, Atkinson Hyperlegible Next, and Rubik (all OFL 1.1, self-hosted with [Fontsource](https://fontsource.org/)).
- **The puzzle:** The Tower of Hanoi was published by Édouard Lucas in 1883. The four-peg method is by J. S. Frame and B. M. Stewart (1941), proven optimal for four pegs by Thierry Bousch (2014).
- **License:** My own code is released under the [MIT License](LICENSE). Third-party assets above keep their own terms.

---

## 👤 About Me

<div align="center">

  <h3>NM Dev · Nitzan Mizrachi</h3>

  <p>
    <a href="https://nm-dev.com">
      <img src="https://img.shields.io/badge/Portfolio-Visit-FF5722?style=for-the-badge&logo=google-chrome&logoColor=white" alt="Visit my portfolio" />
    </a>
    <a href="https://www.linkedin.com/in/nitzan-mizrachi/">
      <img src="https://img.shields.io/badge/LinkedIn-Connect-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white" alt="Connect on LinkedIn" />
    </a>
    <a href="mailto:nitzanm23@gmail.com">
      <img src="https://img.shields.io/badge/Email-Contact-D14836?style=for-the-badge&logo=gmail&logoColor=white" alt="Contact by email" />
    </a>
    <a href="https://github.com/nitzanm23">
      <img src="https://img.shields.io/badge/GitHub-Profile-181717?style=for-the-badge&logo=github&logoColor=white" alt="View my GitHub profile" />
    </a>
  </p>

  <table align="center">
    <tr>
      <td align="center">
        <img src="./docs/branding/ascii-signature.png" alt="NM Dev ASCII signature" width="250" />
      </td>
      <td align="center">
        <img src="./docs/branding/handwritten-signature.png" alt="Nitzan Mizrachi handwritten signature" width="250" />
      </td>
    </tr>
  </table>

  <p><a href="#top">⬆ Back to top</a></p>

</div>
