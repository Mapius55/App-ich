// Zeit-Helfer. Alles rechnet in der Ortszeit des Geräts.
// Die Schreibweisen sind die aus den gezeichneten Bildschirmen: «Sa 5. Dez · 06:42».

export const MIN = 60_000;
export const HOUR = 60 * MIN;
export const DAY = 24 * HOUR;

export const WEEKDAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
export const MONTHS_SHORT = ["Jan", "Feb", "März", "Apr", "Mai", "Juni", "Juli", "Aug", "Sep", "Okt", "Nov", "Dez"];
export const MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];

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

/** «06:42» */
export function fmtTime(d: Date): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** «Sa 5. Dez» */
export function fmtDay(d: Date): string {
  return `${WEEKDAYS[weekdayIndex(d)]} ${d.getDate()}. ${MONTHS_SHORT[d.getMonth()]}`;
}

/** «18. Juli» */
export function fmtDate(d: Date): string {
  return `${d.getDate()}. ${MONTHS_SHORT[d.getMonth()]}`;
}

/** «Sa 5. Dez · 06:42» */
export function fmtWhen(d: Date): string {
  return `${fmtDay(d)} · ${fmtTime(d)}`;
}

/** «Sa 06:42» */
export function fmtStamp(d: Date): string {
  return `${WEEKDAYS[weekdayIndex(d)]} ${fmtTime(d)}`;
}

/** «heute», «morgen», «übermorgen», «in 5 Tagen», «gestern», «vor 3 Tagen» */
export function fmtRelDay(d: Date, now: Date): string {
  const n = dayDiff(d, now);
  if (n === 0) return "heute";
  if (n === 1) return "morgen";
  if (n === 2) return "übermorgen";
  if (n === -1) return "gestern";
  return n > 0 ? `in ${n} Tagen` : `vor ${-n} Tagen`;
}

/** Zeit seit einem Kommentar: «12 Min», «2 Std», «3 Tg». Unter einer Minute: «jetzt». */
export function fmtAgo(d: Date, now: Date): string {
  const ms = Math.max(0, now.getTime() - d.getTime());
  if (ms < MIN) return "jetzt";
  if (ms < HOUR) return `${Math.floor(ms / MIN)} Min`;
  if (ms < DAY) return `${Math.floor(ms / HOUR)} Std`;
  return `${Math.floor(ms / DAY)} Tg`;
}

/** Dauer in Worten: «4 Stunden», «90 Minuten», «2 Stunden» */
export function fmtDuration(min: number): string {
  if (min < 120 && min % 60 !== 0) return `${min} Minuten`;
  const h = Math.round(min / 60);
  return h === 1 ? "1 Stunde" : `${h} Stunden`;
}

/** Zeit unterwegs: «4 h 10» */
export function fmtTrackTime(min: number): string {
  return `${Math.floor(min / 60)} h ${pad(min % 60)}`;
}

/** Stelle in einem Video: «0:04» */
export function fmtClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${pad(s % 60)}`;
}

/** Kilometer mit einem Komma: «11,4 km» */
export function fmtKm(km: number): string {
  return `${km.toFixed(1).replace(".", ",")} km`;
}
