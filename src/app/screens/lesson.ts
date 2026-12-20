/**
 * RingWise: one Academy lesson, step by step.
 *
 * A lesson is a short run of steps from the engine (ringwise/lessons.py): reading (with a board
 * to look at), watching the recursion, solving a board with the coach, and answering a question.
 * The watch step shows the plan's open calls beside the board, so "move 3 disks" visibly
 * contains "move 2 disks": Python's recursive_plan sends each move with the calls open at that
 * moment. The first answer to the question and solving the task in the fewest moves earn the
 * lesson's stars.
 */

import type { App, Screen } from "../app";
import { Board2D } from "../board/board2d";
import { DISK_COLORS } from "../board/layout";
import { applyMove, pegName, stacked, type Board } from "../board/pegs";
import { h, icon, stars } from "../dom";
import type {
  Call,
  Lesson,
  QuizStep,
  ReadStep,
  TaskStep,
  WatchStep,
} from "../engine/types";
import { PlayScreen } from "./play";

const describe = (call: Call): string =>
  call.count === 1
    ? `Move disk 1 from ${pegName(call.from)} to ${pegName(call.to)}`
    : `Carry ${call.count} disks from ${pegName(call.from)} to ${pegName(call.to)}`;

class LessonPlayer {
  readonly element: HTMLElement;
  private app: App;
  private lesson: Lesson;
  private index = 0;
  private body: HTMLElement;
  private dots: HTMLElement;
  private back: HTMLButtonElement;
  private next: HTMLButtonElement;
  private cleanups: (() => void)[] = [];
  private firstAnswer: boolean | null = null;
  private answered = false;
  private solved = false;
  private fewest = false;

  constructor(app: App, lesson: Lesson) {
    this.app = app;
    this.lesson = lesson;
    const number = app.lessons.indexOf(lesson) + 1;
    this.body = h("div", { class: "lesson-body" });
    this.dots = h("ol", { class: "step-dots", "aria-label": "Steps" });
    this.back = h(
      "button",
      {
        class: "button",
        type: "button",
        onclick: () => this.go(this.index - 1),
      },
      icon("back"),
      "Back",
    );
    this.next = h("button", {
      class: "button primary",
      type: "button",
      onclick: () => this.forward(),
    });
    this.element = h(
      "main",
      { class: "lesson" },
      h(
        "header",
        { class: "list-header" },
        h(
          "a",
          { class: "bar-button labelled", href: "#/academy" },
          icon("back"),
          h("span", {}, "Academy"),
        ),
        h(
          "div",
          {},
          h(
            "p",
            { class: "lesson-kicker" },
            `Lesson ${number} of ${app.lessons.length}`,
          ),
          h("h1", { tabindex: -1 }, lesson.title),
        ),
        this.dots,
      ),
      this.body,
      h(
        "nav",
        { class: "lesson-nav", "aria-label": "Lesson steps" },
        this.back,
        this.next,
      ),
    );
    this.go(0);
  }

  destroy(): void {
    this.clear();
  }

  private clear(): void {
    for (const cleanup of this.cleanups) cleanup();
    this.cleanups = [];
  }

  private go(index: number): void {
    if (index < 0 || index >= this.lesson.steps.length) return;
    this.clear();
    this.index = index;
    const step = this.lesson.steps[index]!;
    this.body.replaceChildren();
    if (step.kind === "read") this.read(step);
    else if (step.kind === "watch") this.watch(step);
    else if (step.kind === "task") this.task(step);
    else this.quiz(step);
    this.dots.replaceChildren(
      ...this.lesson.steps.map((s, i) =>
        h(
          "li",
          {
            class: i === index ? "current" : i < index ? "seen" : "",
            "aria-current": i === index ? "step" : undefined,
          },
          h("span", { class: "visually-hidden" }, `Step ${i + 1}: ${s.kind}`),
        ),
      ),
    );
    this.back.disabled = index === 0;
    this.updateNext();
    this.body.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
  }

