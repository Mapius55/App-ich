import { describe, expect, it } from "vitest";
import { EXERCISES } from "../../dehnen/src/data/index.ts";
import { hasAnim } from "../../dehnen/src/figure/index.ts";
import { mix, mixSeed } from "../../dehnen/src/logic/mix.ts";
import { THEMES, aboutMinutes, themeById, themePool } from "../../dehnen/src/logic/themes.ts";
import { DEFAULT_SETTINGS } from "../../dehnen/src/types.ts";

// the catalogue as a production build sees it: only exercises with an animation
const SHOWN = EXERCISES.filter((e) => hasAnim(e.id));

describe("themes", () => {
  it("falls back to the first theme for unknown ids", () => {
    expect(themeById("nope").id).toBe(THEMES[0].id);
    expect(themeById(null).id).toBe(THEMES[0].id);
  });

  it("names the lateral hip only on its own theme", () => {
    for (const t of THEMES.filter((x) => x.id !== "huefte")) expect(t.line).not.toMatch(/seitliche/i);
  });
});

describe("themePool: Nur im Stehen", () => {
  it("keeps every exercise when off", () => {
    expect(themePool(SHOWN, false)).toHaveLength(SHOWN.length);
  });

  it("keeps only standing exercises when on", () => {
    const pool = themePool(SHOWN, true);
    expect(pool.length).toBeGreaterThan(0);
    expect(pool.every((e) => e.position === "stehend")).toBe(true);
  });

  it("gives every theme a standing session of at least two exercises, even in five minutes", () => {
    const settings = { ...DEFAULT_SETTINGS, focus: [...DEFAULT_SETTINGS.focus], equipment: [...DEFAULT_SETTINGS.equipment] };
    for (const t of THEMES) {
      for (const minutes of [5, 10]) {
        const r = mix({ minutes, settings, exercises: themePool(SHOWN, true), seed: `${mixSeed("2026-12-01", 0)}|${t.id}`, kinds: t.kinds, focus: t.focus, focusShare: t.focusShare });
        const ids = new Set(r.items.map((it) => it.exercise));
        expect(r.items.length, `${t.id} ${minutes} Min`).toBeGreaterThanOrEqual(2);
        expect(SHOWN.filter((e) => ids.has(e.id)).every((e) => e.position === "stehend")).toBe(true);
      }
    }
  });
});

describe("aboutMinutes", () => {
  it("says ca. and rounds to whole minutes", () => {
    expect(aboutMinutes(313)).toBe("ca. 5 Min");
    expect(aboutMinutes(207)).toBe("ca. 3 Min");
    expect(aboutMinutes(45)).toBe("ca. 45 Sek");
    expect(aboutMinutes(Number.NaN)).toBe("ca. 0 Sek");
  });
});
