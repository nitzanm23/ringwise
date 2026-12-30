/** RingWise: keyboard shortcut and board layout tests. */

import { describe, expect, it } from "vitest";
import {
  layout,
  movePath,
  pegAt,
  restingPoint,
  COMPACT_WIDTH,
} from "../src/app/board/layout";
import { commandFor, shortcuts } from "../src/app/keys";

describe("keyboard shortcuts", () => {
  it("pick pegs by number, only as many as the board has", () => {
    expect(commandFor({ key: "1" }, 3)).toEqual({ kind: "peg", peg: 0 });
    expect(commandFor({ key: "3" }, 3)).toEqual({ kind: "peg", peg: 2 });
    expect(commandFor({ key: "4" }, 3)).toBeNull();
    expect(commandFor({ key: "4" }, 4)).toEqual({ kind: "peg", peg: 3 });
  });

  it("move the cursor and lift or drop with the arrows, Enter, and Space", () => {
    expect(commandFor({ key: "ArrowLeft" }, 3)).toEqual({
      kind: "cursor",
      step: -1,
    });
    expect(commandFor({ key: "ArrowRight" }, 3)).toEqual({
      kind: "cursor",
      step: 1,
    });
    for (const key of ["ArrowUp", "ArrowDown", "Enter", " "])
      expect(commandFor({ key }, 3)).toEqual({ kind: "select" });
  });

  it("undo with U or Ctrl+Z, and redo with Shift+Ctrl+Z or Ctrl+Y", () => {
    expect(commandFor({ key: "u" }, 3)).toEqual({ kind: "undo" });
    expect(commandFor({ key: "z", ctrlKey: true }, 3)).toEqual({
      kind: "undo",
    });
    expect(commandFor({ key: "Z", metaKey: true, shiftKey: true }, 3)).toEqual({
      kind: "redo",
    });
    expect(commandFor({ key: "y", ctrlKey: true }, 3)).toEqual({
      kind: "redo",
    });
  });

  it("leave other shortcuts to the browser", () => {
    expect(commandFor({ key: "r", ctrlKey: true }, 3)).toBeNull();
    expect(commandFor({ key: "h", altKey: true }, 3)).toBeNull();
    expect(commandFor({ key: "q" }, 3)).toBeNull();
  });

  it("are all listed in the help, in words", () => {
    expect(shortcuts().map(([, action]) => action)).toContain(
      "Hint with a reason",
    );
    expect(shortcuts().flat().join(" ")).not.toMatch(/[\u2013\u2014;]/);
  });
});

describe("the board layout", () => {
  it("gives each peg an equal column and finds the peg under a point", () => {
    const shape = layout(4, 5);
    expect(shape.pegX).toEqual([125, 375, 625, 875]);
    expect(pegAt(shape, 10)).toBe(0);
    expect(pegAt(shape, 600)).toBe(2);
    expect(pegAt(shape, 2000)).toBe(3);
  });

  it("grows the disks from the smallest to the largest, inside their columns", () => {
    const shape = layout(3, 10);
    for (let disk = 1; disk < 10; disk++)
      expect(shape.diskWidth[disk]).toBeGreaterThan(shape.diskWidth[disk - 1]!);
    expect(shape.diskWidth.at(-1)).toBeLessThan(1000 / 3);
  });

  it("fits ten disks on a peg and keeps a few disks thick", () => {
    const ten = layout(3, 10);
    expect(ten.diskHeight * 10).toBeLessThan(ten.pegHeight);
    expect(layout(3, 3).diskHeight).toBe(40);
    expect(layout(3, 3, COMPACT_WIDTH).diskHeight).toBe(56);
  });

  it("stacks disks upward from the floor", () => {
    const shape = layout(3, 3);
    expect(restingPoint(shape, 1, 0).y).toBeGreaterThan(
      restingPoint(shape, 1, 1).y,
    );
    expect(restingPoint(shape, 1, 0).x).toBe(shape.pegX[1]);
  });

  it("moves a disk up, across, and down, through the hover height", () => {
    const path = movePath({ x: 100, y: 400 }, { x: 700, y: 420 }, 100);
    expect(path(0)).toEqual({ x: 100, y: 400 });
    expect(path(1)).toEqual({ x: 700, y: 420 });
    const middle = path(0.5);
    expect(middle.y).toBe(100);
    expect(middle.x).toBeGreaterThan(100);
  });
});
