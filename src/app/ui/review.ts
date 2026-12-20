/**
 * RingWise: the review after a solve.
 *
 * The score and stars first, then the four parts of the score with the rule beside each, the
 * coach's notes from this game, and the trace of every move. It settles with "next", "again" or
 * "menu", or null when closed with Escape.
 */

import { diskName, pegName } from "../board/pegs";
import type { MoveReport, Review } from "../engine/types";
import { h, stars } from "../dom";
import { showDialog } from "./dialog";

/** Opens the review and settles with the button that closed it */
export function showReview(
  host: HTMLElement,
  result: Review,
  reports: MoveReport[],
  next: { label: string } | null,
): Promise<string | null> {
  const body = h(
    "div",
    { class: "review" },
    h(
      "div",
      { class: "review-score" },
      h(
        "p",
        { class: "score" },
        h("strong", {}, String(result.score)),
        h("span", {}, "/ 100"),
      ),
      stars(result.stars),
    ),
    h("p", { class: "review-headline" }, result.headline),
    h(
      "table",
      { class: "score-parts" },
      h("caption", { class: "visually-hidden" }, "How the score is made"),
      h(
        "tbody",
        {},
        ...result.parts.map((part) =>
          h(
            "tr",
            {},
            h("th", { scope: "row" }, part.label),
            h("td", { class: "points" }, `${part.points} / ${part.max}`),
            h("td", { class: "rule" }, part.rule),
          ),
        ),
      ),
    ),
    result.notes.length
      ? h(
          "ul",
          { class: "review-notes" },
          ...result.notes.map((note) => h("li", {}, note)),
        )
      : null,
    h(
      "ol",
      {
        class: "trace review-trace",
        "aria-label": "Every move, colored by verdict",
      },
      ...reports.map((report) =>
        h("li", {
          class: `mark mark-${report.verdict}`,
          title: `${diskName(report.disk)} to peg ${pegName(report.to)}`,
        }),
      ),
    ),
    h(
      "p",
      { class: "legend" },
      h("span", { class: "mark mark-best" }),
      " Best ",
      h("span", { class: "mark mark-detour" }),
      " Detour ",
      h("span", { class: "mark mark-undo" }),
      " Took back ",
      h("span", { class: "mark mark-blocked" }),
      " Not allowed",
    ),
    h(
      "p",
      { class: "fine-print" },
      "Speed never counts. This scores this game, not you.",
    ),
  );
  return showDialog(host, {
    title: result.stars === 3 ? "Perfect" : "Solved",
    body,
    actions: [
      { value: "menu", label: "Menu" },
      { value: "again", label: "Play again" },
      ...(next
        ? [{ value: "next", label: next.label, tone: "primary" as const }]
        : []),
    ],
  });
}
