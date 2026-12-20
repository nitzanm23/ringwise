/**
 * RingWise: the play screen, for every game and for the Academy's tasks.
 *
 * It joins a game session in the Python engine (the rules, the coach and the record) to a board
 * view (2D or 3D) and to the input: click or tap a peg and then another, drag a disk, or use the
 * keys. Each choice goes to Python, and the screen draws the state Python sends back. Choices
 * run one at a time, in order, so a quick second click waits for the first move to land. After
 * each move the coach line says how it compares with the best move, and the trace under the
 * board grows by one mark per move, colored by the same verdict. "Show me" plays the rest of the
 * solution with the coach's reasons, and then the game isn't scored. A solve opens the review.
 */

import type { App } from "../app";
import { Board2D } from "../board/board2d";
import { capital, diskName, pegName, stacks } from "../board/pegs";
import type { BoardView } from "../board/view";
import type { Game, MoveReport, Review, State } from "../engine/types";
import { h, icon } from "../dom";
import { commandFor } from "../keys";
import { celebrate } from "../ui/confetti";
import { showHelp } from "../ui/help";
import { showReview } from "../ui/review";

/** How the play screen is used */
export interface PlayOptions {
  /** A lesson task: no top bar, no record, and the lesson hears about the solve */
  lesson?: boolean;
  /** Called on a solve. watched is true when "Show me" finished it, which doesn't count */
  onSolved?: (result: Review, watched: boolean) => void;
  /** Where the review's Next button goes, or nothing for no Next button */
  next?: { label: string; path: string } | null;
}

const VERDICT_TEXT: Record<MoveReport["verdict"], string> = {
  best: "Best move",
  detour: "Detour",
  undo: "Took back",
  blocked: "Not allowed",
};

/** Formats seconds as m:ss */
const clock = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

/** The state of a game before its first move, while Python opens the session */
const opening = (game: Game): State => ({
  board: game.start,
  stacks: [],
  held: null,
  moves: 0,
  left: game.minimum,
  solved: false,
  canUndo: false,
  canRedo: false,
  hints: 0,
  undos: 0,
  watched: false,
});

/** The play screen: one game, its board, the coach line and the controls */
export class PlayScreen {
  readonly element: HTMLElement;
  readonly game: Game;
  /** The last state Python sent */
  state: State;
  private app: App;
  private options: PlayOptions;
  private view: BoardView;
  private stage: HTMLElement;
  private pegButtons: HTMLButtonElement[] = [];
  private coachLine: HTMLElement;
  private trace: HTMLOListElement;
  private stats: Record<"moves" | "left" | "time", HTMLElement>;
  private actions: Record<
    "undo" | "redo" | "hint" | "show" | "restart",
    HTMLButtonElement
  >;
  private viewButtons: HTMLButtonElement[] = [];
  private session: Promise<number>;
  /** Every call to Python, chained so they run in the order they were made */
  private chain: Promise<void>;
  /** Peg choices waiting in the chain, kept short so mashing a key doesn't pile up moves */
  private waiting = 0;
  private busy = false;
  private watching = false;
  private finished = false;
  private closed = false;
  private cursor = 0;
  private seconds = 0;
  private timer = 0;
  private drag: {
    id: number;
    peg: number;
    x: number;
    y: number;
    moved: boolean;
  } | null = null;
  private stopSettings: () => void;
  private observer: ResizeObserver;

