/**
 * RingWise: the 2D view, drawn in SVG.
 *
 * Disks are glass bars with their number on them, so the coach can say "disk 3" and the player
 * can find it. Pegs are brass, the base is stone, and the goal peg has a flag. Moves animate
 * along the path in layout.ts with requestAnimationFrame, and a lifted disk hovers above its peg.
 */

import { t } from "../../i18n";
import { pegName, stacks, topDisk, type Board, type Move } from "./pegs";
import { s } from "../dom";
import {
  BOARD_WIDTH,
  COMPACT_WIDTH,
  DISK_COLORS,
  ease,
  layout,
  movePath,
  pegAt,
  restingPoint,
  type Layout,
} from "./layout";
import type { BoardView } from "./view";

/** Mixes a hex color with white (amount > 0) or black (amount < 0). */
export function shade(hex: string, amount: number): string {
  const value = parseInt(hex.slice(1), 16);
  const channel = (shift: number) => {
    const c = (value >> shift) & 255;
    const target = amount > 0 ? 255 : 0;
    return Math.round(c + (target - c) * Math.abs(amount));
  };
  return `rgb(${channel(16)} ${channel(8)} ${channel(0)})`;
}

/** The 2D board, drawn in SVG. */
export class Board2D implements BoardView {
  readonly element: HTMLElement;
  private svg: SVGSVGElement;
  private shape: Layout = layout(3, 3);
  private board: Board = [];
  private goal = 2;
  private diskNodes: SVGGElement[] = [];
  private positions: { x: number; y: number }[] = [];
  private pegNodes: SVGGElement[] = [];
  private ghost: SVGGElement;
  private held: number | null = null;
  private speed = 420;
  private moving = false;
  private observer: ResizeObserver;

  constructor() {
    this.svg = s("svg", { class: "board-2d", role: "presentation" });
    this.ghost = s("g", { class: "hint-ghost" });
    this.element = document.createElement("div");
    this.element.className = "board-view board-view-2d";
    this.element.append(this.svg);
    // Switch to the compact board when the view gets narrow, and back when it widens.
    this.observer = new ResizeObserver(() => {
      if (
        this.diskNodes.length &&
        this.boardWidth() !== this.shape.width &&
        !this.moving
      ) {
        const held = this.held;
        this.build(
          layout(this.shape.pegs, this.shape.disks, this.boardWidth()),
        );
        this.placeAll();
        if (held !== null) this.lift(held);
      }
    });
    this.observer.observe(this.element);
  }

  /** The board width for the view's size: compact under 560 pixels. */
  private boardWidth(): number {
    const width = this.element.clientWidth;
    return width > 0 && width < 560 ? COMPACT_WIDTH : BOARD_WIDTH;
  }

  show(board: Board, pegs: number, goal: number): void {
    const fresh =
      board.length !== this.shape.disks ||
      pegs !== this.shape.pegs ||
      goal !== this.goal;
    this.board = board;
    this.goal = goal;
    this.held = null;
    if (
      fresh ||
      this.diskNodes.length === 0 ||
      this.boardWidth() !== this.shape.width
    )
      this.build(layout(pegs, board.length, this.boardWidth()));
    this.placeAll();
    this.hint(null);
  }

  lift(peg: number | null): void {
    if (this.held !== null) {
      const disk = topDisk(this.board, this.held);
      this.diskNodes[disk]?.classList.remove("lifted");
      this.placeAll();
    }
    this.held = peg;
    if (peg === null) return;
    const disk = topDisk(this.board, peg);
    if (disk < 0) return;
    this.diskNodes[disk]!.classList.add("lifted");
    // Drawn last, so it passes over every other disk while it moves or is dragged.
    this.svg.append(this.diskNodes[disk]!);
    this.place(disk, { x: this.shape.pegX[peg]!, y: this.shape.liftY });
  }

  async move(move: Move, after: Board): Promise<void> {
    const disk = topDisk(this.board, move.from);
    if (disk < 0) return;
    this.hint(null);
    const node = this.diskNodes[disk]!;
    node.classList.remove("lifted");
    this.svg.append(node);
    const start = this.positions[disk]!;
    const level = stacks(after, this.shape.pegs)[move.to]!.length - 1;
    const end = restingPoint(this.shape, move.to, level);
    this.held = null;
    this.board = after;
    if (this.speed === 0) {
      this.placeAll();
      return;
    }
    const path = movePath(start, end, this.shape.liftY);
    const duration =
      this.speed * (0.6 + 0.4 * (Math.abs(end.x - start.x) / this.shape.width));
    this.moving = true;
    await new Promise<void>((resolve) => {
      const began = performance.now();
      const frame = (now: number) => {
        const t = Math.min((now - began) / duration, 1);
        this.place(disk, path(ease(t)));
        if (t < 1) requestAnimationFrame(frame);
        else resolve();
      };
      requestAnimationFrame(frame);
    });
    this.moving = false;
    node.classList.add("landed");
    setTimeout(() => node.classList.remove("landed"), 260);
  }

