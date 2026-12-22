// Local calendar days as "YYYY-MM-DD" strings. Weeks start on Monday (ISO).
import type { Day } from "./types";

const pad = (n: number) => String(n).padStart(2, "0");

/** A day as a Date at local noon (noon keeps it on the same day across DST changes). */
export function toDate(day: Day): Date {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
}

export function fromDate(d: Date): Day {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const today = (): Day => fromDate(new Date());

export const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
export const isDay = (v: unknown): v is Day => typeof v === "string" && DAY_RE.test(v) && fromDate(toDate(v)) === v;

export function addDays(day: Day, n: number): Day {
  const d = toDate(day);
  d.setDate(d.getDate() + n);
  return fromDate(d);
}

/** b − a in whole days */
export function daysBetween(a: Day, b: Day): number {
  return Math.round((toDate(b).getTime() - toDate(a).getTime()) / 86_400_000);
}

/** 0 = Monday … 6 = Sunday */
export const weekdayIndex = (day: Day): number => (toDate(day).getDay() + 6) % 7;

/** the Monday of the day's week */
export const weekStart = (day: Day): Day => addDays(day, -weekdayIndex(day));

export const weekDays = (monday: Day): Day[] => Array.from({ length: 7 }, (_, i) => addDays(monday, i));

/** ISO week number and its year */
export function isoWeek(day: Day): { week: number; year: number } {
  const thursday = toDate(addDays(weekStart(day), 3));
  const year = thursday.getFullYear();
  const firstThursday = toDate(addDays(weekStart(`${year}-01-04`), 3));
  return { week: 1 + Math.round((thursday.getTime() - firstThursday.getTime()) / (7 * 86_400_000)), year };
}

/** The local day of an instant in a time zone (default: the device's). */
export function dayInZone(iso: string, timeZone?: string): Day {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date(iso));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** "HH:MM" of an instant in a time zone (default: the device's). */
export function timeInZone(iso: string, timeZone?: string): string {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(iso));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return `${get("hour")}:${get("minute")}`;
}

// ---------- labels (de-CH) ----------

export const WEEKDAYS_SHORT = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
export const WEEKDAYS_LONG = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];
export const MONTHS_SHORT = ["Jan", "Feb", "März", "Apr", "Mai", "Juni", "Juli", "Aug", "Sept", "Okt", "Nov", "Dez"];
export const MONTHS_LONG = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];

export const weekdayShort = (day: Day) => WEEKDAYS_SHORT[weekdayIndex(day)];
export const weekdayLong = (day: Day) => WEEKDAYS_LONG[weekdayIndex(day)];

/** "22. Dez" */
export function dayMonth(day: Day): string {
  const d = toDate(day);
  return `${d.getDate()}. ${MONTHS_SHORT[d.getMonth()]}`;
}

/** "22. Dezember" or, with year, "22. Dezember 2026" */
export function dayMonthLong(day: Day, withYear = false): string {
  const d = toDate(day);
  return `${d.getDate()}. ${MONTHS_LONG[d.getMonth()]}${withYear ? ` ${d.getFullYear()}` : ""}`;
}

/** "Dienstag, 22. Dezember" */
export const dayLong = (day: Day) => `${weekdayLong(day)}, ${dayMonthLong(day)}`;

/** "22.–24. Dez", "30. Dez – 2. Jan", "22. Dez" */
export function dayRange(start: Day, end?: Day | null): string {
  if (!end || end === start) return dayMonth(start);
  const a = toDate(start);
  const b = toDate(end);
  if (a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear()) return `${a.getDate()}.–${b.getDate()}. ${MONTHS_SHORT[b.getMonth()]}`;
  return `${dayMonth(start)} – ${dayMonth(end)}`;
}

/** "heute", "morgen", "gestern", "in 12 Tagen", "vor 3 Tagen" */
export function relativeDay(day: Day, from: Day = today()): string {
  const n = daysBetween(from, day);
  if (n === 0) return "heute";
  if (n === 1) return "morgen";
  if (n === -1) return "gestern";
  return n > 0 ? `in ${n} Tagen` : `vor ${-n} Tagen`;
}

/** 95 → "1:35", 45 → "0:45" (hours:minutes) */
export function hm(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  return `${Math.floor(m / 60)}:${pad(m % 60)}`;
}

/** 95 → "1 h 35", 45 → "45 min", 120 → "2 h" */
export function duration(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  if (m < 60) return `${m} min`;
  return m % 60 ? `${Math.floor(m / 60)} h ${pad(m % 60)}` : `${m / 60} h`;
}

/** hours with one decimal and a Swiss decimal point: 12.5 → "12.5" */
export const hours1 = (minutes: number): string => (Math.round(minutes / 6) / 10).toFixed(1).replace(/\.0$/, "");