  constructor(app: App, game: Game, options: PlayOptions = {}) {
    this.app = app;
    this.options = options;
    this.game = game;
    this.state = opening(game);
    this.session = app.engine.call("start", game.id).then((started) => {
      if (!started) throw new Error(`There is no game ${game.id}.`);
      this.state = started.state;
      return started.session;
    });
    this.chain = this.session.then(
      () => this.refresh(),
      (error: unknown) => this.failed(error),
    );
    this.view = new Board2D();
    this.stage = h("div", { class: "stage" });
    this.coachLine = h("p", { class: "coach-line", "aria-live": "polite" });
    this.trace = h("ol", {
      class: "trace",
      "aria-label": "Your moves, colored by the coach's verdict",
    });
    this.stats = {
      moves: h("strong", {}, "0"),
      left: h("strong", {}, String(game.minimum)),
      time: h("strong", {}, "0:00"),
    };
    const action = (
      name: Parameters<typeof icon>[0],
      label: string,
      onclick: () => void,
      key?: string,
    ) =>
      h(
        "button",
        { class: "action", type: "button", onclick, "aria-keyshortcuts": key },
        icon(name),
        h("span", {}, label),
      );
    this.actions = {
      undo: action("undo", "Undo", () => void this.undo(), "U"),
      redo: action("redo", "Redo", () => void this.redo()),
      hint: action("hint", "Hint", () => void this.hint(), "H"),
      show: action("play", "Show me", () => void this.showMe()),
      restart: action("restart", "Start over", () => void this.restart(), "R"),
    };
    this.element = h(
      "section",
      {
        class: `play${options.lesson ? " in-lesson" : ""}`,
        "aria-label": game.title,
      },
      options.lesson ? null : this.topBar(game),
      this.stage,
      h("div", { class: "coach" }, this.coachLine, this.trace),
      h(
        "div",
        { class: "actions" },
        this.actions.undo,
        this.actions.redo,
        h("span", { class: "actions-gap" }),
        this.actions.hint,
        this.actions.show,
        this.actions.restart,
      ),
    );
    this.stage.append(this.view.element);
    this.pegButtons = Array.from({ length: game.pegs }, (_, peg) =>
      h("button", {
        class: "peg-button",
        type: "button",
        onclick: (event: MouseEvent) => {
          // Pointer clicks are handled on the stage, so only keyboard and assistive clicks
          // land here
          if (event.detail === 0) void this.choose(peg);
        },
        onfocus: () => {
          this.cursor = peg;
          this.placeButtons();
        },
      }),
    );
    this.stage.append(h("div", { class: "peg-buttons" }, ...this.pegButtons));
    this.stage.addEventListener(
      "pointerdown",
      (event) => void this.pointerDown(event),
    );
    this.stage.addEventListener("pointermove", (event) =>
      this.pointerMove(event),
    );
    this.stage.addEventListener(
      "pointerup",
      (event) => void this.pointerUp(event),
    );
    this.stage.addEventListener("pointercancel", () => this.cancelDrag());
    this.element.addEventListener("keydown", (event) => this.key(event));
    this.observer = new ResizeObserver(() => this.placeButtons());
    this.observer.observe(this.stage);
    this.stopSettings = app.onSettings(() => this.applySettings());
    this.view.show(this.state.board, game.pegs, game.goal);
    void this.applySettings();
    this.say(
      options.lesson
        ? "Your turn. The coach comments on each move."
        : `Move the stack to peg ${pegName(game.goal)}. The fewest moves is ${game.minimum}.`,
    );
    this.refresh();
    requestAnimationFrame(() => this.placeButtons());
  }

  /** Stops the timer and listeners when the screen closes, and lets Python forget the game */
  destroy(): void {
    clearInterval(this.timer);
    this.closed = true;
    this.watching = false;
    this.observer.disconnect();
    this.stopSettings();
    this.view.destroy();
    void this.chain.then(async () => {
      await this.app.engine.call("close", await this.session);
    });
  }

  /** Runs a step after every step before it, and shows what went wrong if Python refuses */
  private queue(step: (session: number) => Promise<void>): Promise<void> {
    this.chain = this.chain.then(async () => {
      if (this.closed) return;
      try {
        await step(await this.session);
      } catch (error) {
        this.failed(error);
      }
    });
    return this.chain;
  }

  private failed(error: unknown): void {
    this.busy = false;
    this.watching = false;
    this.say(error instanceof Error ? error.message : String(error), "blocked");
  }

  // --- Layout ---

