import { describe, expect, it } from "vitest";
import { emptyTake, takeReducer, undoLabel, type Take, type TakeAction } from "../src/lib/take";

const play = (actions: TakeAction[], from: Take = emptyTake) => actions.reduce(takeReducer, from);

describe("tapping while filming", () => {
  it("records start, split, penalties and finish", () => {
    const t = play([
      { type: "start", t: 3000 },
      { type: "mark", mark: "split", t: 33_000, id: "s" },
      { type: "mark", mark: "pen2", t: 40_000, id: "p" },
      { type: "finish", t: 97_000 },
    ]);
    expect(t.startMs).toBe(3000);
    expect(t.finishMs).toBe(97_000);
    expect(t.marks.map((m) => m.type)).toEqual(["split", "pen2"]);
  });
  it("ignores penalties and splits before the start, and a second start", () => {
    const t = play([
      { type: "mark", mark: "pen2", t: 100 },
      { type: "mark", mark: "split", t: 200 },
      { type: "start", t: 3000 },
      { type: "start", t: 5000 },
    ]);
    expect(t.marks).toEqual([]);
    expect(t.startMs).toBe(3000);
  });
  it("still takes a penalty after the finish, but no split", () => {
    const t = play([
      { type: "start", t: 1000 },
      { type: "finish", t: 9000 },
      { type: "mark", mark: "pen50", t: 9500, id: "late" },
      { type: "mark", mark: "split", t: 9600 },
    ]);
    expect(t.marks.map((m) => m.id)).toEqual(["late"]);
  });
  it("takes taps back one by one, newest first", () => {
    let t = play([
      { type: "start", t: 1000 },
      { type: "mark", mark: "pen50", t: 4000, id: "p" },
      { type: "finish", t: 9000 },
    ]);
    expect(undoLabel(t)).toBe("Ziel");
    t = takeReducer(t, { type: "undo" });
    expect(t.finishMs).toBeNull();
    expect(undoLabel(t)).toBe("+50");
    t = takeReducer(t, { type: "undo" });
    expect(t.marks).toEqual([]);
    expect(undoLabel(t)).toBe("Start");
    t = takeReducer(t, { type: "undo" });
    expect(t).toEqual(emptyTake);
    expect(undoLabel(t)).toBeNull();
  });
  it("removes one mark by itself and forgets it for undo", () => {
    let t = play([
      { type: "start", t: 1000 },
      { type: "mark", mark: "pen2", t: 2000, id: "a" },
      { type: "mark", mark: "pen2", t: 3000, id: "b" },
    ]);
    t = takeReducer(t, { type: "remove", id: "b" });
    expect(t.marks.map((m) => m.id)).toEqual(["a"]);
    expect(undoLabel(t)).toBe("+2");
    t = takeReducer(t, { type: "undo" });
    expect(t.marks).toEqual([]);
  });
});
