// Linie: calendar days. A day is a local "YYYY-MM-DD"; adding days, counting days, weeks (Monday first,
// ISO numbers) and the German labels must hold on every day of the year, also where the clock changes.
// Run it in more than one zone: TZ=Europe/Zurich, TZ=America/Los_Angeles, TZ=Pacific/Auckland.
import { describe, expect, it } from "vitest";
import {
  addDays,
  dayInZone,
  dayLong,
  dayMonth,
  dayMonthLong,
  dayRange,
  daysBetween,
  duration,
  fromDate,
  hm,
  hours1,
  isDay,
  isoWeek,
  relativeDay,
  timeInZone,
  toDate,
  today,
  weekDays,
  weekStart,
  weekdayIndex,
  weekdayLong,
  weekdayShort,
} from "../src/sport/lib/dates";

/** the same calendar, counted in UTC where no clock ever changes */
const utc = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
const utcDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const utcAdd = (day: string, n: number) => utcDay(utc(day) + n * 86_400_000);
/** ISO week by the book: the week belongs to the year of its Thursday */
function isoByTheBook(day: string): { week: number; year: number } {
  const d = new Date(utc(day));
  const weekday = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - weekday + 3);
  const year = d.getUTCFullYear();
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const firstThursday = jan4.getTime() + (3 - ((jan4.getUTCDay() + 6) % 7)) * 86_400_000;
  return { week: 1 + Math.round((d.getTime() - firstThursday) / (7 * 86_400_000)), year };
}

// the days around every clock change of the three zones in 2026 and 2027
const CLOCK_CHANGES = [
  "2026-03-08", // Los Angeles forward
  "2026-03-29", // Zurich forward
  "2026-04-05", // Auckland back
  "2026-09-27", // Auckland forward
  "2026-10-25", // Zurich back
  "2026-11-01", // Los Angeles back
  "2027-03-14",
  "2027-03-28",
  "2027-04-04",
  "2027-09-26",
  "2027-10-31",
  "2027-11-07",
];

// ---------- days ----------

describe("toDate, fromDate, isDay", () => {
  it("reads a day as local noon and writes it back unchanged", () => {
    for (const day of ["2026-01-01", "2026-12-31", "2028-02-29", ...CLOCK_CHANGES]) {
      const d = toDate(day);
      expect(d.getHours(), day).toBe(12);
      expect(fromDate(d), day).toBe(day);
    }
  });

  it("pads month and day", () => {
    expect(fromDate(new Date(2027, 0, 5, 9))).toBe("2027-01-05");
    expect(fromDate(new Date(2027, 8, 30, 23, 59))).toBe("2027-09-30");
  });

  it("today is a valid day", () => {
    expect(isDay(today())).toBe(true);
  });

  it("accepts real days only", () => {
    for (const ok of ["2026-12-22", "2028-02-29", "2027-01-01", "1999-12-31"]) expect(isDay(ok), ok).toBe(true);
    for (const bad of ["2027-02-29", "2026-02-30", "2026-13-01", "2026-00-10", "2026-04-31", "2026-12-32", "26-12-22", "2026-1-5", "2026-12-22T10:00", " 2026-12-22", "", "heute", 20261222, null, undefined, {}, []]) {
      expect(isDay(bad), String(bad)).toBe(false);
    }
  });
});