  private updateNext(): void {
    const last = this.index === this.lesson.steps.length - 1;
    const step = this.lesson.steps[this.index]!;
    const blocked =
      (step.kind === "task" && !this.solved) ||
      (step.kind === "quiz" && !this.answered);
    this.next.replaceChildren(
      last ? "Finish" : step.kind === "task" && !this.solved ? "Skip" : "Next",
      icon(last ? "check" : "next"),
    );
    // The task can be skipped, but a lesson only finishes with its task solved and its
    // question answered
    this.next.disabled = last && (blocked || !this.solved);
  }

  private forward(): void {
    if (this.index < this.lesson.steps.length - 1) this.go(this.index + 1);
    else void this.finish();
  }

  /** A small board that doesn't move, for reading steps */
  private still(board: Board, pegs: number, goal: number): HTMLElement {
    const view = new Board2D();
    view.setSpeed(0);
    view.show(board, pegs, goal);
    view.element.classList.add("still");
    this.cleanups.push(() => view.destroy());
    return view.element;
  }

  private read(step: ReadStep): void {
    this.body.append(
      h(
        "article",
        { class: `lesson-read${step.board ? " with-board" : ""}` },
        h(
          "div",
          { class: "lesson-text" },
          h("h2", { tabindex: -1 }, step.title),
          ...step.paragraphs.map((text) => h("p", {}, text)),
        ),
        step.board
          ? this.still(step.board.start, step.board.pegs, step.board.goal)
          : null,
      ),
    );
  }

  private watch(step: WatchStep): void {
    const view = new Board2D();
    const calls = h("ol", { class: "calls", "aria-live": "polite" });
    const counter = h("p", { class: "watch-count" });
    const play = h("button", { class: "button primary", type: "button" });
    const restart = h(
      "button",
      { class: "button", type: "button" },
      icon("restart"),
      "Again",
    );
    let running = false;
    let stopped = false;
    let board: Board = stacked(step.disks, 0);
    const { plan } = step;
    let at = 0;
    const draw = () => {
      const open = plan[Math.min(at, plan.length - 1)]!.calls;
      calls.replaceChildren(
        ...(at >= plan.length ? [] : open).map((call, depth) =>
          h(
            "li",
            { style: `--depth:${depth};--tone:${DISK_COLORS[call.count - 1]}` },
            describe(call),
          ),
        ),
      );
      counter.textContent =
        at >= plan.length
          ? `Done: ${plan.length} moves, which is 2^${step.disks} - 1.`
          : `Move ${at + 1} of ${plan.length}`;
      play.replaceChildren(
        icon(running ? "stop" : "play"),
        running ? "Pause" : at >= plan.length ? "Done" : "Play",
      );
      play.disabled = at >= plan.length;
    };
    const run = async () => {
      running = !running;
      draw();
      while (running && at < plan.length && !stopped) {
        const move = plan[at]!;
        board = applyMove(board, move);
        await view.move(move, board);
        at++;
        draw();
        await new Promise((resolve) =>
          setTimeout(resolve, this.app.motion ? 380 : 900),
        );
      }
      running = false;
      draw();
    };
    play.addEventListener("click", () => void run());
    restart.addEventListener("click", () => {
      running = false;
      at = 0;
      board = stacked(step.disks, 0);
      view.show(board, 3, 2);
      draw();
    });
    view.setSpeed(this.app.motion ? 520 : 0);
    view.show(board, 3, 2);
    this.cleanups.push(() => {
      stopped = true;
      running = false;
      view.destroy();
    });
    draw();
    this.body.append(
      h(
        "article",
        { class: "lesson-watch" },
        h(
          "div",
          { class: "lesson-text" },
          h("h2", { tabindex: -1 }, step.title),
          h("p", {}, step.caption),
        ),
        view.element,
        h(
          "div",
          { class: "watch-panel" },
          h("h3", {}, "Open steps of the plan"),
          calls,
          counter,
          h("div", { class: "watch-controls" }, play, restart),
        ),
      ),
    );
  }