  private topBar(game: Game): HTMLElement {
    const stat = (label: string, value: HTMLElement, name: string) =>
      h("div", { class: `stat stat-${name}` }, h("span", {}, label), value);
    this.viewButtons = (["2d", "3d"] as const).map((view) =>
      h(
        "button",
        {
          type: "button",
          class: "view-choice",
          "aria-pressed": String(this.app.settings.view === view),
          onclick: () => this.app.updateSettings({ view }),
        },
        icon(view === "2d" ? "square" : "cube"),
        view.toUpperCase(),
      ),
    );
    return h(
      "header",
      { class: "play-bar" },
      h(
        "a",
        {
          class: "bar-button labelled",
          href: "#/",
          "aria-label": "Back to the menu",
        },
        icon("back"),
        h("span", {}, "Menu"),
      ),
      h(
        "div",
        { class: "play-title" },
        h("h1", { tabindex: -1 }, game.title),
        h(
          "p",
          {},
          `Goal: peg ${pegName(game.goal)} · Fewest moves: ${game.minimum}`,
        ),
      ),
      h(
        "div",
        { class: "stats" },
        stat("Moves", this.stats.moves, "moves"),
        stat("Left", this.stats.left, "left"),
        stat("Time", this.stats.time, "time"),
      ),
      h(
        "div",
        { class: "view-switch", role: "group", "aria-label": "View" },
        ...this.viewButtons,
      ),
      h(
        "button",
        {
          class: "bar-button",
          type: "button",
          "aria-label": "Keyboard shortcuts",
          onclick: () => void showHelp(this.app.root),
        },
        h("span", { class: "key-glyph", "aria-hidden": "true" }, "?"),
      ),
      h(
        "button",
        {
          class: "bar-button",
          type: "button",
          "aria-label": "Settings",
          onclick: () => void this.app.openSettings(),
        },
        icon("settings"),
      ),
    );
  }

  /** Lays the peg buttons over the view's columns, for focus rings and screen readers */
  private placeButtons(): void {
    const stage = this.stage.getBoundingClientRect();
    this.view.columns().forEach((column, peg) => {
      const button = this.pegButtons[peg];
      if (!button) return;
      Object.assign(button.style, {
        left: `${column.left - stage.left}px`,
        top: `${column.top - stage.top}px`,
        width: `${column.width}px`,
        height: `${column.height}px`,
      });
    });
  }

  private async applySettings(): Promise<void> {
    this.view.setSpeed(this.app.motion ? (this.watching ? 520 : 380) : 0);
    // A lesson task has no top bar, so its stats are not on the page
    const left = this.stats.left.parentElement;
    if (left) left.hidden = !this.app.settings.showLeft;
    const wanted = this.app.settings.view;
    this.viewButtons.forEach((button, index) =>
      button.setAttribute(
        "aria-pressed",
        String((index === 0 ? "2d" : "3d") === wanted),
      ),
    );
    const current = this.view instanceof Board2D ? "2d" : "3d";
    if (wanted !== current) await this.switchView(wanted);
  }

  /** Swaps the board view, keeping the game and the lifted disk as they are */
  private async switchView(view: "2d" | "3d"): Promise<void> {
    let next: BoardView;
    if (view === "3d") {
      try {
        const { Board3D } = await import("../board/board3d");
        next = new Board3D();
      } catch {
        this.say(
          "3D needs WebGL, which this browser doesn't offer, so the board stays in 2D.",
        );
        this.app.updateSettings({ view: "2d" });
        return;
      }
    } else next = new Board2D();
    if ((this.view instanceof Board2D ? "2d" : "3d") === view) return;
    this.view.destroy();
    this.view = next;
    this.stage.prepend(next.element);
    next.setSpeed(this.app.motion ? 380 : 0);
    next.show(this.state.board, this.game.pegs, this.game.goal);
    if (this.state.held !== null) next.lift(this.state.held);
    requestAnimationFrame(() => this.placeButtons());
  }

  // --- Input ---

  private async pointerDown(event: PointerEvent): Promise<void> {
    if (event.button !== 0 || this.busy || this.watching) return;
    const peg = this.view.pegAt(event.clientX, event.clientY);
    if (peg === null) return;
    event.preventDefault();
    if (this.state.held !== null) {
      void this.choose(peg);
      return;
    }
    // Capture the pointer now, while it is still down, so the drag can follow it once Python
    // has lifted the disk
    this.stage.setPointerCapture(event.pointerId);
    const drag = {
      id: event.pointerId,
      peg,
      x: event.clientX,
      y: event.clientY,
      moved: false,
    };
    this.drag = drag;
    await this.choose(peg);
    if (this.drag === drag && this.state.held !== peg) this.cancelDrag();
  }

