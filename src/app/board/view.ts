/**
 * RingWise: what the play screen asks of a board view, in 2D or 3D.
 *
 * The play screen owns the game and the input. A view only draws: it shows a board, lifts a
 * disk, animates a move, shows a hint, follows a drag, and says which peg is under the pointer.
 * Both views take the same calls, so switching between 2D and 3D keeps the game exactly as it is.
 */

import type { Board, Move } from "./pegs";

/** What the play screen needs from a board view, so 2D and 3D can swap mid-game. */
export interface BoardView {
  /** The element the view draws into, placed by the play screen. */
  readonly element: HTMLElement;
  /** Draws a board at once, with no animation. */
  show(board: Board, pegs: number, goal: number): void;
  /** Raises the top disk of a peg, or lowers the lifted disk back when peg is null. */
  lift(peg: number | null): void;
  /** Animates the top disk of move.from onto move.to. Resolves when it lands. */
  move(move: Move, after: Board): Promise<void>;
  /** Shows where a hint suggests moving, or clears it. */
  hint(move: Move | null): void;
  /** Shakes the lifted disk and marks the peg it couldn't land on. */
  refuse(peg: number): void;
  /** Moves the lifted disk under the pointer while dragging. */
  drag(clientX: number, clientY: number): void;
  /** Returns the peg under a point on the screen, or null when it is outside the board. */
  pegAt(clientX: number, clientY: number): number | null;
  /** Returns each peg's column on the screen, for the peg buttons laid over the board. */
  columns(): DOMRect[];
  /** Sets how long a move takes, in milliseconds (0 with reduced motion). */
  setSpeed(milliseconds: number): void;
  destroy(): void;
}