describe("addDays and daysBetween", () => {
  it("steps over month ends, year ends and leap days", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
    expect(addDays("2027-02-28", 1)).toBe("2027-03-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2028-02-29", 1)).toBe("2028-03-01");
    expect(addDays("2026-12-22", 0)).toBe("2026-12-22");
    expect(addDays("2026-12-22", 28)).toBe("2027-01-19");
    expect(addDays("2026-12-22", 365)).toBe("2027-12-22");
    expect(addDays("2026-12-22", -420)).toBe(utcAdd("2026-12-22", -420));
  });

  it("neither skips nor repeats a day where the clock changes", () => {
    for (const change of CLOCK_CHANGES) {
      for (let n = -3; n <= 3; n++) {
        const day = utcAdd(change, n);
        expect(addDays(day, 1), day).toBe(utcAdd(day, 1));
        expect(addDays(day, -1), day).toBe(utcAdd(day, -1));
        expect(daysBetween(day, addDays(day, 1)), day).toBe(1);
        expect(daysBetween(addDays(day, 1), day), day).toBe(-1);
        expect(daysBetween(day, utcAdd(day, 7)), day).toBe(7);
      }
    }
  });

  it("walks three years one day at a time and counts every day once", () => {
    const start = "2025-12-01";
    let day = start;
    for (let i = 0; i < 1100; i++) {
      expect(day, `step ${i}`).toBe(utcAdd(start, i));
      expect(daysBetween(start, day)).toBe(i);
      expect(addDays(start, i)).toBe(day);
      const next = addDays(day, 1);
      expect(next > day).toBe(true);
      day = next;
    }
  });

  it("adding and taking away the same number of days comes back", () => {
    for (const day of ["2026-03-28", "2026-10-24", "2026-12-31", "2028-02-29"]) {
      for (const n of [1, 7, 30, 84, 182, 364, 420, 1000]) {
        expect(addDays(addDays(day, n), -n), `${day} ± ${n}`).toBe(day);
        expect(daysBetween(day, addDays(day, n))).toBe(n);
        expect(daysBetween(addDays(day, n), day)).toBe(-n);
      }
    }
  });

  it("counts zero for the same day", () => {
    expect(daysBetween("2026-12-22", "2026-12-22")).toBe(0);
  });
});

// ---------- weeks ----------

describe("weekdayIndex, weekStart, weekDays", () => {
  it("counts Monday as 0 and Sunday as 6", () => {
    expect(weekdayIndex("2026-12-21")).toBe(0);
    expect(weekdayIndex("2026-12-22")).toBe(1);
    expect(weekdayIndex("2026-12-27")).toBe(6);
    expect(weekdayIndex("2027-01-01")).toBe(4);
    expect(weekdayShort("2026-12-22")).toBe("Di");
    expect(weekdayLong("2026-12-27")).toBe("Sonntag");
  });

  it("finds the Monday of a week, also across a year end", () => {
    expect(weekStart("2026-12-21")).toBe("2026-12-21");
    expect(weekStart("2026-12-22")).toBe("2026-12-21");
    expect(weekStart("2026-12-27")).toBe("2026-12-21");
    expect(weekStart("2026-12-28")).toBe("2026-12-28");
    expect(weekStart("2027-01-01")).toBe("2026-12-28");
    expect(weekStart("2027-01-03")).toBe("2026-12-28");
    expect(weekStart("2027-01-04")).toBe("2027-01-04");
    expect(weekStart("2026-01-01")).toBe("2025-12-29");
    expect(weekStart("2028-03-01")).toBe("2028-02-28");
  });

  it("every day of three years: the week starts on a Monday at most six days back", () => {
    for (let i = 0; i < 1100; i++) {
      const day = utcAdd("2025-12-01", i);
      const monday = weekStart(day);
      expect(new Date(utc(monday)).getUTCDay(), day).toBe(1);
      const back = daysBetween(monday, day);
      expect(back >= 0 && back <= 6, day).toBe(true);
      expect(back).toBe(weekdayIndex(day));
      expect(weekStart(monday)).toBe(monday);
    }
  });

  it("lists the seven days of a week in order, also in a week with a clock change and at the year end", () => {
    expect(weekDays("2026-12-28")).toEqual(["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"]);
    for (const change of CLOCK_CHANGES) {
      const monday = weekStart(change);
      const days = weekDays(monday);
      expect(days).toHaveLength(7);
      expect(days).toEqual(Array.from({ length: 7 }, (_, i) => utcAdd(monday, i)));
      expect(new Set(days).size).toBe(7);
    }
  });
});