  private pointerMove(event: PointerEvent): void {
    if (!this.drag || event.pointerId !== this.drag.id) return;
    if (this.state.held !== this.drag.peg) return;
    if (
      !this.drag.moved &&
      Math.hypot(event.clientX - this.drag.x, event.clientY - this.drag.y) < 6
    )
      return;
    this.drag.moved = true;
    this.stage.classList.add("dragging");
    this.view.drag(event.clientX, event.clientY);
  }

  private async pointerUp(event: PointerEvent): Promise<void> {
    const drag = this.drag;
    if (!drag || event.pointerId !== drag.id) return;
    this.cancelDrag();
    // A press without a drag leaves the disk lifted, ready for a click on another peg
    if (!drag.moved) return;
    const target = this.view.pegAt(event.clientX, event.clientY) ?? drag.peg;
    await this.choose(target);
  }

  private cancelDrag(): void {
    this.drag = null;
    this.stage.classList.remove("dragging");
  }

  private key(event: KeyboardEvent): void {
    if ((event.target as HTMLElement).closest("dialog, input")) return;
    const command = commandFor(event, this.game.pegs);
    if (!command) return;
    event.preventDefault();
    if (this.watching && command.kind !== "cancel") return;
    switch (command.kind) {
      case "peg":
        this.cursor = command.peg;
        this.pegButtons[command.peg]?.focus();
        void this.choose(command.peg);
        break;
      case "cursor":
        this.cursor =
          (this.cursor + command.step + this.game.pegs) % this.game.pegs;
        this.pegButtons[this.cursor]?.focus();
        break;
      case "select":
        void this.choose(this.cursor);
        break;
      case "cancel":
        if (this.watching) this.watching = false;
        else if (this.state.held !== null) void this.choose(this.state.held);
        break;
      case "undo":
        void this.undo();
        break;
      case "redo":
        void this.redo();
        break;
      case "hint":
        void this.hint();
        break;
      case "restart":
        void this.restart();
        break;
      case "view":
        if (!this.options.lesson)
          this.app.updateSettings({
            view: this.app.settings.view === "2d" ? "3d" : "2d",
          });
        break;
      case "help":
        void showHelp(this.app.root);
        break;
    }
  }

  // --- Game ---

  /** Handles a peg chosen by click, tap, drag or key */
  private choose(peg: number): Promise<void> {
    if (this.finished || this.watching || this.waiting >= 4)
      return Promise.resolve();
    this.waiting++;
    return this.queue(async (session) => {
      this.waiting--;
      if (this.finished || this.watching) return;
      const { selection, state } = await this.app.engine.call(
        "select",
        session,
        peg,
      );
      if (selection.kind === "drop") {
        await this.played(selection.report, state);
        return;
      }
      this.state = state;
      switch (selection.kind) {
        case "lift":
          this.view.lift(peg);
          this.app.sound.lift();
          this.say(
            `${capital(diskName(selection.disk))} lifted. Choose a peg for it.`,
            "lift",
          );
          break;
        case "cancel":
          this.view.lift(null);
          this.say("Put back.");
          break;
        case "empty":
          this.say(`Peg ${pegName(peg)} is empty.`);
          break;
        case "done":
          break;
      }
      this.refresh();
    });
  }

  /** Animates a move Python has made, then lets the coach speak */
  private async played(report: MoveReport, state: State): Promise<void> {
    this.state = state;
    if (report.verdict === "blocked") {
      this.view.refuse(report.to);
      this.app.sound.refuse();
      this.say(report.message, "blocked");
      setTimeout(() => this.view.lift(null), 280);
      this.addTrace(report);
      this.refresh();
      return;
    }
    this.startClock();
    await this.animate(report);
    this.app.sound.land(report.disk, this.game.disks);
    this.addTrace(report);
    if (this.app.settings.coach || this.options.lesson)
      this.say(report.message, report.verdict);
    else
      this.say(
        `${capital(diskName(report.disk))} to peg ${pegName(report.to)}.`,
      );
    this.refresh();
    if (state.solved) await this.finish();
  }

