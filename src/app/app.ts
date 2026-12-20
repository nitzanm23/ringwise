/**
 * RingWise: the app around the screens, with progress, settings, sound and routing.
 *
 * Screens are addressed by the URL hash, so the browser's back button works and a link can open
 * a game: #/ (home), #/climb, #/puzzles, #/academy, #/academy/<lesson> and #/play/<game>, where
 * a game is climb-3, puzzle-4, daily-2026-12-20 or free-5-3. Each screen is a function that
 * fills the root and returns a cleanup, which runs before the next screen opens.
 *
 * The game's rules, its content and the checks on saved data all come from the Python engine.
 * The App starts it first, then loads what every screen lists: the climb, the puzzles, today's
 * daily puzzle and the lessons.
 */

import { attract } from "./board/attract";
import { h, icon } from "./dom";
import { createEngine } from "./engine";
import type {
  Catalog,
  Engine,
  HistoryEntry,
  Lesson,
  Progress,
  Settings,
} from "./engine/types";
import { Sound } from "./sound";
import { createStore, type Store } from "./store";
import { credit } from "./ui/credit";
import { showDialog } from "./ui/dialog";

/** A screen fills the root, and returns what to undo when it closes */
export type Screen = (
  app: App,
  root: HTMLElement,
  path: string[],
) => (() => void) | void;

