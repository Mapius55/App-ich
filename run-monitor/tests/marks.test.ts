import { describe, expect, it } from "vitest";
import { addMark, moments, penaltyWords, removeMark, result, setFinish, setGate, setStart } from "../src/lib/marks";
import type { Mark } from "../src/lib/types";

const run = (startMs: number | null, finishMs: number | null, marks: Mark[] = []) => ({ startMs, finishMs, marks, durationMs: 120_000 });
const m = (id: string, type: Mark["type"], t: number): Mark => ({ id, type, t });

describe("what a run amounts to", () => {
  it("adds 2 seconds per touch and 50 per missed gate to the run time", () => {
    const r = result(run(4000, 98_310, [m("a", "pen2", 30_000), m("b", "pen2", 50_000), m("c", "pen50", 70_000)]));
    expect(r.runMs).toBe(94_310);
    expect(r.penaltySec).toBe(54);
    expect(r.totalMs).toBe(148_310);
    expect(r.touches).toBe(2);
    expect(r.misses).toBe(1);
  });
  it("has no time until start and finish are both set", () => {
    expect(result(run(null, null)).totalMs).toBeNull();
    expect(result(run(4000, null, [m("a", "pen2", 9000)])).totalMs).toBeNull();
    expect(result(run(4000, null, [m("a", "pen2", 9000)])).penaltySec).toBe(2);
  });
  it("counts splits from the start, in the order they were passed", () => {
    const r = result(run(4000, 98_000, [m("late", "split", 64_000), m("early", "split", 34_000), m("before", "split", 1000)]));
    expect(r.splits).toEqual([
      { id: "early", n: 1, ms: 30_000 },
      { id: "late", n: 2, ms: 60_000 },
    ]);
  });
});

describe("editing marks", () => {
  it("adds and removes marks, keeping them in time order", () => {
    let r = run(1000, null);
    r = addMark(r, "pen2", 9000, "x");
    r = addMark(r, "split", 5000, "y");
    expect(r.marks.map((k) => k.id)).toEqual(["y", "x"]);
    r = removeMark(r, "y");
    expect(r.marks.map((k) => k.id)).toEqual(["x"]);
  });
  it("refuses a finish at or before the start", () => {
    const r = run(5000, null);
    expect(setFinish(r, 5000)).toBe(r);
    expect(setFinish(r, 4000)).toBe(r);
    expect(setFinish(run(null, null), 4000).finishMs).toBeNull();
    expect(setFinish(r, 9000.4).finishMs).toBe(9000);
  });
  it("drops a finish that a moved start has overtaken", () => {
    expect(setStart(run(1000, 9000), 9500).finishMs).toBeNull();
    expect(setStart(run(1000, 9000), 2000).finishMs).toBe(9000);
  });
  it("stores and clears a gate number", () => {
    let r = run(0, null, [m("a", "pen2", 1000)]);
    r = setGate(r, "a", 7);
    expect(r.marks[0].gate).toBe(7);
    r = setGate(r, "a", undefined);
    expect("gate" in r.marks[0]).toBe(false);
  });
});

describe("the list under the film", () => {
  it("names every moment and times it from the start", () => {
    const list = moments(run(4000, 98_000, [m("s", "split", 34_000), m("p", "pen50", 60_000)]));
    expect(list.map((x) => [x.label, x.sinceStart])).toEqual([
      ["Start", 0],
      ["Zwischenzeit 1", 30_000],
      ["Tor ausgelassen", 56_000],
      ["Ziel", 94_000],
    ]);
  });
  it("puts penalties into words", () => {
    expect(penaltyWords({ touches: 1, misses: 0 })).toBe("1 Berührung");
    expect(penaltyWords({ touches: 2, misses: 1 })).toBe("2 Berührungen, 1 Tor ausgelassen");
    expect(penaltyWords({ touches: 0, misses: 0 })).toBe("");
  });
});
