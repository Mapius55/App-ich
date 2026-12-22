// What the screens compute from the document and the platform's data: one list of entries, weeks,
// the load curve. Pure functions, no storage.
import { addDays, daysBetween, weekDays, weekStart } from "./dates";
import { CATEGORIES, MOMENT_HOUR, sportByKey, sportFromName } from "./sports";
import type { Camp, Category, Day, Entry, ExtData, Mark, Phase, Race, SportDoc } from "./types";

const alive = <T extends { deleted?: boolean }>(list: T[]): T[] => list.filter((x) => !x.deleted);

export const races = (doc: SportDoc): Race[] => alive(doc.races).sort((a, b) => a.day.localeCompare(b.day));

/**
 * Competitions the training platform knows, from `from` on, that are not yet a race on the line: no own
 * race covers their day. One per day, in the order of the days.
 */
export function looseRaces(entries: Entry[], raceList: Race[], from: Day): Entry[] {
  const days = new Set<Day>();
  return entries
    .filter((e) => e.isRace && e.origin === "nolio" && e.day >= from && e.status !== "ausgefallen")
    .sort((a, b) => a.day.localeCompare(b.day))
    .filter((e) => {
      if (days.has(e.day) || raceList.some((r) => r.day <= e.day && e.day <= (r.endDay ?? r.day))) return false;
      days.add(e.day);
      return true;
    });
}
export const phases = (doc: SportDoc): Phase[] => alive(doc.phases).sort((a, b) => a.start.localeCompare(b.start));
export const camps = (doc: SportDoc): Camp[] => alive(doc.camps).sort((a, b) => a.start.localeCompare(b.start));

/** TSS-like load from duration and effort when the platform has none: minutes × (RPE + 1) / 6 */
export const estimateLoad = (minutes: number | null, rpe: number | null): number | null => (minutes === null || minutes <= 0 ? null : Math.round(((minutes * ((rpe ?? 5) + 1)) / 6) * 10) / 10);

/** Own sessions and the platform's planned and completed trainings as one list, oldest first. */
export function buildEntries(doc: SportDoc, ext: ExtData, now: Day): Entry[] {
  const out: Entry[] = [];
  const marks = new Map<string, Mark>(alive(doc.marks).map((m) => [m.id, m]));
  const doneByPlan = new Map<string, ExtData["done"][number]>();
  for (const d of ext.done) if (d.plannedId) doneByPlan.set(d.plannedId, d);
  const usedDone = new Set<string>();

  for (const p of ext.planned) {
    const d = doneByPlan.get(p.id) ?? null;
    if (d) usedDone.add(d.id);
    const mark = marks.get(p.id);
    const sport = sportFromName(p.title, d?.sportName);
    const status = d ? "erledigt" : (mark?.status ?? (p.day < now ? "offen" : "geplant"));
    const rpe = d?.rpe ?? mark?.rpe ?? null;
    const doneMin = d ? d.minutes : status === "erledigt" ? p.minutes : null;
    out.push({
      key: `p:${p.id}`,
      origin: "nolio",
      day: d?.day ?? p.day,
      moment: p.moment,
      time: p.time,
      sportKey: sport.key,
      sportLabel: sport.label,
      category: sport.category,
      title: sport.key === "anderes" ? p.title : sport.label,
      plannedMin: p.minutes,
      doneMin,
      status,
      // estimated with the effort the entry shows: the recording's, else the one marked by hand
      load: d ? (d.load ?? estimateLoad(d.minutes, rpe)) : status === "erledigt" ? estimateLoad(doneMin, rpe) : null,
      rpe,
      feeling: d?.feeling ?? mark?.feeling ?? null,
      distanceKm: d?.distanceKm ?? p.distanceKm,
      description: p.description,
      notes: mark?.note ?? null,
      isRace: p.kind === "competition",
      restricted: d?.restricted ?? false,
      source: d?.source ?? null,
      device: d?.device ?? null,
      plannedId: p.id,
      doneId: d?.id,
    });
  }

  for (const d of ext.done) {
    if (usedDone.has(d.id)) continue;
    const mark = marks.get(d.id);
    const sport = sportFromName(d.sportName, d.title);
    out.push({
      key: `d:${d.id}`,
      origin: "nolio",
      day: d.day,
      moment: null,
      time: null,
      sportKey: sport.key,
      sportLabel: sport.label,
      category: sport.category,
      title: sport.key === "anderes" && d.title ? d.title : sport.label,
      plannedMin: null,
      doneMin: d.minutes,
      status: "erledigt",
      load: d.load ?? estimateLoad(d.minutes, d.rpe ?? mark?.rpe ?? null),
      rpe: d.rpe ?? mark?.rpe ?? null,
      feeling: d.feeling ?? mark?.feeling ?? null,
      distanceKm: d.distanceKm,
      description: null,
      notes: mark?.note ?? null,
      isRace: d.kind === "competition",
      restricted: d.restricted,
      source: d.source,
      device: d.device,
      doneId: d.id,
    });
  }

  for (const s of alive(doc.sessions)) {
    const sport = sportByKey(s.sport);
    const status = s.status === "geplant" && s.day < now ? "offen" : s.status;
    const doneMin = s.status === "erledigt" ? (s.doneMin ?? s.plannedMin ?? null) : null;
    out.push({
      key: `s:${s.id}`,
      origin: "eigen",
      day: s.day,
      moment: s.moment ?? null,
      time: s.time ?? null,
      sportKey: sport.key,
      sportLabel: sport.label,
      category: sport.category,
      title: s.title?.trim() || sport.label,
      plannedMin: s.plannedMin ?? null,
      doneMin,
      status,
      load: s.status === "erledigt" ? estimateLoad(doneMin, s.rpe ?? null) : null,
      rpe: s.rpe ?? null,
      feeling: s.feeling ?? null,
      distanceKm: s.distanceKm ?? null,
      description: null,
      notes: s.notes ?? null,
      isRace: false,
      restricted: false,
      source: null,
      device: null,
      sessionId: s.id,
    });
  }

  return out.sort((a, b) => a.day.localeCompare(b.day) || entryHour(a) - entryHour(b) || a.key.localeCompare(b.key));
}