/** Today's date where the player is, as the engine's daily puzzles name it */
export function dayKey(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** What App needs from outside, so the tests can give it an engine and a store of their own */
export interface AppParts {
  engine?: Engine | Promise<Engine>;
  store?: Store;
}

/** Settings until the engine has checked the saved ones: the same as Python's defaults */
const STARTING_SETTINGS: Settings = {
  view: "2d",
  sound: true,
  volume: 0.6,
  motion: "system",
  coach: true,
  showLeft: true,
};

/** The game app: starts the engine, routes between screens, and keeps settings and progress */
export class App {
  progress: Progress = { best: {}, lessons: {}, history: [] };
  settings: Settings = { ...STARTING_SETTINGS };
  /** The climb, the puzzles, today's daily puzzle and the size limits */
  catalog!: Catalog;
  lessons: Lesson[] = [];
  /** How many steps of the climb are open */
  climbOpen = 1;
  engine!: Engine;
  readonly sound = new Sound();
  readonly store: Store;
  readonly root: HTMLElement;
  private screens: Record<string, Screen>;
  private parts: AppParts;
  private cleanup: (() => void) | void = undefined;
  private listeners = new Set<() => void>();
  private day = "";

  constructor(
    root: HTMLElement,
    screens: Record<string, Screen>,
    parts: AppParts = {},
  ) {
    this.root = root;
    this.screens = screens;
    this.parts = parts;
    this.store = parts.store ?? createStore();
  }

  /** Starts Python, loads the saves and the content, and opens the screen in the URL */
  async start(): Promise<void> {
    // On a first visit Python takes a few seconds to start. Meanwhile the board plays the
    // coach's recorded tour, which needs no engine, so the wait already shows the game
    let tour: ReturnType<typeof attract> | null = null;
    const showBoot = setTimeout(() => {
      tour = attract(this.motion);
      this.root.replaceChildren(
        h(
          "main",
          { class: "boot" },
          h("img", {
            class: "boot-logo",
            src: brandUrl("logo-dark.svg"),
            width: 218,
            height: 48,
            alt: "RingWise",
          }),
          tour.element,
          h(
            "p",
            { class: "boot-status", role: "status" },
            h("span", { class: "boot-ring", "aria-hidden": "true" }),
            "Starting the Python engine",
          ),
        ),
      );
    }, 250);
    const stopBoot = () => {
      clearTimeout(showBoot);
      (tour as ReturnType<typeof attract> | null)?.stop();
    };
    try {
      this.engine = await (this.parts.engine ?? createEngine());
      await this.engine.ready;
      const [saved, savedSettings] = await Promise.all([
        this.store.load("progress"),
        this.store.load("settings"),
      ]);
      const [progress, settings, lessons] = await Promise.all([
        this.engine.call("read_progress", saved),
        this.engine.call("read_settings", savedSettings),
        this.engine.call("lessons"),
        this.refreshDay(),
      ]);
      this.progress = progress;
      this.climbOpen = await this.engine.call("climb_open", progress);
      this.lessons = lessons;
      this.applySettings(settings);
    } catch (error) {
      stopBoot();
      this.root.replaceChildren(
        h(
          "main",
          { class: "boot failed" },
          h("h1", {}, "The game's Python engine didn't start"),
          h(
            "p",
            { class: "boot-detail" },
            error instanceof Error ? error.message : String(error),
          ),
          h(
            "button",
            {
              class: "button primary",
              type: "button",
              onclick: () => location.reload(),
            },
            "Try again",
          ),
        ),
      );
      return;
    }
    stopBoot();
    window.addEventListener("hashchange", () => void this.route());
    await this.route();
  }

  /** Opens a screen by its hash path, such as "play/climb-2" */
  go(path: string): void {
    const hash = `#/${path}`;
    if (location.hash === hash) this.route();
    else location.hash = hash;
  }

  /** Records a finished game through the engine, which keeps the better result, and saves */
  async recordGame(entry: HistoryEntry): Promise<void> {
    await this.saveProgress(
      await this.engine.call("record_game", this.progress, entry),
    );
  }

  /** Records a finished lesson's stars, keeping the best, and saves */
  async recordLesson(lesson: string, stars: number): Promise<void> {
    await this.saveProgress(
      await this.engine.call("record_lesson", this.progress, lesson, stars),
    );
  }

  private async saveProgress(progress: Progress): Promise<void> {
    this.progress = progress;
    this.climbOpen = await this.engine.call("climb_open", progress);
    await this.store.save("progress", progress);
  }

  /** Changes settings, saves them and tells the open screen */
  updateSettings(change: Partial<Settings>): void {
    this.applySettings({ ...this.settings, ...change });
    void this.store.save("settings", this.settings);
  }

  /** Runs a function whenever settings change, until the returned function is called */
  onSettings(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** True when moves should animate: the setting, or the system's reduced motion */
  get motion(): boolean {
    if (this.settings.motion === "full") return true;
    if (this.settings.motion === "reduced") return false;
    return !matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  /** The link back to the product page, which only the website has */
  get homePage(): string | null {
    return __DESKTOP__ ? null : new URL("../", location.href).href;
  }

  // --- Shared dialogs ---

  /** The settings dialog: view, coach, sound and motion */
  async openSettings(): Promise<void> {
    const current = this.settings;
    const row = (label: string, control: HTMLElement, note?: string) =>
      h(
        "div",
        { class: "setting" },
        h(
          "div",
          { class: "setting-text" },
          h("span", {}, label),
          note ? h("small", {}, note) : null,
        ),
        control,
      );
    const toggle = (name: keyof Settings, checked: boolean) =>
      h("input", {
        type: "checkbox",
        class: "switch",
        name,
        checked,
        "aria-label": name,
      });
    const segmented = (
      name: string,
      value: string,
      options: [string, string][],
    ) =>
      h(
        "div",
        { class: "segmented", role: "radiogroup", "aria-label": name },
        ...options.map(([key, text]) =>
          h(
            "label",
            {},
            h("input", {
              type: "radio",
              name,
              value: key,
              checked: value === key,
            }),
            h("span", {}, text),
          ),
        ),
      );
    const volume = h("input", {
      type: "range",
      name: "volume",
      min: 0,
      max: 1,
      step: 0.05,
      value: current.volume,
      "aria-label": "Volume",
    });
    const body = h(
      "div",
      { class: "settings" },
      row(
        "View",
        segmented("view", current.view, [
          ["2d", "2D"],
          ["3d", "3D"],
        ]),
        "3D needs WebGL",
      ),
      row(
        "Coach after each move",
        toggle("coach", current.coach),
        "Says if a move was best and why",
      ),
      row("Show moves left", toggle("showLeft", current.showLeft)),
      row("Sound", toggle("sound", current.sound)),
      row("Volume", volume),
      row(
        "Motion",
        segmented("motion", current.motion, [
          ["system", "System"],
          ["full", "Full"],
          ["reduced", "Reduced"],
        ]),
      ),
    );
    // Changes apply as they are made, so the board behind the dialog shows them at once
    body.addEventListener("input", () => {
      const read = (name: string) =>
        body.querySelector<HTMLInputElement>(`[name="${name}"]`)!;
      const radio = (name: string) =>
        body.querySelector<HTMLInputElement>(`[name="${name}"]:checked`)!.value;
      this.updateSettings({
        view: radio("view") as Settings["view"],
        motion: radio("motion") as Settings["motion"],
        coach: read("coach").checked,
        showLeft: read("showLeft").checked,
        sound: read("sound").checked,
        volume: Number(read("volume").value),
      });
    });
    await showDialog(this.root, {
      title: "Settings",
      body,
      actions: [{ value: "done", label: "Done", tone: "primary" }],
    });
  }

  /** About: versions, the source code, and the credit lines */
  async openAbout(): Promise<void> {
    const versions = {
      RingWise: __APP_VERSION__,
      ...(await this.engine.ready),
    };
    const body = h(
      "div",
      { class: "about" },
      h("img", {
        class: "about-logo",
        src: brandUrl("logo-dark.svg"),
        width: 218,
        height: 48,
        alt: "",
      }),
      h(
        "p",
        {},
        "The Tower of Hanoi with a coach that explains every move, and an Academy that teaches the plan behind it.",
      ),
      h(
        "dl",
        { class: "versions" },
        ...Object.entries(versions).flatMap(([name, version]) => [
          h("dt", {}, name),
          h("dd", {}, version),
        ]),
      ),
      h(
        "a",
        {
          class: "text-link",
          href: "https://github.com/nitzanm23/ringwise",
          target: "_blank",
          rel: "noopener noreferrer",
        },
        "Source code on GitHub",
        icon("external"),
      ),
      credit("about-credit"),
    );
    await showDialog(this.root, {
      title: "About RingWise",
      body,
      actions: [{ value: "close", label: "Close", tone: "primary" }],
    });
  }

  /** Asks for a free game's size, then opens it */
  async openFreePlay(): Promise<void> {
    const disks = h("input", {
      type: "range",
      name: "disks",
      min: 1,
      max: this.catalog.limits.disks,
      value: 5,
      "aria-label": "Disks",
    });
    const output = h("output", { class: "free-count" }, "5 disks");
    const body = h(
      "div",
      { class: "free-play" },
      h("label", { class: "free-label" }, "Disks", output),
      disks,
      h(
        "div",
        { class: "segmented", role: "radiogroup", "aria-label": "Pegs" },
        ...[3, 4].map((pegs) =>
          h(
            "label",
            {},
            h("input", {
              type: "radio",
              name: "pegs",
              value: pegs,
              checked: pegs === 3,
            }),
            h("span", {}, `${pegs} pegs`),
          ),
        ),
      ),
      h(
        "p",
        { class: "free-note" },
        `Four pegs go up to ${this.catalog.limits.disksWithFourPegs} disks.`,
      ),
    );
    const sync = () => {
      const pegs = Number(
        body.querySelector<HTMLInputElement>('[name="pegs"]:checked')!.value,
      );
      const { limits } = this.catalog;
      disks.max = String(pegs === 4 ? limits.disksWithFourPegs : limits.disks);
      output.textContent = `${disks.value} ${disks.value === "1" ? "disk" : "disks"}`;
    };
    body.addEventListener("input", sync);
    const answer = await showDialog(this.root, {
      title: "Free play",
      body,
      actions: [
        { value: "cancel", label: "Cancel" },
        { value: "play", label: "Play", tone: "primary" },
      ],
    });
    if (answer !== "play") return;
    const pegs = Number(
      body.querySelector<HTMLInputElement>('[name="pegs"]:checked')!.value,
    );
    this.go(`play/free-${disks.value}-${pegs}`);
  }

  // --- Internals ---

  private applySettings(settings: Settings): void {
    this.settings = settings;
    this.sound.enabled = settings.sound;
    this.sound.setVolume(settings.volume);
    document.documentElement.classList.toggle("reduce-motion", !this.motion);
    for (const listener of this.listeners) listener();
  }

  /** Loads the catalog again when the date has changed, for a new daily puzzle */
  private async refreshDay(): Promise<void> {
    const today = dayKey(new Date());
    if (today === this.day) return;
    this.catalog = await this.engine.call("catalog", today);
    this.day = today;
  }

  private async route(): Promise<void> {
    await this.refreshDay();
    const path = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
    const screen = this.screens[path[0] ?? "home"] ?? this.screens.home!;
    if (typeof this.cleanup === "function") this.cleanup();
    this.listeners.clear();
    this.root.replaceChildren();
    this.cleanup = screen(this, this.root, path.slice(1));
    // Moving focus to the new screen's heading tells screen readers the page changed
    this.root
      .querySelector<HTMLElement>("h1, h2")
      ?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

/** The URL of a brand file, which works on the website and in the desktop build */
export const brandUrl = (file: string): string =>
  `${import.meta.env.BASE_URL}brand/${file}`;