describe("isoWeek", () => {
  it("knows the weeks around a year end", () => {
    expect(isoWeek("2026-12-22")).toEqual({ week: 52, year: 2026 });
    // 2026 has 53 weeks: its last week runs into January
    expect(isoWeek("2026-12-28")).toEqual({ week: 53, year: 2026 });
    expect(isoWeek("2026-12-31")).toEqual({ week: 53, year: 2026 });
    expect(isoWeek("2027-01-01")).toEqual({ week: 53, year: 2026 });
    expect(isoWeek("2027-01-03")).toEqual({ week: 53, year: 2026 });
    expect(isoWeek("2027-01-04")).toEqual({ week: 1, year: 2027 });
    // a year whose first week starts in December
    expect(isoWeek("2025-12-28")).toEqual({ week: 52, year: 2025 });
    expect(isoWeek("2025-12-29")).toEqual({ week: 1, year: 2026 });
    expect(isoWeek("2026-01-01")).toEqual({ week: 1, year: 2026 });
    expect(isoWeek("2024-12-30")).toEqual({ week: 1, year: 2025 });
    // a year that ends in week 52 on a Sunday
    expect(isoWeek("2023-01-01")).toEqual({ week: 52, year: 2022 });
    expect(isoWeek("2021-01-03")).toEqual({ week: 53, year: 2020 });
    expect(isoWeek("2027-12-31")).toEqual({ week: 52, year: 2027 });
    expect(isoWeek("2028-01-02")).toEqual({ week: 52, year: 2027 });
    expect(isoWeek("2028-01-03")).toEqual({ week: 1, year: 2028 });
  });

  it("agrees with the rule on every day from 2019 to 2032", () => {
    for (let day = "2019-01-01"; day <= "2032-12-31"; day = utcAdd(day, 1)) {
      expect(isoWeek(day), day).toEqual(isoByTheBook(day));
    }
  });

  it("gives all seven days of a week the same number, and the next week the next one", () => {
    for (const monday of ["2026-03-23", "2026-10-19", "2026-12-21", "2026-12-28", "2027-01-04"]) {
      const first = isoWeek(monday);
      for (const day of weekDays(monday)) expect(isoWeek(day), day).toEqual(first);
      const next = isoWeek(addDays(monday, 7));
      expect(next.year === first.year ? next.week === first.week + 1 : next.week === 1, monday).toBe(true);
    }
  });
});

// ---------- instants in a zone ----------

describe("dayInZone and timeInZone", () => {
  it("places an instant on the local day of a named zone", () => {
    const lateEvening = "2026-12-22T23:30:00Z";
    expect(dayInZone(lateEvening, "Europe/Zurich")).toBe("2026-12-23");
    expect(dayInZone(lateEvening, "America/Los_Angeles")).toBe("2026-12-22");
    expect(dayInZone(lateEvening, "Pacific/Auckland")).toBe("2026-12-23");
    expect(dayInZone(lateEvening, "UTC")).toBe("2026-12-22");
    expect(dayInZone("2027-01-01T00:30:00+01:00", "UTC")).toBe("2026-12-31");
  });

  it("reads the time in 24 hours, midnight as 00", () => {
    expect(timeInZone("2026-12-22T23:30:00Z", "Europe/Zurich")).toBe("00:30");
    expect(timeInZone("2026-12-22T23:30:00Z", "America/Los_Angeles")).toBe("15:30");
    expect(timeInZone("2026-12-22T23:30:00Z", "Pacific/Auckland")).toBe("12:30");
    expect(timeInZone("2026-06-30T22:05:00Z", "Europe/Zurich")).toBe("00:05");
    expect(timeInZone("2026-06-30T05:07:00Z", "UTC")).toBe("05:07");
  });

  it("without a zone uses the device's, like the rest of the calendar", () => {
    const noon = toDate("2026-10-25");
    expect(dayInZone(noon.toISOString())).toBe("2026-10-25");
    expect(timeInZone(noon.toISOString())).toBe("12:00");
  });
});

