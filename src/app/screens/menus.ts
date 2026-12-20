/**
 * RingWise: the lists to choose a game from, and the screen that opens one.
 *
 * The climb shows its ten steps, locked until the one before is solved. Puzzles show the daily
 * puzzle first, then the set. The Academy lists its lessons with their stars. Each entry shows
 * the best result so far. The game screen asks the engine for the game in the URL and opens
 * PlayScreen.
 */

import type { App, Screen } from "../app";
import { h, icon, stars } from "../dom";
import type { Game } from "../engine/types";
import { PlayScreen } from "./play";

/** The header of a list screen, with the way back */
function listHeader(title: string, text: string): HTMLElement {
  return h(
    "header",
    { class: "list-header" },
    h(
      "a",
      { class: "bar-button labelled", href: "#/" },
      icon("back"),
      h("span", {}, "Menu"),
    ),
    h("div", {}, h("h1", { tabindex: -1 }, title), h("p", {}, text)),
  );
}

/** One game in a list, with its size, minimum and best result */
function gameTile(
  app: App,
  game: Game,
  label: string,
  locked = false,
): HTMLElement {
  const best = app.progress.best[game.id];
  const inner = [
    h("span", { class: "tile-label" }, label),
    h(
      "span",
      { class: "tile-size" },
      `${game.disks} disks · ${game.pegs} pegs`,
    ),
    h("span", { class: "tile-goal" }, `${game.minimum} moves`),
    locked
      ? h(
          "span",
          { class: "tile-status" },
          icon("lock"),
          "Solve the step before",
        )
      : best
        ? h(
            "span",
            { class: "tile-status" },
            stars(best.stars),
            `Best ${best.moves}`,
          )
        : h("span", { class: "tile-status" }, "Not solved yet"),
  ];
  return locked
    ? h("div", { class: "tile locked", "aria-disabled": "true" }, ...inner)
    : h(
        "a",
        { class: `tile${best ? " solved" : ""}`, href: `#/play/${game.id}` },
        ...inner,
      );
}

/** The climb: ten steps, each open once the one before is solved */
export const climbScreen: Screen = (app, root) => {
  const open = app.climbOpen;
  root.append(
    h(
      "main",
      { class: "list" },
      listHeader(
        "The climb",
        "Ten steps. Each one opens when the step before it is solved. Three stars means the fewest moves without a hint.",
      ),
      h(
        "div",
        { class: "tiles" },
        ...app.catalog.climb.map((game, index) =>
          gameTile(app, game, `Step ${index + 1}`, index >= open),
        ),
      ),
    ),
  );
};

/** Today's daily puzzle and the set of twelve */
export const puzzlesScreen: Screen = (app, root) => {
  const today = app.catalog.daily;
  root.append(
    h(
      "main",
      { class: "list" },
      listHeader(
        "Puzzles",
        "These boards start in the middle of a game, and the goal can be any peg. The coach knows the shortest way home from every position.",
      ),
      h("h2", { class: "list-section" }, "Today"),
      h("div", { class: "tiles" }, gameTile(app, today, "Daily puzzle")),
      h("h2", { class: "list-section" }, "The set"),
      h(
        "div",
        { class: "tiles" },
        ...app.catalog.puzzles.map((game, index) =>
          gameTile(app, game, `Puzzle ${index + 1}`),
        ),
      ),
    ),
  );
};

/** The Academy: the six lessons with their stars */
export const academyScreen: Screen = (app, root) => {
  root.append(
    h(
      "main",
      { class: "list" },
      listHeader(
        "Academy",
        "Six short lessons, from the one rule to the recursion behind every solution. Each has something to read, a board to solve and a question.",
      ),
      h(
        "ol",
        { class: "lessons" },
        ...app.lessons.map((lesson, index) => {
          const earned = app.progress.lessons[lesson.id];
          return h(
            "li",
            {},
            h(
              "a",
              {
                class: `lesson-card${earned ? " done" : ""}`,
                href: `#/academy/${lesson.id}`,
              },
              h("span", { class: "lesson-number" }, String(index + 1)),
              h("span", { class: "lesson-title" }, lesson.title),
              h("span", { class: "lesson-summary" }, lesson.summary),
              earned
                ? stars(earned)
                : h("span", { class: "lesson-status" }, "Not started"),
            ),
          );
        }),
      ),
    ),
  );
};

/** Where the review's Next button leads after a game */
function nextFor(app: App, game: Game): { label: string; path: string } | null {
  const { climb: steps, puzzles, limits } = app.catalog;
  const climb = /^climb-(\d+)$/.exec(game.id);
  if (climb) {
    const step = Number(climb[1]);
    return step < steps.length
      ? { label: `Step ${step + 1}`, path: `play/climb-${step + 1}` }
      : null;
  }
  const puzzle = /^puzzle-(\d+)$/.exec(game.id);
  if (puzzle) {
    const number = Number(puzzle[1]);
    return number < puzzles.length
      ? { label: `Puzzle ${number + 1}`, path: `play/puzzle-${number + 1}` }
      : { label: "All puzzles", path: "puzzles" };
  }
  if (game.id.startsWith("daily-"))
    return { label: "More puzzles", path: "puzzles" };
  const free = /^free-(\d+)-(\d)$/.exec(game.id);
  const most = free?.[2] === "4" ? limits.disksWithFourPegs : limits.disks;
  if (free && Number(free[1]) < most)
    return {
      label: `${Number(free[1]) + 1} disks`,
      path: `play/free-${Number(free[1]) + 1}-${free[2]}`,
    };
  return null;
}

/** A game, from the id in the URL */
export const playScreen: Screen = (app, root, path) => {
  const id = path[0] ?? "";
  // A locked climb step, or an id that doesn't exist, goes back to its list
  const climb = /^climb-(\d+)$/.exec(id);
  if (climb && Number(climb[1]) > app.climbOpen) {
    app.go("climb");
    return;
  }
  let screen: PlayScreen | null = null;
  let closed = false;
  void app.engine.call("game", id).then((game) => {
    if (closed) return;
    if (!game) {
      app.go(climb ? "climb" : "");
      return;
    }
    screen = new PlayScreen(app, game, { next: nextFor(app, game) });
    root.append(screen.element);
    root.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
  });
  return () => {
    closed = true;
    screen?.destroy();
  };
};