  hint(move: Move | null): void {
    this.ghost.replaceChildren();
    for (const node of this.diskNodes) node.classList.remove("hinted");
    if (!move) return;
    const disk = topDisk(this.board, move.from);
    if (disk < 0) return;
    this.diskNodes[disk]!.classList.add("hinted");
    const level = stacks(this.board, this.shape.pegs)[move.to]!.length;
    const at = restingPoint(this.shape, move.to, level);
    const width = this.shape.diskWidth[disk]!;
    const height = this.shape.diskHeight - 4;
    const from = this.positions[disk]!;
    const top = this.shape.liftY - 18;
    this.ghost.append(
      s("path", {
        class: "hint-arc",
        d: `M${from.x} ${from.y - height / 2 - 6}C${from.x} ${top} ${at.x} ${top} ${at.x} ${at.y - height / 2 - 10}`,
      }),
      s("rect", {
        class: "hint-slot",
        x: at.x - width / 2,
        y: at.y - height / 2,
        width,
        height,
        rx: height / 2,
      }),
    );
  }

  refuse(peg: number): void {
    const node = this.pegNodes[peg];
    node?.classList.remove("refused");
    void node?.getBoundingClientRect();
    node?.classList.add("refused");
    if (this.held !== null) {
      const disk = topDisk(this.board, this.held);
      const lifted = this.diskNodes[disk];
      lifted?.classList.remove("shake");
      void lifted?.getBoundingClientRect();
      lifted?.classList.add("shake");
    }
  }

  drag(clientX: number, clientY: number): void {
    if (this.held === null || this.moving) return;
    const disk = topDisk(this.board, this.held);
    const point = this.toBoard(clientX, clientY);
    this.place(disk, {
      x: point.x,
      y: Math.min(point.y, this.shape.floor - 20),
    });
  }

  pegAt(clientX: number, clientY: number): number | null {
    const { left, top, scale } = this.fit();
    const x = (clientX - left) / scale;
    const y = (clientY - top) / scale;
    if (x < 0 || x > this.shape.width || y < -40 || y > this.shape.height)
      return null;
    return pegAt(this.shape, x);
  }

  columns(): DOMRect[] {
    const { left, top, scale } = this.fit();
    const column = this.shape.width / this.shape.pegs;
    return this.shape.pegX.map(
      (x) =>
        new DOMRect(
          left + (x - column / 2) * scale,
          top,
          column * scale,
          this.shape.height * scale,
        ),
    );
  }

  setSpeed(milliseconds: number): void {
    this.speed = milliseconds;
  }

  destroy(): void {
    this.observer.disconnect();
    this.element.remove();
  }

  // --- Drawing ---
  /** Where the drawing sits on the screen: the SVG keeps its shape and centers in its box. */
  private fit(): { left: number; top: number; scale: number } {
    const box = this.svg.getBoundingClientRect();
    const scale =
      Math.min(box.width / this.shape.width, box.height / this.shape.height) ||
      1;
    return {
      left: box.left + (box.width - this.shape.width * scale) / 2,
      top: box.top + (box.height - this.shape.height * scale) / 2,
      scale,
    };
  }

  /** Converts a point on the screen into board units. */
  private toBoard(clientX: number, clientY: number): { x: number; y: number } {
    const { left, top, scale } = this.fit();
    return { x: (clientX - left) / scale, y: (clientY - top) / scale };
  }

  private place(disk: number, at: { x: number; y: number }): void {
    this.positions[disk] = at;
    this.diskNodes[disk]!.setAttribute(
      "transform",
      `translate(${at.x} ${at.y})`,
    );
  }

  /** Puts every disk where the board says, with the lifted one hovering. */
  private placeAll(): void {
    stacks(this.board, this.shape.pegs).forEach((stack, peg) =>
      stack.forEach((disk, level) =>
        this.place(disk, restingPoint(this.shape, peg, level)),
      ),
    );
  }

