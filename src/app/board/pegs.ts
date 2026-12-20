/**
 * RingWise: what the board views need to draw a position.
 *
 * The rules of the game live in Python. These few helpers only read a board the engine sent,
 * to lay out its stacks and name its pegs and disks, and step the product page's recorded tour
 * forward, which has no engine behind it.
 */

import type { Board, Move } from "../engine/types";

export type { Board, Move };

/** A board with every disk stacked on one peg */
export const stacked = (disks: number, peg = 0): Board =>
  Array.from({ length: disks }, () => peg);

/** The smallest disk on a peg, the one on top, or -1 when the peg is empty */
export const topDisk = (board: Board, peg: number): number =>
  board.indexOf(peg);

/** The disks on each peg from the bottom (largest) to the top (smallest) */
export function stacks(board: Board, pegs: number): number[][] {
  const result: number[][] = Array.from({ length: pegs }, () => []);
  for (let disk = board.length - 1; disk >= 0; disk--)
    result[board[disk]!]!.push(disk);
  return result;
}

/** The board after a move the engine already approved, such as one from the recorded tour */
export function applyMove(board: Board, move: Move): Board {
  const disk = topDisk(board, move.from);
  return board.map((peg, index) => (index === disk ? move.to : peg));
}

/** The letter for a peg in messages and labels: A, B, C, D */
export const pegName = (peg: number): string => String.fromCharCode(65 + peg);

/** The name a player sees for a disk: 1 is the smallest */
export const diskName = (disk: number): string => `disk ${disk + 1}`;

/** The text with its first letter capitalized, for a disk name at the start of a sentence */
export const capital = (text: string): string =>
  text ? text[0]!.toUpperCase() + text.slice(1) : text;
