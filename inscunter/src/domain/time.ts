// Zeit-Helfer. Alles rechnet in der Ortszeit des Geräts.

import { WEEKDAYS_SHORT } from "./interests";

export const MIN = 60_000;
export const HOUR = 60 * MIN;
export const DAY = 24 * HOUR;

/** 0 = Montag … 6 = Sonntag */
export function weekdayIndex(d: Date): number {
  return (d.getDay() + 6) % 7;
}

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

export function atTime(d: Date, hour: number, minute = 0): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), hour, minute);
}

/** Wie viele Kalendertage liegt `d` nach `now`? Heute = 0, morgen = 1. */
export function dayDiff(d: Date, now: Date): number {
  return Math.round((startOfDay(d).getTime() - startOfDay(now).getTime()) / DAY);
}

export function fmtTime(d: Date): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** «Heute», «Morgen», sonst «Sa 6.12.» */
export function fmtDay(d: Date, now: Date): string {
  const diff = dayDiff(d, now);
  if (diff === 0) return "Heute";
  if (diff === 1) return "Morgen";
  if (diff === -1) return "Gestern";
  return `${WEEKDAYS_SHORT[weekdayIndex(d)]} ${d.getDate()}.${d.getMonth() + 1}.`;
}

/** «Sa 6.12. · 06:42» bzw. «Heute · 18:30» */
export function fmtWhen(d: Date, now: Date): string {
  return `${fmtDay(d, now)} · ${fmtTime(d)}`;
}

/** Stempel auf einem Reel: «Sa 08:14» */
export function fmtStamp(d: Date): string {
  return `${WEEKDAYS_SHORT[weekdayIndex(d)]} ${fmtTime(d)}`;
}

export function fmtAgo(d: Date, now: Date): string {
  const ms = Math.max(0, now.getTime() - d.getTime());
  if (ms < MIN) return "gerade eben";
  if (ms < HOUR) return `vor ${Math.floor(ms / MIN)} Min.`;
  if (ms < DAY) return `vor ${Math.floor(ms / HOUR)} Std.`;
  const days = Math.floor(ms / DAY);
  return days === 1 ? "gestern" : `vor ${days} Tagen`;
}

export interface Countdown {
  days: number;
  hours: number;
  minutes: number;
  past: boolean;
}

export function countdown(target: Date, now: Date): Countdown {
  const ms = target.getTime() - now.getTime();
  const abs = Math.abs(ms);
  return {
    days: Math.floor(abs / DAY),
    hours: Math.floor((abs % DAY) / HOUR),
    minutes: Math.floor((abs % HOUR) / MIN),
    past: ms < 0,
  };
}

/** «1 Tag 14 Std.», «3 Std. 20 Min.», «12 Min.» */
export function fmtCountdown(c: Countdown): string {
  if (c.days > 0) return `${c.days} ${c.days === 1 ? "Tag" : "Tage"} ${c.hours} Std.`;
  if (c.hours > 0) return `${c.hours} Std. ${c.minutes} Min.`;
  return `${c.minutes} Min.`;
}

/**
 * Nächster Termin an einem Wochentag (0 = Montag). Liegt die Uhrzeit heute
 * schon zurück, kommt der Termin in der Folgewoche.
 */
export function nextWeekday(now: Date, weekday: number, hour: number, minute = 0): Date {
  const delta = (weekday - weekdayIndex(now) + 7) % 7;
  let d = atTime(addDays(now, delta), hour, minute);
  if (d.getTime() <= now.getTime()) d = addDays(d, 7);
  return d;
}

/**
 * Freitag, Samstag und Sonntag des laufenden oder kommenden Wochenendes.
 * Von Montag bis Donnerstag ist es das kommende, ab Freitag das laufende.
 */
export function weekendDays(now: Date): [Date, Date, Date] {
  const wd = weekdayIndex(now);
  const friday = startOfDay(addDays(now, wd <= 4 ? 4 - wd : -(wd - 4)));
  return [friday, addDays(friday, 1), addDays(friday, 2)];
}

export function fmtMinutes(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  if (m < 1) return "unter 1 Min.";
  if (m < 60) return `${m} Min.`;
  return `${Math.floor(m / 60)} Std. ${m % 60} Min.`;
}

export const MONTHS = [
  "Januar",
  "Februar",
  "März",
  "April",
  "Mai",
  "Juni",
  "Juli",
  "August",
  "September",
  "Oktober",
  "November",
  "Dezember",
];

/** «6. Dezember» */
export function fmtDate(d: Date): string {
  return `${d.getDate()}. ${MONTHS[d.getMonth()]}`;
}
