// Zeit in Worten, so wie sie in den Zeichnungen steht.

import { describe, expect, it } from "vitest";
import { addDays, atTime, dayDiff, fmtAgo, fmtClock, fmtDate, fmtDay, fmtDuration, fmtKm, fmtRelDay, fmtStamp, fmtTime, fmtTrackTime, fmtWhen, weekdayIndex } from "../src/domain/time";

const NOW = new Date(2026, 11, 3, 10, 0); // Donnerstag
const SKI = new Date(2026, 11, 5, 6, 42);

describe("Tag und Uhrzeit", () => {
  it("beginnt die Woche am Montag", () => {
    expect(weekdayIndex(NOW)).toBe(3);
    expect(weekdayIndex(new Date(2026, 11, 6))).toBe(6);
  });
  it("schreibt Tag und Zeit wie im Heft", () => {
    expect(fmtTime(SKI)).toBe("06:42");
    expect(fmtDay(SKI)).toBe("Sa 5. Dez");
    expect(fmtDate(new Date(2026, 6, 18))).toBe("18. Juli");
    expect(fmtWhen(SKI)).toBe("Sa 5. Dez · 06:42");
    expect(fmtStamp(SKI)).toBe("Sa 06:42");
  });
  it("rechnet in ganzen Kalendertagen, auch über Mitternacht und den Monat hinaus", () => {
    expect(dayDiff(new Date(2026, 11, 4, 0, 5), new Date(2026, 11, 3, 23, 55))).toBe(1);
    expect(fmtDay(addDays(new Date(2026, 11, 30), 3))).toBe("Sa 2. Jan");
    expect(fmtTime(atTime(NOW, 18, 30))).toBe("18:30");
  });
  it("sagt den Abstand zu heute in Worten", () => {
    expect(fmtRelDay(atTime(NOW, 23), NOW)).toBe("heute");
    expect(fmtRelDay(addDays(NOW, 1), NOW)).toBe("morgen");
    expect(fmtRelDay(SKI, NOW)).toBe("übermorgen");
    expect(fmtRelDay(addDays(NOW, 5), NOW)).toBe("in 5 Tagen");
    expect(fmtRelDay(addDays(NOW, -1), NOW)).toBe("gestern");
    expect(fmtRelDay(addDays(NOW, -3), NOW)).toBe("vor 3 Tagen");
  });
});

describe("Dauer und Strecke", () => {
  it("nennt, wie alt ein Kommentar ist", () => {
    expect(fmtAgo(new Date(NOW.getTime() - 20_000), NOW)).toBe("jetzt");
    expect(fmtAgo(new Date(NOW.getTime() - 12 * 60_000), NOW)).toBe("12 Min");
    expect(fmtAgo(new Date(NOW.getTime() - 2 * 3_600_000), NOW)).toBe("2 Std");
    expect(fmtAgo(addDays(NOW, -3), NOW)).toBe("3 Tg");
    expect(fmtAgo(addDays(NOW, 1), NOW)).toBe("jetzt");
  });
  it("schreibt eine Dauer in Worten", () => {
    expect(fmtDuration(50)).toBe("50 Minuten");
    expect(fmtDuration(60)).toBe("1 Stunde");
    expect(fmtDuration(90)).toBe("90 Minuten");
    expect(fmtDuration(240)).toBe("4 Stunden");
  });
  it("schreibt die drei Zahlen der Strecke", () => {
    expect(fmtTrackTime(250)).toBe("4 h 10");
    expect(fmtKm(11.42)).toBe("11,4 km");
    expect(fmtClock(4.9)).toBe("0:04");
    expect(fmtClock(75)).toBe("1:15");
  });
});
