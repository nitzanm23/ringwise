/**
 * RingWise: the review after a solve.
 *
 * The score and stars first, then the four parts of the score with the rule beside each, the
 * coach's notes from this game, and the trace of every move. It settles with "next", "again" or
 * "menu", or null when closed with Escape.
 */

import { t } from "../../i18n";
import { diskNumber, pegName } from "../board/pegs";
import type { MoveReport, Review } from "../engine/types";
import { h, stars } from "../dom";
import { showDialog } from "./dialog";

/** Opens the review and settles with the button that closed it. */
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
        h("span", {}, t().review.outOf),
      ),
      stars(result.stars),
    ),
    h("p", { class: "review-headline" }, result.headline),
    h(
      "table",
      { class: "score-parts" },
      h("caption", { class: "visually-hidden" }, t().review.parts),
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
        "aria-label": t().review.trace,
      },
      ...reports.map((report) =>
        h("li", {
          class: `mark mark-${report.verdict}`,
          title: t().review.move(diskNumber(report.disk), pegName(report.to)),
        }),
      ),
    ),
    h(
      "p",
      { class: "legend" },
      h("span", { class: "mark mark-best" }),
      ` ${t().review.legend.best} `,
      h("span", { class: "mark mark-detour" }),
      ` ${t().review.legend.detour} `,
      h("span", { class: "mark mark-undo" }),
      ` ${t().review.legend.undo} `,
      h("span", { class: "mark mark-blocked" }),
      ` ${t().review.legend.blocked}`,
    ),
    h("p", { class: "fine-print" }, t().review.finePrint),
  );
  return showDialog(host, {
    title: result.stars === 3 ? t().review.perfect : t().review.solved,
    body,
    actions: [
      { value: "menu", label: t().review.menu },
      { value: "again", label: t().review.again },
      ...(next
        ? [{ value: "next", label: next.label, tone: "primary" as const }]
        : []),
    ],
  });
}
