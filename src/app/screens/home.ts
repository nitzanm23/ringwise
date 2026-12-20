/**
 * RingWise: the home screen.
 *
 * A board solves itself slowly beside the title, with the coach's reason for each move under it,
 * so the first thing a visitor sees is what the game is about. Below are the ways to play, each
 * with the player's progress: the climb, the daily puzzle, the puzzles, the Academy and free
 * play. The website shows the credit lines at the bottom, and the desktop app shows them in About.
 */

import { brandUrl, type Screen } from "../app";
import { attract } from "../board/attract";
import { h, icon, stars, type IconName } from "../dom";
import { credit } from "../ui/credit";

/** One way to play, as a card */
function card(
  iconName: IconName,
  title: string,
  text: string,
  status: HTMLElement | string,
  action: { href?: string; onclick?: () => void },
  tone = "",
): HTMLElement {
  const inner = [
    h("span", { class: "mode-icon" }, icon(iconName)),
    h("span", { class: "mode-title" }, title),
    h("span", { class: "mode-text" }, text),
    h("span", { class: "mode-status" }, status),
  ];
  return action.href
    ? h("a", { class: `mode ${tone}`, href: action.href }, ...inner)
    : h(
        "button",
        { class: `mode ${tone}`, type: "button", onclick: action.onclick },
        ...inner,
      );
}

/** Home: the self-solving board, and the ways to play with progress on each */
export const homeScreen: Screen = (app, root) => {
  const { progress, catalog, lessons } = app;
  const open = app.climbOpen;
  const climbSolved = catalog.climb.filter(
    (game) => progress.best[game.id],
  ).length;
  const climbStars = catalog.climb.reduce(
    (sum, game) => sum + (progress.best[game.id]?.stars ?? 0),
    0,
  );
  const today = catalog.daily;
  const daily = progress.best[today.id];
  const solvedPuzzles = catalog.puzzles.filter(
    (game) => progress.best[game.id],
  ).length;
  const lessonsDone = lessons.filter(
    (lesson) => progress.lessons[lesson.id],
  ).length;
  const nextLesson =
    lessons.find((lesson) => !progress.lessons[lesson.id]) ?? lessons[0]!;
  const show = attract(app.motion);

  root.append(
    h(
      "main",
      { class: "home" },
      h(
        "header",
        { class: "home-bar" },
        h("img", {
          class: "home-logo",
          src: brandUrl("logo-dark.svg"),
          width: 218,
          height: 48,
          alt: "RingWise",
        }),
        h("span", { class: "bar-spacer" }),
        app.homePage
          ? h(
              "a",
              { class: "bar-button labelled home-link", href: app.homePage },
              icon("home"),
              h("span", {}, "Home"),
            )
          : null,
        h(
          "button",
          {
            class: "bar-button",
            type: "button",
            "aria-label": "Settings",
            onclick: () => void app.openSettings(),
          },
          icon("settings"),
        ),
        h(
          "button",
          {
            class: "bar-button",
            type: "button",
            "aria-label": "About RingWise",
            onclick: () => void app.openAbout(),
          },
          icon("info"),
        ),
      ),
      h(
        "section",
        { class: "hero" },
        h(
          "div",
          { class: "hero-text" },
          h(
            "h1",
            { tabindex: -1 },
            "Move the tower.",
            h("br"),
            "Learn the plan.",
          ),
          h(
            "p",
            { class: "lede" },
            "The Tower of Hanoi, with a coach that judges every move and tells you why the best one is best. Solve it in 2D or 3D, and learn the recursion behind it in six short lessons.",
          ),
          h(
            "div",
            { class: "hero-actions" },
            h(
              "a",
              { class: "button primary", href: `#/play/climb-${open}` },
              icon("play"),
              open === 1 && !progress.best["climb-1"]
                ? "Start playing"
                : `Continue: step ${open}`,
            ),
            h(
              "a",
              { class: "button", href: `#/academy/${nextLesson.id}` },
              icon("book"),
              lessonsDone ? "Next lesson" : "First lesson",
            ),
          ),
        ),
        show.element,
      ),
      h(
        "nav",
        { class: "modes", "aria-label": "Ways to play" },
        card(
          "climb",
          "The climb",
          "Ten steps, from 3 disks to 8, then four pegs.",
          `${climbSolved} of ${catalog.climb.length} solved, ${climbStars} stars`,
          { href: "#/climb" },
        ),
        card(
          "calendar",
          "Daily puzzle",
          `A new scrambled board every day. Today: ${today.disks} disks, ${today.pegs} pegs, ${today.minimum} moves.`,
          daily ? stars(daily.stars) : "Not solved yet",
          { href: `#/play/${today.id}` },
          "daily",
        ),
        card(
          "puzzle",
          "Puzzles",
          "Boards that start in the middle of a game. Find the shortest way home.",
          `${solvedPuzzles} of ${catalog.puzzles.length} solved`,
          { href: "#/puzzles" },
        ),
        card(
          "book",
          "Academy",
          "Six short lessons on the plan behind the puzzle.",
          `${lessonsDone} of ${lessons.length} lessons`,
          { href: "#/academy" },
        ),
        card(
          "sliders",
          "Free play",
          "Any size: 1 to 10 disks, three or four pegs.",
          "Choose a size",
          { onclick: () => void app.openFreePlay() },
        ),
      ),
      __DESKTOP__ ? null : credit("home-footer", brandUrl("logo-dark.svg")),
    ),
  );
  return show.stop;
};
