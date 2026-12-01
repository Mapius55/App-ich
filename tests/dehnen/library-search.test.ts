import { describe, expect, it } from "vitest";
import { matches, normalize, search } from "../../dehnen/src/data/index.ts";
import type { ExerciseText, Position } from "../../dehnen/src/types.ts";

function ex(id: string, name: string, position: Position, over: Partial<ExerciseText> = {}): ExerciseText {
  return {
    id,
    name,
    family: id,
    variant: null,
    kind: "statisch",
    position,
    regions: ["huefte_seitlich"],
    equipment: [],
    unilateral: false,
    level: 1,
    seconds: 30,
    tags: [],
    intro: "",
    steps: [],
    cues: [],
    avoid: "",
    feel: "",
    slalom: "",
    ...over,
  } as ExerciseText;
}

const standing = ex("a", "Beckenkreisen im Stand", "stehend");
const standingNoWord = ex("b", "Wandsitz", "stehend");
const kneeling = ex("c", "Leistendehnung im Halbkniestand", "kniend");
const kneeling2 = ex("d", "Paddel-Rotation im Kniestand", "kniend");
const squat = ex("e", "Hocke zu Vorbeuge", "hocke", { alias: "Squat to Stand" });
const lying = ex("f", "Beinheben", "seitlage");
const all = [kneeling, squat, kneeling2, standingNoWord, standing, lying];

describe("search", () => {
  it("Stand finds standing exercises, not the kneeling stand", () => {
    expect(matches(kneeling, "Stand")).toBe(false);
    expect(matches(kneeling2, "stand")).toBe(false);
    expect(matches(standing, "Stand")).toBe(true);
    expect(matches(standingNoWord, "Stand")).toBe(true);
  });

  it("stehend and stehen find the position", () => {
    expect(search("stehend", all).map((e) => e.id)).toEqual(["b", "a"]);
    expect(search("Stehen", all).every((e) => e.position === "stehend")).toBe(true);
  });

  it("puts exercises in the named position first", () => {
    const ids = search("Stand", all).map((e) => e.id);
    expect(ids.slice(0, 2).sort()).toEqual(["a", "b"]);
    expect(ids[0]).toBe("a");
    expect(ids).toContain("e");
    expect(ids).not.toContain("c");
  });

  it("Kniestand still finds the kneeling exercises", () => {
    expect(search("Kniestand", all).map((e) => e.id).sort()).toEqual(["c", "d"]);
  });

  it("liegend finds lying positions", () => {
    expect(search("liegend", all).map((e) => e.id)).toEqual(["f"]);
  });

  it("other words still match inside compounds", () => {
    expect(matches(kneeling, "dehnung")).toBe(true);
    expect(matches(kneeling, "Leiste")).toBe(true);
    expect(normalize("Hüfte")).toBe(normalize("Huefte"));
  });

  it("works on the real catalogue: no kneeling exercise among the hits for Stand", () => {
    const hits = search("Stand");
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.some((e) => e.position === "kniend")).toBe(false);
    expect(hits[0]!.position).toBe("stehend");
  });
});
