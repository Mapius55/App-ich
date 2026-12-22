// Linie: a race result. A run time is typed as seconds or as minutes:seconds, with a comma or a point
// (parseTime), is shown with two decimals (formatTime), and a race is summed up in one line: rank and
// the best run with its penalties (resultLine).
// The two helpers live in component files (sheets/RaceSheet.tsx, screens/Year.tsx). Importing those
// here works: nothing in them, nor in the store they import, touches the DOM or the storage when the
// module is loaded.
import { describe, expect, it } from "vitest";
import { formatTime, parseTime } from "../src/sport/sheets/RaceSheet";
import { resultLine } from "../src/sport/screens/Year";
import type { Race } from "../src/sport/lib/types";

const race = (result?: Race["result"], over: Partial<Race> = {}): Race => ({ id: "r1", updatedAt: 1000, title: "Frühlingslauf", day: "2027-03-20", priority: "B", result, ...over });

// ---------- parseTime ----------

describe("parseTime", () => {
  it("reads seconds, with a point or a comma", () => {
    expect(parseTime("92.41")).toBe(92.41);
    expect(parseTime("92,41")).toBe(92.41);
    expect(parseTime("92")).toBe(92);
    expect(parseTime("92.4")).toBe(92.4);
    expect(parseTime("105.07")).toBe(105.07);
    expect(parseTime("9.5")).toBe(9.5);
    expect(parseTime("0.5")).toBe(0.5);
    expect(parseTime("999.99")).toBe(999.99);
  });

  it("reads minutes:seconds", () => {
    expect(parseTime("1:32.41")).toBe(92.41);
    expect(parseTime("1:32,41")).toBe(92.41);
    expect(parseTime("1:32")).toBe(92);
    expect(parseTime("1:05")).toBe(65);
    expect(parseTime("1:5")).toBe(65);
    expect(parseTime("0:59.5")).toBe(59.5);
    expect(parseTime("2:00")).toBe(120);
    expect(parseTime("18:30")).toBe(1110);
    expect(parseTime("59:59.99")).toBe(3599.99);
  });

  it("ignores blanks around the time", () => {
    expect(parseTime("  92.41 ")).toBe(92.41);
    expect(parseTime("\t1:32,41\n")).toBe(92.41);
  });

  it("gives whole hundredths, without the dust of binary fractions", () => {
    expect(parseTime("1:00.07")).toBe(60.07);
    expect(parseTime("2:13.3")).toBe(133.3);
    for (let c = 1; c < 100; c++) {
      const typed = `1:07.${String(c).padStart(2, "0")}`;
      expect(parseTime(typed), typed).toBe(Number((67 + c / 100).toFixed(2)));
    }
  });

  it("is nothing for an empty field", () => {
    expect(parseTime("")).toBeUndefined();
    expect(parseTime("   ")).toBeUndefined();
  });

  it("is nothing for what is no time", () => {
    for (const junk of ["abc", "92s", "92,4s", "1.32.41", "1:32:41", "1:", ":32", "-92", "+92", "1e2", "92.", ".5", "92.413", "1:32.413", "1 32", "1;32", "0x10", "NaN", "Infinity", "92..4", "9 2"]) {
      expect(parseTime(junk), junk).toBeUndefined();
    }
  });

  it("is nothing for zero and for an hour or more", () => {
    expect(parseTime("0")).toBeUndefined();
    expect(parseTime("0.00")).toBeUndefined();
    expect(parseTime("0:00")).toBeUndefined();
    expect(parseTime("60:00")).toBeUndefined();
    expect(parseTime("61:00")).toBeUndefined();
    expect(parseTime("99:59")).toBeUndefined();
    expect(parseTime("100:00")).toBeUndefined();
    expect(parseTime("1000")).toBeUndefined();
  });
});

// ---------- formatTime ----------

