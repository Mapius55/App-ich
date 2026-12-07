import { describe, expect, it } from "vitest";
import { icsText, icsZeit, kalenderEintrag } from "../src/domain/kalender";

describe("Kalendereintrag", () => {
  const m = { id: "t-1", title: "Bouldern, dann Znacht; alle willkommen", start: "2026-12-08T17:30:00.000Z", durationMin: 120, place: "Kletterhalle, Chur", url: "https://example.ch/#treffen-t-1" };
  const ics = kalenderEintrag(m, new Date("2026-12-07T10:00:00.000Z"));

  it("hat Anfang, Ende und Erinnerung eine Stunde vorher", () => {
    expect(ics).toContain("DTSTART:20261208T173000Z");
    expect(ics).toContain("DTEND:20261208T193000Z");
    expect(ics).toContain("TRIGGER:-PT1H");
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });

  it("maskiert Komma und Strichpunkt", () => {
    expect(ics).toContain("SUMMARY:Bouldern\\, dann Znacht\; alle willkommen");
    expect(icsText("a\\b\nc")).toBe("a\\\\b\\nc");
  });

  it("faltet lange Zeilen nach 75 Bytes", () => {
    const lang = kalenderEintrag({ ...m, title: "Ä".repeat(80) });
    for (const zeile of lang.split("\r\n")) expect(new TextEncoder().encode(zeile).length).toBeLessThanOrEqual(75);
    expect(lang).toContain("\r\n Ä");
  });

  it("schreibt die Zeit in UTC ohne Millisekunden", () => {
    expect(icsZeit(new Date("2026-01-02T03:04:05.678Z"))).toBe("20260102T030405Z");
  });
});
