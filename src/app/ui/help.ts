/**
 * RingWise: the keyboard shortcuts and the ways to move, in a dialog.
 */

import { t } from "../../i18n";
import { shortcuts } from "../keys";
import { h } from "../dom";
import { showDialog } from "./dialog";

/** Opens the shortcuts dialog. */
export async function showHelp(host: HTMLElement): Promise<void> {
  const body = h(
    "div",
    { class: "help" },
    h("p", {}, t().help.text),
    h(
      "table",
      { class: "shortcuts" },
      h("caption", { class: "visually-hidden" }, t().help.caption),
      h(
        "tbody",
        {},
        ...shortcuts().map(([keys, action]) =>
          h(
            "tr",
            {},
            h("th", { scope: "row" }, h("kbd", {}, keys)),
            h("td", {}, action),
          ),
        ),
      ),
    ),
  );
  await showDialog(host, {
    title: t().help.title,
    body,
    actions: [{ value: "close", label: t().help.close, tone: "primary" }],
  });
}
