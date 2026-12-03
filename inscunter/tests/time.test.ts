import { describe, expect, it } from "vitest";
import { countdown, dayDiff, fmtCountdown, fmtDay, fmtMinutes, nextWeekday, weekdayIndex, weekendDays } from "../src/domain/time";

const wed = new Date(2026, 11, 2, 17, 0); // Mittwoch

describe("Zeit", () => {
  it("zählt die Woche ab Montag", () => {
    expect(weekdayIndex(wed)).toBe(2);
    expect(weekdayIndex(new Date(2026, 11, 6))).toBe(6);
  });

  it("findet den nächsten Wochentag", () => {
    expect(nextWeekday(wed, 5, 6, 42)).toEqual(new Date(2026, 11, 5, 6, 42));
    // Heute, aber die Uhrzeit ist vorbei: nächste Woche
    expect(nextWeekday(wed, 2, 9, 0)).toEqual(new Date(2026, 11, 9, 9, 0));
    // Heute, Uhrzeit kommt noch
    expect(nextWeekday(wed, 2, 19, 0)).toEqual(new Date(2026, 11, 2, 19, 0));
  });

  it("nennt das kommende Wochenende, ab Freitag das laufende", () => {
    expect(weekendDays(wed).map((d) => d.getDate())).toEqual([4, 5, 6]);
    expect(weekendDays(new Date(2026, 11, 6, 20, 0)).map((d) => d.getDate())).toEqual([4, 5, 6]);
    expect(weekendDays(new Date(2026, 11, 7, 8, 0)).map((d) => d.getDate())).toEqual([11, 12, 13]);
  });

  it("zählt herunter", () => {
    const c = countdown(new Date(2026, 11, 5, 6, 42), wed);
    expect(c).toMatchObject({ days: 2, hours: 13, minutes: 42, past: false });
    expect(fmtCountdown(c)).toBe("2 Tage 13 Std.");
    expect(fmtCountdown(countdown(new Date(2026, 11, 2, 17, 25), wed))).toBe("25 Min.");
    expect(countdown(new Date(2026, 11, 2, 16, 0), wed).past).toBe(true);
  });

  it("benennt Tage", () => {
    expect(fmtDay(wed, wed)).toBe("Heute");
    expect(fmtDay(new Date(2026, 11, 3, 1, 0), wed)).toBe("Morgen");
    expect(fmtDay(new Date(2026, 11, 5, 6, 42), wed)).toBe("Sa 5.12.");
    expect(dayDiff(new Date(2026, 11, 1, 23, 59), wed)).toBe(-1);
  });

  it("schreibt Bildschirmzeit aus", () => {
    expect(fmtMinutes(40)).toBe("unter 1 Min.");
    expect(fmtMinutes(6 * 60 + 10)).toBe("6 Min.");
    expect(fmtMinutes(75 * 60)).toBe("1 Std. 15 Min.");
  });
});
