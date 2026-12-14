import { describe, expect, it } from "vitest";
import { fmtBytes, fmtClock, fmtDay, fmtDelta, fmtSeconds } from "../src/lib/time";

describe("times as result lists print them", () => {
  it("shows seconds with hundredths", () => {
    expect(fmtSeconds(94310)).toBe("94.31");
    expect(fmtSeconds(0)).toBe("0.00");
    expect(fmtSeconds(104520)).toBe("104.52");
    expect(fmtSeconds(5)).toBe("0.00");
  });
  it("cuts instead of rounding up, so a clock never shows a time it has not reached", () => {
    expect(fmtSeconds(94319)).toBe("94.31");
    expect(fmtSeconds(999, 1)).toBe("0.9");
    expect(fmtSeconds(23450, 1)).toBe("23.4");
  });
  it("marks the seconds before the start with a minus sign", () => {
    expect(fmtSeconds(-2100)).toBe("−2.10");
  });
  it("writes differences with their sign", () => {
    expect(fmtDelta(610)).toBe("+0.61");
    expect(fmtDelta(-1200)).toBe("−1.20");
    expect(fmtDelta(4)).toBe("0.00");
  });
  it("formats film lengths and sizes", () => {
    expect(fmtClock(7400)).toBe("0:07");
    expect(fmtClock(102000)).toBe("1:42");
    expect(fmtBytes(31 * 1024 * 1024)).toBe("31 MB");
    expect(fmtBytes(2.5 * 1024 * 1024)).toBe("2.5 MB");
    expect(fmtBytes(300 * 1024)).toBe("300 KB");
  });
  it("names today and yesterday, dates the rest", () => {
    const now = new Date(2026, 11, 14, 15, 0);
    expect(fmtDay(new Date(2026, 11, 14, 9, 0).toISOString(), now)).toBe("Heute");
    expect(fmtDay(new Date(2026, 11, 13, 23, 0).toISOString(), now)).toBe("Gestern");
    expect(fmtDay(new Date(2026, 11, 12, 10, 0).toISOString(), now)).toBe("Sa, 12. Dez.");
    expect(fmtDay(new Date(2025, 5, 1, 10, 0).toISOString(), now)).toBe("So, 1. Juni 2025");
  });
});
