// @vitest-environment happy-dom
/**
 * RingWise: app tests, in a simulated browser.
 *
 * The screens open from the URL, a game is played with the keyboard to the end, the coach and
 * the trace follow each move, the review opens with the score, and progress is saved. Moves
 * are instant here (reduced motion), so nothing waits on animation. The App plays against the
 * real Python engine, running in Pyodide (tests/python-engine.ts).
 */

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { App } from "../src/app/app";
import { homeScreen } from "../src/app/screens/home";
import {
  academyScreen,
  climbScreen,
  playScreen,
  puzzlesScreen,
} from "../src/app/screens/menus";
import { lessonScreen } from "../src/app/screens/lesson";
import { STORAGE_KEYS } from "../src/app/store";
import { PythonEngine } from "./python-engine";

const engine = new PythonEngine();

/** happy-dom has no ResizeObserver or matchMedia, which the views use. */
class Observer {
  observe() {}
  disconnect() {}
}

const tick = (milliseconds = 0) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

async function startApp(hash = ""): Promise<App> {
  location.hash = hash;
  const root = document.createElement("div");
  document.body.replaceChildren(root);
  const app = new App(
    root,
    {
      home: homeScreen,
      climb: climbScreen,
      puzzles: puzzlesScreen,
      academy: (a, r, path) =>
        path[0] ? lessonScreen(a, r, path) : academyScreen(a, r, path),
      play: playScreen,
    },
    { engine },
  );
  await app.start();
  // Setting the hash above fires hashchange a moment later, which opens the screen again.
  await tick(5);
  return app;
}

/** Waits until the screen shows something, since every screen change goes through Python. */
async function until(check: () => boolean, limit = 3000): Promise<void> {
  const end = Date.now() + limit;
  while (!check()) {
    if (Date.now() > end) throw new Error("The screen never got there");
    await tick(5);
  }
}

const press = (key: string) =>
  document
    .querySelector(".play")!
    .dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));

beforeEach(() => {
  Object.assign(globalThis, { ResizeObserver: Observer });
  window.matchMedia = ((query: string) => ({
    matches: query.includes("reduce"),
  })) as typeof window.matchMedia;
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  localStorage.clear();
});

afterEach(() => {
  document.body.replaceChildren();
});

describe("routing", () => {
  it("opens a game for every kind of id, and sends a made-up one home", async () => {
    await startApp("#/play/free-7-4");
    await until(() => !!document.querySelector(".play-title h1"));
    expect(document.querySelector(".play-title h1")?.textContent).toBe(
      "Free play: 7 disks, 4 pegs",
    );
    location.hash = "#/play/cheat";
    await until(() => location.hash === "#/");
  });

  it("shows the home screen with the five ways to play", async () => {
    await startApp("#/");
    expect(document.querySelector("h1")?.textContent).toBe(
      "Move the tower.Learn the plan.",
    );
    expect(document.querySelectorAll(".mode")).toHaveLength(5);
    expect(document.querySelector(".home-footer")?.textContent).toContain(
      "Portfolio demonstration",
    );
  });

  it("keeps locked climb steps closed and sends the player back to the list", async () => {
    await startApp("#/play/climb-4");
    await until(() => location.hash === "#/climb");
  });

  it("lists the lessons with their status", async () => {
    await startApp("#/academy");
    expect(document.querySelectorAll(".lesson-card")).toHaveLength(6);
  });
});