/** where in the day an entry belongs, as a decimal hour */
export function entryHour(e: Pick<Entry, "time" | "moment">): number {
  if (e.time) {
    const [h, m] = e.time.split(":").map(Number);
    return h + m / 60;
  }
  return e.moment ? MOMENT_HOUR[e.moment] : 13;
}

export function byDay(entries: Entry[]): Map<Day, Entry[]> {
  const map = new Map<Day, Entry[]>();
  for (const e of entries) {
    const list = map.get(e.day);
    if (list) list.push(e);
    else map.set(e.day, [e]);
  }
  return map;
}

export type ByCategory = Record<Category, number>;
const zero = (): ByCategory => ({ wasser: 0, kraft: 0, ausdauer: 0, anderes: 0 });

export interface WeekSum {
  monday: Day;
  /** minutes done, by category */
  done: ByCategory;
  doneMin: number;
  /** minutes still planned (not done, not crossed out, today or later) */
  openMin: number;
  /** minutes planned in total (done entries count with their plan) */
  plannedMin: number;
  sessions: number;
  load: number;
}

export function sumWeek(monday: Day, map: Map<Day, Entry[]>, now: Day): WeekSum {
  const sum: WeekSum = { monday, done: zero(), doneMin: 0, openMin: 0, plannedMin: 0, sessions: 0, load: 0 };
  for (const day of weekDays(monday)) {
    for (const e of map.get(day) ?? []) {
      if (e.status === "erledigt") {
        const m = e.doneMin ?? 0;
        sum.done[e.category] += m;
        sum.doneMin += m;
        sum.sessions += 1;
        sum.load += e.load ?? 0;
      } else if (e.status === "geplant" && e.day >= now) {
        sum.openMin += e.plannedMin ?? 0;
      }
      if (e.status !== "ausgefallen") sum.plannedMin += e.plannedMin ?? (e.status === "erledigt" ? (e.doneMin ?? 0) : 0);
    }
  }
  return sum;
}

