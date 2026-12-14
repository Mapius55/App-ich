import { describe, expect, it } from "vitest";
import { anchorMs, deltas, pair, sharedAnchors, videoTime } from "../src/lib/compare";
import type { Mark } from "../src/lib/types";

const run = (startMs: number | null, finishMs: number | null, splits: number[], durationMs: number, pens: Mark[] = []) => ({
  startMs,
  finishMs,
  durationMs,
  marks: [...splits.map((t, i): Mark => ({ id: `s${i}`, type: "split", t })), ...pens],
});

// A starts 4 s into its film, B 10 s into its own
const A = run(4000, 98_000, [34_000, 64_000], 105_000);
const B = run(10_000, 106_000, [41_000, 73_000], 112_000, [{ id: "p", type: "pen2", t: 50_000 }]);

describe("two runs on one clock", () => {
  it("lines both films up at their start", () => {
    const p = pair(A, B, "start");
    expect(p.offA).toBe(4000);
    expect(p.offB).toBe(10_000);
    // the clock begins where the longer lead-in begins and ends with the longer film
    expect(p.from).toBe(-10_000);
    expect(p.to).toBe(102_000);
    expect(videoTime(p.offA, A.durationMs, 0)).toEqual({ t: 4000, inside: true });
    expect(videoTime(p.offB, B.durationMs, 0)).toEqual({ t: 10_000, inside: true });
  });
  it("holds a film at its first or last picture outside its length", () => {
    const p = pair(A, B, "start");
    expect(videoTime(p.offA, A.durationMs, -8000)).toEqual({ t: 0, inside: false });
    expect(videoTime(p.offA, A.durationMs, 101_500)).toEqual({ t: 105_000, inside: false });
  });
  it("can line up at a split or the finish instead", () => {
    expect(anchorMs(A, 2)).toBe(64_000);
    expect(pair(A, B, 2).offB).toBe(73_000);
    expect(pair(A, B, "finish").offA).toBe(98_000);
    expect(sharedAnchors(A, B)).toEqual(["start", 1, 2, "finish"]);
  });
  it("offers only the anchors both runs have", () => {
    const noSplits = run(2000, null, [], 50_000);
    expect(sharedAnchors(A, noSplits)).toEqual(["start"]);
    expect(pair(A, run(null, null, [], 50_000), "start").offB).toBe(0);
  });
  it("shifts B by the nudge", () => {
    expect(pair(A, B, "start", 33).offB).toBe(10_033);
  });
  it("lists where B gains or loses", () => {
    expect(deltas(A, B)).toEqual([
      { label: "Zwischenzeit 1", a: 30_000, b: 31_000, delta: 1000 },
      { label: "Zwischenzeit 2", a: 60_000, b: 63_000, delta: 3000 },
      { label: "Laufzeit", a: 94_000, b: 96_000, delta: 2000 },
      { label: "Total", a: 94_000, b: 98_000, delta: 4000 },
    ]);
  });
});
