import { describe, expect, it } from "vitest";
import { EXERCISES as exercises } from "../../dehnen/src/data/index.ts";
import { modeLabel, setupLine } from "../../dehnen/src/player/steps.ts";

describe("modeLabel", () => {
  it("stretches and static holds say hold, movements say how fast", () => {
    expect(modeLabel({ kind: "statisch", motion: "" })).toBe("Halten");
    expect(modeLabel({ kind: "kraft", tempo: 6, motion: "START: plank. Static hold, calm breathing." })).toBe("Halten");
    expect(modeLabel({ kind: "aktiv", tempo: 4, motion: "CYCLE of 4 s" })).toBe("Langsam wiederholen, ca. 4 s pro Wdh.");
    expect(modeLabel({ kind: "dynamisch", motion: "" })).toBe("Langsam wiederholen");
  });

  it("every exercise gets a line without dashes or exclamation marks", () => {
    for (const e of exercises) {
      const line = modeLabel(e);
      expect(line.length).toBeGreaterThan(0);
      expect(line).not.toMatch(/[–—!ß]/);
    }
  });
});

describe("setupLine", () => {
  it("keeps the first clause", () => {
    expect(setupLine("Leg dich auf die rechte Seite, das untere Bein gebeugt, der Kopf ruht auf dem rechten Arm.")).toBe("Leg dich auf die rechte Seite");
    expect(setupLine("Starte im Vierfüssler und stelle die Zehen auf.")).toBe("Starte im Vierfüssler und stelle die Zehen auf");
  });

  it("a long first clause is cut at its first und", () => {
    expect(setupLine("Fass das Paddel etwas breiter als schulterbreit und strecke es über den Kopf.")).toBe("Fass das Paddel etwas breiter als schulterbreit");
  });

  it("keeps words like 90/90 whole and gives an empty line for empty text", () => {
    expect(setupLine("Setz dich in den 90/90-Sitz mit dem linken Bein vorne.")).toBe("Setz dich in den 90/90-Sitz mit dem linken Bein vorne");
    expect(setupLine("  ")).toBe("");
  });

  it("is short for every exercise in the library", () => {
    for (const e of exercises) {
      const line = setupLine(e.steps[0] ?? e.intro);
      expect(line.length).toBeGreaterThan(3);
      expect(line.length).toBeLessThanOrEqual(90);
    }
  });
});