  /** Builds the scene for a new size: gradients, floor, pegs, and one group per disk. */
  private build(shape: Layout): void {
    this.shape = shape;
    const { width, height, floor, pegHeight, diskHeight, pegX } = shape;
    this.svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    const defs = s(
      "defs",
      {},
      s(
        "linearGradient",
        { id: "rw-brass", x1: 0, x2: 1, y1: 0, y2: 0 },
        s("stop", { offset: 0, "stop-color": "#8A6A2C" }),
        s("stop", { offset: 0.45, "stop-color": "#F3D58C" }),
        s("stop", { offset: 1, "stop-color": "#9C7A35" }),
      ),
      s(
        "linearGradient",
        { id: "rw-stone", x1: 0, x2: 0, y1: 0, y2: 1 },
        s("stop", { offset: 0, "stop-color": "#4A3F86" }),
        s("stop", { offset: 1, "stop-color": "#221C4F" }),
      ),
      s(
        "radialGradient",
        { id: "rw-glow", cx: 0.5, cy: 0.5, r: 0.5 },
        s("stop", { offset: 0, "stop-color": "#F2A65A", "stop-opacity": 0.42 }),
        s("stop", { offset: 1, "stop-color": "#F2A65A", "stop-opacity": 0 }),
      ),
      ...DISK_COLORS.slice(0, shape.disks).map((color, disk) =>
        s(
          "linearGradient",
          { id: `rw-disk-${disk}`, x1: 0, x2: 0, y1: 0, y2: 1 },
          s("stop", { offset: 0, "stop-color": shade(color, 0.38) }),
          s("stop", { offset: 0.45, "stop-color": color }),
          s("stop", { offset: 1, "stop-color": shade(color, -0.32) }),
        ),
      ),
    );
    const glow = s("ellipse", {
      class: "floor-glow",
      cx: width / 2,
      cy: floor + 10,
      rx: width * 0.55,
      ry: 70,
      fill: "url(#rw-glow)",
    });
    // The base is a slab: a lit top face and a darker front face, so it has some depth.
    const base = s(
      "g",
      { class: "base" },
      s("rect", {
        x: 14,
        y: floor + 6,
        width: width - 28,
        height: 34,
        rx: 14,
        class: "base-front",
      }),
      s("rect", {
        x: 20,
        y: floor,
        width: width - 40,
        height: 22,
        rx: 11,
        fill: "url(#rw-stone)",
      }),
      s("rect", {
        x: 34,
        y: floor + 2,
        width: width - 68,
        height: 3,
        rx: 1.5,
        class: "base-shine",
      }),
    );
    this.pegNodes = pegX.map((x, peg) => {
      const goal = peg === this.goal;
      return s(
        "g",
        { class: `peg${goal ? " goal" : ""}` },
        s("rect", {
          class: "peg-rod",
          x: x - 6,
          y: floor - pegHeight,
          width: 12,
          height: pegHeight + 4,
          rx: 6,
          fill: "url(#rw-brass)",
        }),
        s("ellipse", {
          class: "peg-socket",
          cx: x,
          cy: floor + 3,
          rx: 16,
          ry: 4,
        }),
        s("text", {
          class: "peg-label",
          x,
          y: floor + 72,
          "text-anchor": "middle",
        }),
        ...(goal
          ? [
              s("rect", {
                class: "goal-pill",
                x: x - 30,
                y: floor + 82,
                width: 60,
                height: 22,
                rx: 11,
              }),
              Object.assign(
                s("text", {
                  class: "goal-text",
                  x,
                  y: floor + 97,
                  "text-anchor": "middle",
                }),
                { textContent: t().goal },
              ),
            ]
          : []),
      );
    });
    this.pegNodes.forEach((node, peg) => {
      node.querySelector(".peg-label")!.textContent = pegName(peg);
    });
    this.diskNodes = DISK_COLORS.slice(0, shape.disks).map((_, disk) => {
      const w = shape.diskWidth[disk]!;
      const h = diskHeight - 4;
      return s(
        "g",
        { class: "disk" },
        s(
          "g",
          { class: "disk-body" },
          s("rect", {
            x: -w / 2,
            y: -h / 2,
            width: w,
            height: h,
            rx: h / 2,
            fill: `url(#rw-disk-${disk})`,
          }),
          s("rect", {
            class: "disk-shine",
            x: -w / 2 + h / 2,
            y: -h / 2 + 3,
            width: Math.max(w - h, 4),
            height: Math.max(h * 0.22, 2),
            rx: 2,
          }),
          ...(h >= 16
            ? [
                Object.assign(
                  s("text", {
                    class: "disk-number",
                    x: 0,
                    y: 0,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                    "font-size": Math.min(h * 0.6, 22),
                  }),
                  { textContent: String(disk + 1) },
                ),
              ]
            : []),
        ),
      );
    });
    this.positions = this.diskNodes.map(() => ({ x: 0, y: 0 }));
    this.svg.replaceChildren(
      defs,
      glow,
      base,
      ...this.pegNodes,
      this.ghost,
      ...[...this.diskNodes].reverse(),
    );
  }
}