/** the phase a day falls into */
/** the phase a day falls into; where phases overlap, the one that started last (a short block inside a long one decides its days) */
export function phaseAt(list: Phase[], day: Day): Phase | null {
  let found: Phase | null = null;
  for (const p of list) if (p.start <= day && day <= p.end && (!found || p.start > found.start || (p.start === found.start && p.end < found.end))) found = p;
  return found;
}

/** target minutes for a week: its phase (by Thursday), else the usual week from the profile */
export function weekTarget(doc: SportDoc, monday: Day, list = phases(doc)): number | null {
  const hours = phaseAt(list, addDays(monday, 3))?.weeklyHours ?? doc.profile.weeklyHours ?? null;
  return hours === null || hours === undefined ? null : Math.round(hours * 60);
}

export interface LoadPoint {
  day: Day;
  load: number;
  /** Fitness: 42-day average of the daily load */
  fitness: number;
  /** Ermüdung: 7-day average */
  fatigue: number;
  /** Form: yesterday's fitness minus yesterday's fatigue */
  form: number;
}

/**
 * The load curve from `from` to `to` (inclusive). The averages start at the first training there is,
 * so the first shown day carries all that came before it and a day reads the same whatever range is
 * shown. With `warmup` they start that many days before `from` instead.
 */
export function loadCurve(entries: Entry[], from: Day, to: Day, warmup?: number): LoadPoint[] {
  const perDay = new Map<Day, number>();
  for (const e of entries) if (e.status === "erledigt" && e.load) perDay.set(e.day, (perDay.get(e.day) ?? 0) + e.load);
  const out: LoadPoint[] = [];
  let fitness = 0;
  let fatigue = 0;
  let start = from;
  if (warmup === undefined) {
    for (const day of perDay.keys()) if (day < start) start = day;
  } else start = addDays(from, -warmup);
  const n = daysBetween(start, to);
  for (let i = 0; i <= n; i++) {
    const day = addDays(start, i);
    const load = perDay.get(day) ?? 0;
    const form = fitness - fatigue;
    fitness += (load - fitness) / 42;
    fatigue += (load - fatigue) / 7;
    if (day >= from) out.push({ day, load, fitness, fatigue, form });
  }
  return out;
}

/** how Form reads, in plain words */
export function formWord(form: number): { word: string; hint: string; tone: "good" | "warn" | "bad" | "plain" } {
  if (form > 15) return { word: "Sehr frisch", hint: "Ausgeruht. Hält das lange an, sinkt die Fitness.", tone: "plain" };
  if (form > 3) return { word: "Frisch", hint: "Gute Tage für ein Rennen oder einen Test.", tone: "good" };
  if (form >= -10) return { word: "Im Gleichgewicht", hint: "Belastung und Erholung halten sich die Waage.", tone: "good" };
  if (form >= -25) return { word: "Im Aufbau", hint: "Du trainierst mehr, als du gewohnt bist. So wächst Fitness.", tone: "warn" };
  return { word: "Stark ermüdet", hint: "Viel Belastung in kurzer Zeit. Plane Erholung ein.", tone: "bad" };
}

export interface Streak {
  /** weeks in a row (up to the last complete one, plus this week if it already counts) with at least `min` sessions */
  weeks: number;
}

export function weekStreak(map: Map<Day, Entry[]>, now: Day, min = 3): Streak {
  let monday = weekStart(now);
  let weeks = 0;
  const count = (m: Day) => weekDays(m).reduce((n, d) => n + (map.get(d) ?? []).filter((e) => e.status === "erledigt").length, 0);
  if (count(monday) >= min) weeks += 1;
  for (let i = 0; i < 520; i++) {
    monday = addDays(monday, -7);
    if (count(monday) >= min) weeks += 1;
    else break;
  }
  return { weeks };
}

/** the next races from a day on, and the last one before it */
export function nextRaces(list: Race[], now: Day): Race[] {
  return list.filter((r) => (r.endDay ?? r.day) >= now);
}

export const sumCategories = (b: ByCategory): number => CATEGORIES.reduce((n, c) => n + b[c], 0);
