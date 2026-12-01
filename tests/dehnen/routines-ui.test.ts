import { describe, expect, it } from "vitest";
import { parseRoute, resolveTab } from "../../dehnen/src/router.ts";
import { focusTitle, NAME_MAX, nameCount } from "../../dehnen/src/ui/routine-kit.tsx";
import { secondsOptions, uniformDescription } from "../../dehnen/src/ui/rhythm.tsx";

describe("tab of a route", () => {
  it("tabs and their screens keep their own tab", () => {
    expect(resolveTab("routine", "heute", "heute")).toBe("routinen");
    expect(resolveTab("library", undefined, "routinen")).toBe("uebungen");
    expect(resolveTab("session", undefined, "heute")).toBeNull();
  });

  it("Mix and Einstellungen keep the tab they were opened from", () => {
    expect(resolveTab("mix", undefined, "routinen")).toBe("routinen");
    expect(resolveTab("mix", undefined, "heute")).toBe("heute");
    expect(resolveTab("settings", undefined, "routinen")).toBe("routinen");
    expect(resolveTab("exercise", undefined, "routinen")).toBe("routinen");
  });

  it("back and forward use the remembered tab of the entry", () => {
    expect(resolveTab("mix", "heute", "routinen")).toBe("heute");
  });

  it("a cold start or a way from the player falls back to the route's own tab, never to no tab bar", () => {
    expect(resolveTab("mix", undefined, undefined)).toBe("routinen");
    expect(resolveTab("mix", undefined, null)).toBe("routinen");
    expect(resolveTab("settings", undefined, null)).toBe("heute");
    expect(resolveTab("exercise", undefined, null)).toBe("uebungen");
    expect(parseRoute("/mix").tab).toBe("routinen");
  });
});

describe("focusTitle", () => {
  it("names every chosen region", () => {
    expect(focusTitle([])).toBe("");
    expect(focusTitle(["Flanke"])).toBe("Flanke");
    expect(focusTitle(["Hüftbeuger", "Flanke"])).toBe("Hüftbeuger und Flanke");
    expect(focusTitle(["Seitliche Hüfte", "Hüftbeuger", "Flanke"])).toBe("Seitliche Hüfte, Hüftbeuger und Flanke");
  });

  it("stays short with more than three", () => {
    expect(focusTitle(["A", "B", "C", "D", "E"])).toBe("A, B und 3 weitere");
  });
});

describe("name counter", () => {
  it("appears only close to the limit", () => {
    expect(nameCount("Abend")).toBeNull();
    expect(nameCount("x".repeat(NAME_MAX))).toBe(`${NAME_MAX} von ${NAME_MAX} Zeichen`);
    expect(NAME_MAX).toBeGreaterThanOrEqual(60);
  });
});

describe("rhythm texts", () => {
  it("the description of Gleichmässig follows its state", () => {
    expect(uniformDescription(true)).toMatch(/^An:/);
    expect(uniformDescription(false)).toMatch(/^Aus:/);
    expect(uniformDescription(false)).toContain("eigenen Dauer");
  });

  it("offers a stored value that is not among the choices", () => {
    expect(secondsOptions([30, 45], 50).map((o) => o.value)).toEqual([30, 45, 50]);
    expect(secondsOptions([30, 45], 45).map((o) => o.value)).toEqual([30, 45]);
  });
});