// ---------- labels ----------

describe("labels", () => {
  it("writes a day with its month", () => {
    expect(dayMonth("2026-12-22")).toBe("22. Dez");
    expect(dayMonth("2027-03-01")).toBe("1. März");
    expect(dayMonth("2027-06-09")).toBe("9. Juni");
    expect(dayMonth("2027-09-30")).toBe("30. Sept");
    expect(dayMonthLong("2026-12-22")).toBe("22. Dezember");
    expect(dayMonthLong("2026-12-22", true)).toBe("22. Dezember 2026");
    expect(dayMonthLong("2027-01-01", true)).toBe("1. Januar 2027");
    expect(dayLong("2026-12-22")).toBe("Dienstag, 22. Dezember");
    expect(dayLong("2027-01-01")).toBe("Freitag, 1. Januar");
  });

  it("writes a span of days", () => {
    expect(dayRange("2026-12-22")).toBe("22. Dez");
    expect(dayRange("2026-12-22", null)).toBe("22. Dez");
    expect(dayRange("2026-12-22", "2026-12-22")).toBe("22. Dez");
    expect(dayRange("2026-12-22", "2026-12-24")).toBe("22.–24. Dez");
    expect(dayRange("2026-12-30", "2027-01-02")).toBe("30. Dez – 2. Jan");
    expect(dayRange("2027-01-30", "2027-02-01")).toBe("30. Jan – 1. Feb");
    expect(dayRange("2027-03-01", "2027-03-31")).toBe("1.–31. März");
  });

  it("says how far away a day is", () => {
    expect(relativeDay("2026-12-22", "2026-12-22")).toBe("heute");
    expect(relativeDay("2026-12-23", "2026-12-22")).toBe("morgen");
    expect(relativeDay("2026-12-21", "2026-12-22")).toBe("gestern");
    expect(relativeDay("2026-12-24", "2026-12-22")).toBe("in 2 Tagen");
    expect(relativeDay("2026-12-19", "2026-12-22")).toBe("vor 3 Tagen");
    expect(relativeDay("2027-01-03", "2026-12-22")).toBe("in 12 Tagen");
    // across a clock change the count stays whole
    expect(relativeDay("2026-03-30", "2026-03-28")).toBe("in 2 Tagen");
    expect(relativeDay("2026-10-24", "2026-10-26")).toBe("vor 2 Tagen");
    expect(relativeDay(today())).toBe("heute");
  });

  it("writes minutes as hours:minutes", () => {
    expect(hm(95)).toBe("1:35");
    expect(hm(45)).toBe("0:45");
    expect(hm(0)).toBe("0:00");
    expect(hm(60)).toBe("1:00");
    expect(hm(605)).toBe("10:05");
    expect(hm(59.6)).toBe("1:00");
    expect(hm(-20)).toBe("0:00");
  });

  it("writes a duration in words", () => {
    expect(duration(95)).toBe("1 h 35");
    expect(duration(45)).toBe("45 min");
    expect(duration(120)).toBe("2 h");
    expect(duration(65)).toBe("1 h 05");
    expect(duration(60)).toBe("1 h");
    expect(duration(59)).toBe("59 min");
    expect(duration(0)).toBe("0 min");
    expect(duration(-5)).toBe("0 min");
    expect(duration(89.6)).toBe("1 h 30");
  });

  it("writes hours with at most one decimal", () => {
    expect(hours1(750)).toBe("12.5");
    expect(hours1(720)).toBe("12");
    expect(hours1(0)).toBe("0");
    expect(hours1(45)).toBe("0.8");
    expect(hours1(90)).toBe("1.5");
    expect(hours1(57)).toBe("1");
    expect(hours1(600)).toBe("10");
  });
});
