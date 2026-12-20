/**
 * RingWise: keyboard shortcuts on the play screen, as a pure function.
 *
 * commandFor turns a key event into a command, or null for a key the game doesn't use. Keeping
 * it apart from the screen means the tests can check every shortcut without a page.
 */

export type Command =
  | { kind: "peg"; peg: number }
  | { kind: "cursor"; step: -1 | 1 }
  | { kind: "select" }
  | { kind: "cancel" }
  | { kind: "undo" }
  | { kind: "redo" }
  | { kind: "hint" }
  | { kind: "restart" }
  | { kind: "view" }
  | { kind: "help" };

/** The parts of a keyboard event that commandFor reads */
export interface KeyInput {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
}

/** Returns the command for a key, given how many pegs the board has */
export function commandFor(event: KeyInput, pegs: number): Command | null {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  const command = event.ctrlKey || event.metaKey;
  if (event.altKey) return null;
  if (command && key === "z") return { kind: event.shiftKey ? "redo" : "undo" };
  if (command && key === "y") return { kind: "redo" };
  if (command) return null;
  const digit = Number(key);
  if (Number.isInteger(digit) && digit >= 1 && digit <= pegs)
    return { kind: "peg", peg: digit - 1 };
  switch (key) {
    case "ArrowLeft":
      return { kind: "cursor", step: -1 };
    case "ArrowRight":
      return { kind: "cursor", step: 1 };
    case "ArrowUp":
    case "ArrowDown":
    case "Enter":
    case " ":
      return { kind: "select" };
    case "Escape":
      return { kind: "cancel" };
    case "u":
      return { kind: "undo" };
    case "h":
      return { kind: "hint" };
    case "r":
      return { kind: "restart" };
    case "v":
      return { kind: "view" };
    case "?":
      return { kind: "help" };
    default:
      return null;
  }
}

/** The shortcuts for the help dialog, in the order they are listed */
export const SHORTCUTS: readonly [string, string][] = [
  ["1, 2, 3, 4", "Lift from or drop on a peg"],
  ["Left, Right", "Move between pegs"],
  ["Enter, Space", "Lift or drop at the chosen peg"],
  ["Escape", "Put the lifted disk back"],
  ["U or Ctrl+Z", "Undo (free)"],
  ["Shift+Ctrl+Z", "Redo"],
  ["H", "Hint with a reason"],
  ["R", "Start over"],
  ["V", "Switch between 2D and 3D"],
  ["?", "These shortcuts"],
];
