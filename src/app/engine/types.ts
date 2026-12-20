/**
 * RingWise: the shapes the Python engine answers in, and the calls it takes.
 *
 * Every rule of the game lives in the ringwise Python package (python/src/ringwise). The page
 * only draws and animates, so these types mirror the JSON that engine.py returns, field for
 * field. Calls maps each call's name to its arguments and its answer.
 */

/** The peg of each disk, smallest disk first */
export type Board = number[];

export interface Move {
  from: number;
  to: number;
}

export interface Game {
  id: string;
  title: string;
  disks: number;
  pegs: number;
  start: Board;
  goal: number;
  minimum: number;
}

export type Verdict = "best" | "detour" | "undo" | "blocked";

/** The coach's verdict on one move */
export interface MoveReport extends Move {
  disk: number;
  verdict: Verdict;
  /** Moves the move added to the shortest route, or 0 */
  extra: number;
  /** Fewest moves left after it */
  left: number;
  message: string;
}

/** The next move and the reason for it */
export interface Hint extends Move {
  disk: number;
  left: number;
  plan: string;
  reason: string;
}

/** Everything the play screen shows about a game in progress */
export interface State {
  board: Board;
  /** Each peg's disks from the bottom up */
  stacks: number[][];
  held: number | null;
  moves: number;
  left: number;
  solved: boolean;
  canUndo: boolean;
  canRedo: boolean;
  hints: number;
  undos: number;
  /** "Show me" played some of it, so a solve doesn't count */
  watched: boolean;
}

export type Selection =
  | { kind: "lift"; peg: number; disk: number; report: null }
  | { kind: "drop"; peg: number; disk: number; report: MoveReport }
  | {
      kind: "cancel" | "empty" | "done";
      peg: number;
      disk: number;
      report: null;
    };

export interface ScorePart {
  label: string;
  points: number;
  max: number;
  rule: string;
}

export interface Review {
  score: number;
  stars: number;
  moves: number;
  minimum: number;
  parts: ScorePart[];
  headline: string;
  notes: string[];
  /** Every move of the game, blocked tries included, for the move list */
  reports: MoveReport[];
}

export interface Catalog {
  climb: Game[];
  puzzles: Game[];
  daily: Game;
  limits: { disks: number; disksWithFourPegs: number };
}

export interface ReadStep {
  kind: "read";
  title: string;
  paragraphs: string[];
  board?: { disks: number; pegs: number; start: Board; goal: number };
}

/** One open call of the recursion, such as "carry 3 disks from A to C" */
export interface Call {
  count: number;
  from: number;
  to: number;
}

export interface WatchStep {
  kind: "watch";
  title: string;
  disks: number;
  caption: string;
  plan: (Move & { disk: number; calls: Call[] })[];
}

export interface TaskStep {
  kind: "task";
  title: string;
  prompt: string;
  game: Game;
  /** The task asks for the fewest moves */
  fewest: boolean;
}

export interface QuizStep {
  kind: "quiz";
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}

export type Step = ReadStep | WatchStep | TaskStep | QuizStep;

export interface Lesson {
  id: string;
  title: string;
  summary: string;
  steps: Step[];
}

export interface Best {
  stars: number;
  moves: number;
  score: number;
}

export interface HistoryEntry extends Best {
  id: string;
  title: string;
  date: string;
  minimum: number;
}

export interface Progress {
  best: Record<string, Best>;
  lessons: Record<string, number>;
  history: HistoryEntry[];
}

export interface Settings {
  view: "2d" | "3d";
  sound: boolean;
  volume: number;
  motion: "system" | "full" | "reduced";
  coach: boolean;
  showLeft: boolean;
}

export type Versions = Record<string, string>;

/** A started game: its session id, the game, and the first state */
export interface Started {
  session: number;
  game: Game;
  state: State;
}

/** Each call by name: its arguments, then its answer */
export interface Calls {
  versions: [[], Versions];
  catalog: [[day: string], Catalog];
  lessons: [[], Lesson[]];
  game: [[id: string], Game | null];
  start: [[id: string], Started | null];
  select: [
    [session: number, peg: number],
    { selection: Selection; state: State },
  ];
  undo: [[session: number], { report: MoveReport | null; state: State }];
  redo: [[session: number], { report: MoveReport | null; state: State }];
  hint: [[session: number], { hint: Hint | null; state: State }];
  demo_step: [
    [session: number],
    { hint: Hint | null; report: MoveReport | null; state: State },
  ];
  restart: [[session: number], { state: State }];
  review: [[session: number], Review];
  close: [[session: number], null];
  read_progress: [[saved: unknown], Progress];
  read_settings: [[saved: unknown], Settings];
  record_game: [[saved: Progress, entry: HistoryEntry], Progress];
  record_lesson: [[saved: Progress, lesson: string, stars: number], Progress];
  climb_open: [[saved: Progress], number];
  lesson_stars: [[firstAnswerRight: boolean, taskInFewest: boolean], number];
}

export type CallName = keyof Calls;

/** The Python engine, wherever it runs */
export interface Engine {
  readonly kind: "browser" | "desktop" | "test";
  /** Settles once Python is running, with its versions */
  readonly ready: Promise<Versions>;
  call<K extends CallName>(name: K, ...args: Calls[K][0]): Promise<Calls[K][1]>;
}
