/**
 * RingWise: where the pegs and disks go, for both views.
 *
 * Sizes are in board units: the board is 1000 wide, each peg gets an equal column, and disks
 * get thinner as there are more of them, so ten disks fit as well as three. The 2D view draws
 * these numbers as they are, and the 3D view scales them into its scene.
 */

/** The disk colors, smallest disk first: a spectrum, so neighbors are easy to tell apart. */
export const DISK_COLORS = [
  "#FF5D73",
  "#FF8A4C",
  "#FFC547",
  "#B8E05A",
  "#38D9A9",
  "#3CC4E8",
  "#5B8CFF",
  "#8E6CFF",
  "#C964F0",
  "#FF6FB5",
] as const;

/** The board's width in layout units on wider screens. */
export const BOARD_WIDTH = 1000;

/** The width on phones: a narrower board scales up, so the disks stay big enough to tap. */
export const COMPACT_WIDTH = 620;

/** Everything the views need to place pegs and disks. */
export interface Layout {
  pegs: number;
  disks: number;
  width: number;
  height: number;
  /** The top of the base, where the bottom disk sits. */
  floor: number;
  diskHeight: number;
  pegHeight: number;
  /** Where a lifted disk hovers. */
  liftY: number;
  pegX: number[];
  diskWidth: number[];
}

/** Computes the layout for a number of pegs and disks, on a board of a given width. */
export function layout(
  pegs: number,
  disks: number,
  width = BOARD_WIDTH,
): Layout {
  const column = width / pegs;
  // A compact board is shown on tall, narrow screens, so its disks can be thicker.
  const compact = width < BOARD_WIDTH;
  const diskHeight = Math.min(
    compact ? 56 : 40,
    Math.round((compact ? 420 : 300) / Math.max(disks, 5)),
  );
  const pegHeight = diskHeight * disks + 54;
  const floor = 96 + pegHeight;
  const widest = Math.min(column * 0.9, 300);
  const narrowest = Math.max(widest * 0.3, 50);
  return {
    pegs,
    disks,
    width,
    height: floor + 112,
    floor,
    diskHeight,
    pegHeight,
    liftY: floor - pegHeight - diskHeight - 22,
    pegX: Array.from({ length: pegs }, (_, peg) => column * (peg + 0.5)),
    diskWidth: Array.from({ length: disks }, (_, disk) =>
      disks === 1
        ? widest * 0.6
        : narrowest + ((widest - narrowest) * disk) / (disks - 1),
    ),
  };
}

/** The resting place of a disk: the center of its peg, at its height in the stack. */
export function restingPoint(
  shape: Layout,
  peg: number,
  level: number,
): { x: number; y: number } {
  return {
    x: shape.pegX[peg]!,
    y: shape.floor - shape.diskHeight * (level + 0.5),
  };
}

/** Returns the peg whose column holds an x position (in board units). */
export function pegAt(shape: Layout, x: number): number {
  const peg = Math.floor((x / shape.width) * shape.pegs);
  return Math.min(Math.max(peg, 0), shape.pegs - 1);
}

/** Smooth start and stop for movement: 0 to 1. */
export const ease = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

/**
 * The path of a move: up to the hover height, across, and down. Returns the point at t (0 to 1),
 * with the three legs timed by their lengths so the speed looks even.
 */
export function movePath(
  from: { x: number; y: number },
  to: { x: number; y: number },
  liftY: number,
): (t: number) => { x: number; y: number } {
  const up = Math.max(from.y - liftY, 0);
  const across = Math.abs(to.x - from.x);
  const down = Math.max(to.y - liftY, 0);
  const total = up + across + down || 1;
  return (t: number) => {
    let d = t * total;
    if (d <= up) return { x: from.x, y: from.y - d };
    d -= up;
    if (d <= across)
      return { x: from.x + Math.sign(to.x - from.x) * d, y: liftY };
    d -= across;
    return { x: to.x, y: liftY + d };
  };
}