  /** Moves a disk on the board to match the state, with the buttons locked meanwhile */
  private async animate(move: { from: number; to: number }): Promise<void> {
    this.busy = true;
    this.refresh();
    await this.view.move(move, this.state.board);
    this.busy = false;
  }

  private undo(): Promise<void> {
    if (this.busy || this.watching || this.finished) return Promise.resolve();
    return this.queue(async (session) => {
      if (this.state.held !== null) this.view.lift(null);
      const { report, state } = await this.app.engine.call("undo", session);
      this.state = state;
      if (report) {
        await this.animate({ from: report.to, to: report.from });
        this.trace.lastElementChild?.remove();
        this.say(
          `Undone: ${diskName(report.disk)} is back on peg ${pegName(report.from)}. Undo is free.`,
        );
      }
      this.refresh();
    });
  }

  private redo(): Promise<void> {
    if (this.busy || this.watching || this.finished) return Promise.resolve();
    return this.queue(async (session) => {
      const { report, state } = await this.app.engine.call("redo", session);
      this.state = state;
      if (!report) return;
      await this.animate(report);
      this.addTrace(report);
      this.say(
        `Redone: ${diskName(report.disk)} to peg ${pegName(report.to)}.`,
      );
      this.refresh();
      if (state.solved) await this.finish();
    });
  }

  private hint(): Promise<void> {
    if (this.busy || this.watching || this.finished) return Promise.resolve();
    return this.queue(async (session) => {
      if (this.state.held !== null) this.view.lift(null);
      const { hint, state } = await this.app.engine.call("hint", session);
      this.state = state;
      if (hint) {
        this.view.hint(hint);
        this.app.sound.hint();
        this.say(hint.reason, "hint");
      }
      this.refresh();
    });
  }

  private restart(): Promise<void> {
    if (this.busy) return Promise.resolve();
    // Stop "Show me" now, so its loop ends and the restart, queued behind it, can run
    this.watching = false;
    return this.queue(async (session) => {
      const { state } = await this.app.engine.call("restart", session);
      this.state = state;
      this.finished = false;
      this.view.show(state.board, this.game.pegs, this.game.goal);
      this.trace.replaceChildren();
      clearInterval(this.timer);
      this.timer = 0;
      this.seconds = 0;
      this.stats.time.textContent = clock(0);
      this.say("Starting over. The count is back to zero.");
      this.refresh();
    });
  }

  /** Plays the rest of the solution with the reason for each move, until done or stopped */
  private showMe(): Promise<void> {
    if (this.watching) {
      this.watching = false;
      return Promise.resolve();
    }
    if (this.busy || this.finished) return Promise.resolve();
    this.watching = true;
    void this.applySettings();
    this.refresh();
    return this.queue(async (session) => {
      if (this.state.held !== null) this.view.lift(null);
      while (this.watching && !this.state.solved && !this.closed) {
        const { hint, report, state } = await this.app.engine.call(
          "demo_step",
          session,
        );
        if (!hint || !report) break;
        this.say(hint.reason, "hint");
        await pause(this.app.motion ? 650 : 900);
        this.state = state;
        await this.animate(report);
        this.app.sound.land(report.disk, this.game.disks);
        this.addTrace(report);
        this.refresh();
        // Pressing Stop ends the loop after the move on screen, so the board and Python agree
      }
      this.watching = false;
      void this.applySettings();
      if (this.state.solved) await this.finish();
      else if (!this.closed) this.say("Stopped. Carry on from here.");
      this.refresh();
    });
  }