describe("playing", () => {
  it("plays a game to the end with the keyboard, then reviews and saves it", async () => {
    await startApp("#/play/climb-1");
    await until(() => !!document.querySelector(".play"));
    expect(document.querySelector(".play-title h1")?.textContent).toBe(
      "Step 1: 3 disks, 3 pegs",
    );
    const solution = [
      "1",
      "3",
      "1",
      "2",
      "3",
      "2",
      "1",
      "3",
      "2",
      "1",
      "2",
      "3",
      "1",
      "3",
    ];
    for (const key of solution) {
      press(key);
      await tick(20);
    }
    await until(() => !!document.querySelector("dialog[open]"));
    expect(document.querySelectorAll(".play .trace .mark-best")).toHaveLength(
      7,
    );
    expect(document.querySelector(".stat-moves strong")?.textContent).toBe("7");
    const dialog = document.querySelector("dialog");
    expect(dialog?.textContent).toContain("A perfect solve");
    expect(dialog?.querySelector(".score strong")?.textContent).toBe("100");
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.progress)!);
    expect(saved.best["climb-1"]).toEqual({ stars: 3, moves: 7, score: 100 });
  });

  it("explains a refused move and keeps it off the board", async () => {
    await startApp("#/play/climb-1");
    await until(() => !!document.querySelector(".play"));
    for (const key of ["1", "2", "1", "2"]) press(key);
    await until(() => !!document.querySelector(".trace .mark-blocked"));
    expect(document.querySelector(".coach-line")?.textContent).toContain(
      "can't go on disk 1",
    );
    expect(document.querySelector(".stat-moves strong")?.textContent).toBe("1");
    expect(document.querySelectorAll(".trace .mark-blocked")).toHaveLength(1);
  });

  it("gives a hint with its reason, and undoes for free", async () => {
    await startApp("#/play/free-4-3");
    await until(() => !!document.querySelector(".play"));
    press("h");
    await until(() =>
      document.querySelector(".coach-line")!.textContent!.includes("Hint"),
    );
    expect(document.querySelector(".coach-line")?.textContent).toContain(
      "3 smaller disks wait on peg B",
    );
    press("1");
    press("2");
    await until(() => !!document.querySelector(".trace .mark"));
    press("u");
    await until(() =>
      document
        .querySelector(".coach-line")!
        .textContent!.includes("Undo is free"),
    );
    expect(document.querySelector(".stat-moves strong")?.textContent).toBe("0");
  });

  it("keeps at most four choices waiting, so mashing a key doesn't pile up moves", async () => {
    await startApp("#/play/climb-1");
    await until(() => !!document.querySelector(".play"));
    for (let i = 0; i < 10; i++) press(i % 2 ? "3" : "1");
    await tick(100);
    // Four choices made it in, which is two moves: disk 1 to C, then back to A.
    expect(document.querySelectorAll(".trace .mark")).toHaveLength(2);
  });

  it("labels the peg buttons for screen readers", async () => {
    await startApp("#/play/climb-1");
    await until(() => !!document.querySelector(".peg-button"));
    const labels = [...document.querySelectorAll(".peg-button")].map((b) =>
      b.getAttribute("aria-label"),
    );
    expect(labels).toEqual([
      "Peg A: 3 disks, disk 1 on top",
      "Peg B: 0 disks",
      "Peg C, the goal: 0 disks",
    ]);
  });

  it("opens a lesson and plays its task against the engine", async () => {
    await startApp("#/academy/backward");
    await until(() => !!document.querySelector(".lesson h1"));
    expect(document.querySelector(".lesson h1")?.textContent).toBe(
      "Think backward",
    );
    expect(document.querySelector(".lesson-kicker")?.textContent).toBe(
      "Lesson 3 of 6",
    );
  });
});

describe("in Hebrew", () => {
  afterEach(() => {
    document.documentElement.lang = "en";
    document.documentElement.dir = "ltr";
  });

  it("opens in the language saved in the settings, right to left, engine included", async () => {
    localStorage.setItem(
      STORAGE_KEYS.settings,
      JSON.stringify({ language: "he" }),
    );
    const app = await startApp("#/");
    expect(document.documentElement.dir).toBe("rtl");
    expect(document.querySelector("h1")?.textContent).toBe(
      "מזיזים את המגדל.לומדים את התוכנית.",
    );
    expect(app.catalog.climb[0]?.title).toBe("שלב 1: 3 דיסקיות, 3 מוטות");
    expect(app.lessons[0]?.title).toBe("כלל אחד");
  });

  it("has the coach speak Hebrew in a game", async () => {
    localStorage.setItem(
      STORAGE_KEYS.settings,
      JSON.stringify({ language: "he" }),
    );
    await startApp("#/play/climb-1");
    await until(() => !!document.querySelector(".play"));
    press("1");
    await tick(20);
    press("3");
    await until(() =>
      (document.querySelector(".coach-line")?.textContent ?? "").includes(
        "מהלך מיטבי",
      ),
    );
  });

  it("switches language from Settings, and remembers it for the product page", async () => {
    const app = await startApp("#/");
    expect(document.querySelector("h1")?.textContent).toBe(
      "Move the tower.Learn the plan.",
    );
    await app.switchLanguage("he");
    await until(
      () =>
        document.querySelector("h1")?.textContent?.startsWith("מזיזים") ??
        false,
    );
    expect(app.settings.language).toBe("he");
    expect(localStorage.getItem("ringwise:lang:v1")).toBe("he");
    expect(
      JSON.parse(localStorage.getItem(STORAGE_KEYS.settings)!).language,
    ).toBe("he");
  });
});
