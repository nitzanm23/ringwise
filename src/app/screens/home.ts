/**
 * RingWise: the home screen.
 *
 * A board solves itself slowly beside the title, with the coach's reason for each move under it,
 * so the first thing a visitor sees is what the game is about. Below are the ways to play, each
 * with the player's progress: the climb, the daily puzzle, the puzzles, the Academy, and free
 * play. The website shows the credit lines at the bottom, and the desktop app shows them in About.
 */

import { t } from "../../i18n";
import { brandUrl, type Screen } from "../app";
import { attract } from "../board/attract";
import { h, icon, stars, type IconName } from "../dom";
import { credit } from "../ui/credit";

/** One way to play, as a card. */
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

/** Home: the self-solving board, and the ways to play with progress on each. */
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
  const words = t().home;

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
              h("span", {}, t().bar.home),
            )
          : null,
        h(
          "button",
          {
            class: "bar-button",
            type: "button",
            "aria-label": t().bar.settings,
            onclick: () => void app.openSettings(),
          },
          icon("settings"),
        ),
        h(
          "button",
          {
            class: "bar-button",
            type: "button",
            "aria-label": t().bar.about,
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
          h("h1", { tabindex: -1 }, words.title[0], h("br"), words.title[1]),
          h("p", { class: "lede" }, words.lede),
          h(
            "div",
            { class: "hero-actions" },
            h(
              "a",
              { class: "button primary", href: `#/play/climb-${open}` },
              icon("play"),
              open === 1 && !progress.best["climb-1"]
                ? words.start
                : words.continue(open),
            ),
            h(
              "a",
              { class: "button", href: `#/academy/${nextLesson.id}` },
              icon("book"),
              lessonsDone ? words.nextLesson : words.firstLesson,
            ),
          ),
        ),
        show.element,
      ),
      h(
        "nav",
        { class: "modes", "aria-label": words.modes },
        card(
          "climb",
          words.climb,
          words.climbText,
          words.climbStatus(climbSolved, catalog.climb.length, climbStars),
          { href: "#/climb" },
        ),
        card(
          "calendar",
          words.daily,
          words.dailyText(today.disks, today.pegs, today.minimum),
          daily ? stars(daily.stars) : words.notSolved,
          { href: `#/play/${today.id}` },
          "daily",
        ),
        card(
          "puzzle",
          words.puzzles,
          words.puzzlesText,
          words.solved(solvedPuzzles, catalog.puzzles.length),
          { href: "#/puzzles" },
        ),
        card(
          "book",
          words.academy,
          words.academyText,
          words.lessonsDone(lessonsDone, lessons.length),
          { href: "#/academy" },
        ),
        card("sliders", words.free, words.freeText, words.chooseSize, {
          onclick: () => void app.openFreePlay(),
        }),
      ),
      __DESKTOP__ ? null : credit("home-footer", brandUrl("logo-dark.svg")),
    ),
  );
  return show.stop;
};
