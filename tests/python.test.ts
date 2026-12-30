/**
 * RingWise: Pyodide tests.
 *
 * Runs the ringwise package inside Pyodide, in Node, the way the web app's worker does, and
 * checks that the answers have the shapes the page reads (src/app/engine/types.ts). The rules
 * themselves are tested with pytest, in python/tests/.
 */

import { beforeAll, describe, expect, it } from "vitest";
import { BrowserEngine, type WorkerLike } from "../src/app/engine/browser";
import type { Reply, Request } from "../src/app/engine/protocol";
import { callPython, PythonEngine, startPython } from "./python-engine";

const engine = new PythonEngine();

beforeAll(async () => {
  await startPython();
});

describe("the package in Pyodide", () => {
  it("starts and names its versions", async () => {
    const versions = await engine.ready;
    expect(versions.Engine).toMatch(/^\d+\.\d+\.\d+$/);
    expect(versions.Python).toMatch(/^3\.\d+/);
  });

  it("lists the climb, the puzzles, and the daily puzzle for a date", async () => {
    const catalog = await engine.call("catalog", "2026-12-20");
    expect(catalog.climb).toHaveLength(10);
    expect(catalog.climb[0]).toEqual({
      id: "climb-1",
      title: "Step 1: 3 disks, 3 pegs",
      disks: 3,
      pegs: 3,
      start: [0, 0, 0],
      goal: 2,
      minimum: 7,
    });
    expect(catalog.daily).toMatchObject({ id: "daily-2026-12-20", pegs: 4 });
  });

  it("plays a move and reports it with the coach's verdict", async () => {
    const started = (await engine.call("start", "climb-1"))!;
    expect(started.state).toMatchObject({ moves: 0, left: 7, held: null });
    await engine.call("select", started.session, 0);
    const { selection, state } = await engine.call(
      "select",
      started.session,
      2,
    );
    expect(selection).toMatchObject({
      kind: "drop",
      report: { from: 0, to: 2, verdict: "best", left: 6 },
    });
    expect(state.board).toEqual([2, 0, 0]);
  });

  it("sends the lessons with the watch step's plan", async () => {
    const lessons = await engine.call("lessons");
    expect(lessons.map((lesson) => lesson.id)).toEqual([
      "rule",
      "two",
      "backward",
      "recursion",
      "rhythm",
      "four",
    ]);
    const watch = lessons
      .flatMap((lesson) => lesson.steps)
      .find((step) => step.kind === "watch");
    expect(watch?.kind === "watch" && watch.plan[0]?.calls.length).toBe(
      watch?.kind === "watch" ? watch.disks : 0,
    );
  });

  it("turns a Python error into a message the page can show", async () => {
    await expect(callPython("select", 999, 0)).rejects.toThrow(
      "This game is closed",
    );
    await expect(callPython("exec", "[]")).rejects.toThrow("Unknown call");
  });
});

describe("the browser engine", () => {
  it("matches each answer to its request, and rejects on an error", async () => {
    const sent: Request[] = [];
    const worker: WorkerLike = {
      onmessage: null,
      postMessage: (message) => sent.push(message),
    };
    const browser = new BrowserEngine(worker);
    const reply = (data: Reply) =>
      worker.onmessage!({ data } as MessageEvent<Reply>);
    reply({ kind: "ready", versions: { Engine: "1.0.0" } });
    await expect(browser.ready).resolves.toEqual({ Engine: "1.0.0" });
    const first = browser.call("game", "climb-1");
    const second = browser.call("game", "nothing");
    expect(sent.map((message) => message.args)).toEqual([
      '["climb-1"]',
      '["nothing"]',
    ]);
    reply({ kind: "error", id: sent[1]!.id, message: "No such game" });
    reply({ kind: "result", id: sent[0]!.id, value: '{"id":"climb-1"}' });
    await expect(first).resolves.toEqual({ id: "climb-1" });
    await expect(second).rejects.toThrow("No such game");
  });

  it("fails to start when the worker does", async () => {
    const worker: WorkerLike = { onmessage: null, postMessage: () => {} };
    const browser = new BrowserEngine(worker);
    worker.onmessage!({
      data: { kind: "failed", message: "No WebAssembly" },
    } as MessageEvent<Reply>);
    await expect(browser.ready).rejects.toThrow("No WebAssembly");
  });
});