describe("formatTime", () => {
  it("writes seconds with two decimals", () => {
    expect(formatTime(92.41)).toBe("92.41");
    expect(formatTime(92.4)).toBe("92.40");
    expect(formatTime(92)).toBe("92.00");
    expect(formatTime(9.5)).toBe("9.50");
    expect(formatTime(133.3)).toBe("133.30");
  });

  it("writes a time the field reads back as the same time (up to 999.99 s)", () => {
    for (const s of [0.01, 0.5, 9.99, 59.5, 60, 60.07, 92.41, 99.99, 100, 133.3, 599.99, 600, 999.99]) {
      expect(parseTime(formatTime(s)), String(s)).toBe(s);
    }
    for (let c = 6000; c < 13000; c += 7) expect(parseTime(formatTime(c / 100)), String(c)).toBe(c / 100);
  });

  // A time of 1000 s or more (16:40, usual for a downriver race) is typed as "18:30". The field must
  // show it again in a form it reads, or saving the race once more would drop the run.
  it("writes a time of more than 16:40 so that the field reads it back", () => {
    expect(formatTime(1110)).toBe("18:30.00");
    expect(formatTime(1000)).toBe("16:40.00");
    expect(formatTime(999.99)).toBe("999.99");
    expect(formatTime(3599.99)).toBe("59:59.99");
    for (let c = 99000; c < 360000; c += 37) expect(parseTime(formatTime(c / 100)), String(c)).toBe(c / 100);
  });
});

// ---------- resultLine ----------

describe("resultLine", () => {
  it("is nothing without a result", () => {
    expect(resultLine(race())).toBeNull();
    expect(resultLine(race({}))).toBeNull();
    expect(resultLine(race({ runs: [] }))).toBeNull();
    expect(resultLine(race({ note: "nur eine Notiz" }))).toBeNull();
    expect(resultLine(race({ runs: [{}] }))).toBeNull();
  });

  it("names the rank", () => {
    expect(resultLine(race({ rank: 4 }))).toBe("Rang 4");
    expect(resultLine(race({ rank: 1, runs: [] }))).toBe("Rang 1");
    expect(resultLine(race({ rank: 128 }))).toBe("Rang 128");
  });

  it("names the best run, penalties included", () => {
    expect(resultLine(race({ runs: [{ time: 92.41 }] }))).toBe("92.41 s");
    expect(resultLine(race({ runs: [{ time: 92.41, penalties: 2 }] }))).toBe("94.41 s");
    expect(resultLine(race({ runs: [{ time: 95.1 }, { time: 90.03 }] }))).toBe("90.03 s");
    // the faster run with touches loses against the slower clean one
    expect(resultLine(race({ runs: [{ time: 90.03, penalties: 4 }, { time: 92.41 }] }))).toBe("92.41 s");
    expect(resultLine(race({ runs: [{ time: 88, penalties: 50 }, { time: 97.5, penalties: 2 }] }))).toBe("99.50 s");
    expect(resultLine(race({ runs: [{ time: 100 }] }))).toBe("100.00 s");
  });

  it("puts rank and best run side by side", () => {
    expect(resultLine(race({ rank: 4, runs: [{ time: 92.41, penalties: 2 }, { time: 90.03 }], note: "zweiter Lauf sauber" }))).toBe("Rang 4 · 90.03 s");
    expect(resultLine(race({ rank: 12, runs: [{ time: 101.2, penalties: 2 }] }))).toBe("Rang 12 · 103.20 s");
  });

  it("skips a run without time and penalties when another one has a time", () => {
    expect(resultLine(race({ runs: [{}, { time: 93.3 }] }))).toBe("93.30 s");
    expect(resultLine(race({ rank: 7, runs: [{ time: 93.3 }, {}] }))).toBe("Rang 7 · 93.30 s");
  });

  it("shows the sum to the hundredth, without the dust of binary fractions", () => {
    expect(resultLine(race({ runs: [{ time: 0.1, penalties: 0.2 }] }))).toBe("0.30 s");
    expect(resultLine(race({ runs: [{ time: 89.99, penalties: 6 }] }))).toBe("95.99 s");
  });

  it("does not change the race", () => {
    const r = race({ rank: 4, runs: [{ time: 95.1 }, { time: 90.03, penalties: 2 }] });
    const before = JSON.stringify(r);
    resultLine(r);
    expect(JSON.stringify(r)).toBe(before);
  });

  // The race sheet never stores a run without a time, but a loaded file or a document from the account
  // may hold one: its penalty seconds must not stand there as the best run.
  it("does not take the penalties of a run without a time for a time", () => {
    expect(resultLine(race({ rank: 9, runs: [{ penalties: 50 }, { time: 93.3 }] }))).toBe("Rang 9 · 93.30 s");
    expect(resultLine(race({ runs: [{ penalties: 50 }] }))).toBeNull();
  });

  it("writes a long time in minutes", () => {
    expect(resultLine(race({ rank: 2, runs: [{ time: 1110, penalties: 5 }] }))).toBe("Rang 2 · 18:35.00");
  });
});
