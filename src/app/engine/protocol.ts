/**
 * RingWise: the messages between the page and the Python worker.
 *
 * A request names an engine call and carries its arguments as JSON text. The worker answers
 * with the same id, so the page knows which promise to settle.
 */

import type { CallName, Versions } from "./types";

export interface Request {
  id: number;
  call: CallName;
  /** The arguments as a JSON array */
  args: string;
}

export type Reply =
  | { kind: "ready"; versions: Versions }
  | { kind: "failed"; message: string }
  | { kind: "result"; id: number; value: string }
  | { kind: "error"; id: number; message: string };