  private task(step: TaskStep): void {
    const note = h("p", { class: "task-note", "aria-live": "polite" });
    const screen = new PlayScreen(this.app, step.game, {
      lesson: true,
      onSolved: (result, watched) => {
        if (watched) {
          note.textContent =
            "The coach solved it. Start over and solve it yourself to complete the task.";
          return;
        }
        this.solved = true;
        this.fewest = this.fewest || result.moves === result.minimum;
        note.textContent = step.fewest
          ? result.moves === result.minimum
            ? `Solved in ${result.moves} moves, the fewest. Task complete.`
            : `Solved in ${result.moves} moves. The fewest is ${result.minimum}: start over to try for it, or go on.`
          : `Solved in ${result.moves} moves. Task complete.`;
        this.updateNext();
      },
    });
    this.cleanups.push(() => screen.destroy());
    this.body.append(
      h(
        "article",
        { class: "lesson-task" },
        h(
          "div",
          { class: "lesson-text" },
          h("h2", { tabindex: -1 }, step.title),
          h("p", { class: "task-prompt" }, step.prompt),
          note,
        ),
        screen.element,
      ),
    );
  }

  private quiz(step: QuizStep): void {
    const feedback = h("p", { class: "quiz-feedback", "aria-live": "polite" });
    const options = step.options.map((option, index) =>
      h(
        "button",
        {
          class: "quiz-option",
          type: "button",
          onclick: () => {
            const right = index === step.answer;
            if (this.firstAnswer === null) this.firstAnswer = right;
            options[index]!.classList.add(right ? "right" : "wrong");
            if (right) {
              this.answered = true;
              options.forEach((button) => (button.disabled = true));
            }
            feedback.replaceChildren(
              h("strong", {}, right ? "Right. " : "Not quite. "),
              right
                ? step.explanation
                : "Look at the rule again and try another answer.",
            );
            this.updateNext();
          },
        },
        option,
      ),
    );
    if (this.answered) {
      options.forEach((button, index) => {
        button.disabled = true;
        if (index === step.answer) button.classList.add("right");
      });
      feedback.textContent = step.explanation;
    }
    this.body.append(
      h(
        "article",
        { class: "lesson-quiz" },
        h("h2", { tabindex: -1 }, step.question),
        h("div", { class: "quiz-options" }, ...options),
        feedback,
      ),
    );
  }

  private async finish(): Promise<void> {
    this.next.disabled = true;
    const earned = await this.app.engine.call(
      "lesson_stars",
      this.firstAnswer === true,
      this.fewest,
    );
    await this.app.recordLesson(this.lesson.id, earned);
    this.clear();
    const lessons = this.app.lessons;
    const index = lessons.indexOf(this.lesson);
    const following = lessons[index + 1];
    this.body.replaceChildren(
      h(
        "article",
        { class: "lesson-done" },
        h("h2", { tabindex: -1 }, "Lesson complete"),
        stars(earned),
        h(
          "ul",
          { class: "earned" },
          h("li", {}, "One star for finishing the lesson."),
          h(
            "li",
            {},
            this.firstAnswer
              ? "One star for getting the question right the first time."
              : "The first answer was wrong, so no star for the question. Retake the lesson to earn it.",
          ),
          h(
            "li",
            {},
            this.fewest
              ? "One star for solving the task in the fewest moves."
              : "No star for the task: it wasn't solved in the fewest moves.",
          ),
        ),
        h(
          "div",
          { class: "hero-actions" },
          following
            ? h(
                "a",
                { class: "button primary", href: `#/academy/${following.id}` },
                `Lesson ${index + 2}: ${following.title}`,
                icon("next"),
              )
            : h(
                "a",
                { class: "button primary", href: "#/climb" },
                "Put it to work in the climb",
                icon("next"),
              ),
          h("a", { class: "button", href: "#/academy" }, "All lessons"),
        ),
      ),
    );
    this.back.disabled = true;
    this.next.disabled = true;
    this.body.querySelector<HTMLElement>("h2")?.focus();
  }
}

/** One lesson, from the id in the URL */
export const lessonScreen: Screen = (app, root, path) => {
  const lesson = app.lessons.find((item) => item.id === path[0]);
  if (!lesson) {
    app.go("academy");
    return;
  }
  const player = new LessonPlayer(app, lesson);
  root.append(player.element);
  return () => player.destroy();
};