  /** Records the solve, celebrates, and opens the review (or tells the lesson) */
  private async finish(): Promise<void> {
    this.finished = true;
    clearInterval(this.timer);
    const result = await this.app.engine.call("review", await this.session);
    this.refresh();
    if (this.state.watched) {
      this.say(
        "Solved by the coach. Start over to try it yourself, and it will count.",
      );
      if (this.options.lesson) this.options.onSolved?.(result, true);
      return;
    }
    this.app.sound.solve(result.stars === 3);
    if (this.app.motion) celebrate(this.stage);
    this.say(result.headline, result.stars === 3 ? "best" : "detour");
    if (this.options.lesson) {
      this.options.onSolved?.(result, false);
      return;
    }
    await this.app.recordGame({
      id: this.game.id,
      title: this.game.title,
      date: new Date().toISOString().slice(0, 10),
      moves: result.moves,
      minimum: result.minimum,
      score: result.score,
      stars: result.stars,
    });
    await pause(this.app.motion ? 900 : 200);
    if (this.closed) return;
    // The review waits outside the chain, so "Again" can queue the restart behind it
    void this.offerReview(result);
  }

  private async offerReview(result: Review): Promise<void> {
    const answer = await showReview(
      this.app.root,
      result,
      result.reports,
      this.options.next ?? null,
    );
    if (answer === "again") await this.restart();
    else if (answer === "next" && this.options.next)
      this.app.go(this.options.next.path);
    else if (answer === "menu") this.app.go("");
  }

  // --- Display ---

  private startClock(): void {
    if (this.timer) return;
    this.timer = window.setInterval(() => {
      if (document.hidden || this.app.root.querySelector("dialog[open]"))
        return;
      this.seconds++;
      this.stats.time.textContent = clock(this.seconds);
    }, 1000);
  }

  private say(
    text: string,
    tone?: MoveReport["verdict"] | "hint" | "lift",
  ): void {
    const badge =
      tone && tone !== "lift"
        ? h(
            "span",
            { class: `verdict verdict-${tone}` },
            tone === "hint" ? "Hint" : VERDICT_TEXT[tone],
          )
        : null;
    this.coachLine.replaceChildren(...(badge ? [badge, " "] : []), text);
  }

  private addTrace(report: MoveReport): void {
    const label =
      report.verdict === "blocked"
        ? `Blocked: ${diskName(report.disk)} to peg ${pegName(report.to)}`
        : `${capital(diskName(report.disk))} to peg ${pegName(report.to)}, ${VERDICT_TEXT[report.verdict].toLowerCase()}`;
    this.trace.append(
      h(
        "li",
        { class: `mark mark-${report.verdict}`, title: label },
        h("span", { class: "visually-hidden" }, label),
      ),
    );
    this.trace.scrollLeft = this.trace.scrollWidth;
  }

  /** Updates the numbers, the buttons and the peg labels after anything changes */
  private refresh(): void {
    const { state, game } = this;
    this.stats.moves.textContent = String(state.moves);
    this.stats.left.textContent = String(state.left);
    const locked = this.busy || this.finished;
    this.actions.undo.disabled = this.watching || locked || !state.canUndo;
    this.actions.redo.disabled = this.watching || locked || !state.canRedo;
    this.actions.hint.disabled = this.watching || locked || state.solved;
    this.actions.restart.disabled = this.busy;
    // While watching, the button is Stop, which stays usable through each move
    this.actions.show.disabled =
      (!this.watching && locked) || (state.solved && !this.watching);
    this.actions.show.replaceChildren(
      icon(this.watching ? "stop" : "play"),
      h("span", {}, this.watching ? "Stop" : "Show me"),
    );
    const piles = stacks(state.board, game.pegs);
    this.pegButtons.forEach((button, peg) => {
      const pile = piles[peg] ?? [];
      const top = pile.length ? `, ${diskName(pile.at(-1)!)} on top` : "";
      const goal = peg === game.goal ? ", the goal" : "";
      const held = state.held === peg ? ", lifted" : "";
      button.setAttribute(
        "aria-label",
        `Peg ${pegName(peg)}${goal}: ${pile.length} ${pile.length === 1 ? "disk" : "disks"}${top}${held}`,
      );
      button.classList.toggle("holding", state.held === peg);
    });
  }
}

const pause = (milliseconds: number) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));
