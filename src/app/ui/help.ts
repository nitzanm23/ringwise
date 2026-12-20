/**
 * RingWise: the keyboard shortcuts and the ways to move, in a dialog.
 */

import { SHORTCUTS } from "../keys";
import { h } from "../dom";
import { showDialog } from "./dialog";

/** Opens the shortcuts dialog */
export async function showHelp(host: HTMLElement): Promise<void> {
  const body = h(
    "div",
    { class: "help" },
    h(
      "p",
      {},
      "Click a peg to lift its top disk, then click where it should go. You can also drag a disk, or tap on a phone. In 3D, drag the background to turn the board, and double-click to face it again.",
    ),
    h(
      "table",
      { class: "shortcuts" },
      h("caption", { class: "visually-hidden" }, "Keyboard shortcuts"),
      h(
        "tbody",
        {},
        ...SHORTCUTS.map(([keys, action]) =>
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
    title: "How to move",
    body,
    actions: [{ value: "close", label: "Close", tone: "primary" }],
  });
}
