// Linie: making a valid document out of whatever was stored (this device, the server), and bringing two
// copies of it together. Every entry carries `updatedAt`; between two devices the newer one wins, entry by
// entry, and a deleted entry stays as a tombstone (`deleted: true`) until it is old enough to be dropped,
// so the delete reaches the other device. Pure: no storage, no network, no clock (the caller passes `now`).
import { isDay } from "./dates";
import type { Camp, Day, Mark, Moment, Phase, PhaseKind, Priority, Profile, Race, RaceResult, RaceRun, Session, SessionStatus, SportDoc, Stamped } from "./types";

/** At most this many entries per collection (the newest live ones stay when there are more). */
export const DOC_LIMITS = { sessions: 5000, races: 500, phases: 200, camps: 200, marks: 5000 } as const;
/** A tombstone older than this is dropped by pruneTombstones. */
export const TOMBSTONE_MAX_AGE_MS = 90 * 86_400_000;

const ID_MAX = 200;
const TITLE_MAX = 200;
const NOTES_MAX = 4000;
const TEXT_MAX = 500; // goal, focus, season goal
const SHORT_MAX = 100; // sport key, discipline, name
const RUNS_MAX = 10;
/** The day of a tombstone that came without one (it is never shown, the type just needs a day). */
const NO_DAY: Day = "1970-01-01";

const MOMENTS: readonly Moment[] = ["morgen", "mittag", "nachmittag", "abend"];
const STATUSES: readonly SessionStatus[] = ["geplant", "erledigt", "ausgefallen"];
const MARK_STATUSES = ["erledigt", "ausgefallen"] as const;
const PRIORITIES: readonly Priority[] = ["A", "B", "C"];
const PHASE_KINDS: readonly PhaseKind[] = ["grundlage", "aufbau", "spezifisch", "wettkampf", "tapering", "erholung"];
const CAMP_KINDS = ["lager", "pause"] as const;

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => typeof v === "object" && v !== null && !Array.isArray(v);

// ---------- single values ----------

/** Trimmed text, cut to `max` characters; undefined when it is no text or empty. */
function text(v: unknown, max: number): string | undefined {
  if (typeof v !== "string") return undefined;
  let s = v.trim();
  if (s.length > max) {
    // never half of a character that takes two code units (an emoji at the cut)
    const cut = /[\uD800-\uDBFF]/.test(s[max - 1]) ? max - 1 : max;
    s = s.slice(0, cut).trimEnd();
  }
  return s || undefined;
}

/** A finite number inside [min, max]; undefined otherwise (never clamped: a wrong value is no value). */
function num(v: unknown, min: number, max: number): number | undefined {
  return typeof v === "number" && Number.isFinite(v) && v >= min && v <= max ? v : undefined;
}
function int(v: unknown, min: number, max: number): number | undefined {
  const n = num(v, min, max);
  return n === undefined ? undefined : Math.round(n);
}
function rounded(v: unknown, min: number, max: number, digits: number): number | undefined {
  const n = num(v, min, max);
  return n === undefined ? undefined : Math.round(n * 10 ** digits) / 10 ** digits;
}
function oneOf<T extends string>(v: unknown, allowed: readonly T[]): T | undefined {
  return typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : undefined;
}
/** "HH:MM" (a time field may hand out "HH:MM:SS": the seconds go) */
const clock = (v: unknown): string | undefined => (typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d+)?)?$/.test(v) ? v.slice(0, 5) : undefined);
const day = (v: unknown): Day | undefined => (isDay(v) ? v : undefined);

/** Takes the keys without a value out, so two equal entries are equal key by key (and as JSON). */
function compact<T extends object>(o: T): T {
  for (const k of Object.keys(o) as (keyof T)[]) if (o[k] === undefined) delete o[k];
  return o;
}

// ---------- entries ----------

function stamp(o: Rec): Stamped | null {
  const { id, updatedAt } = o;
  if (typeof id !== "string" || !id || id.length > ID_MAX) return null;
  if (typeof updatedAt !== "number" || !Number.isFinite(updatedAt) || updatedAt < 0) return null;
  return o.deleted === true ? { id, updatedAt, deleted: true } : { id, updatedAt };
}

/** A required title: any text counts (also an empty one), anything else is a wrong shape. */
const title = (v: unknown): string | undefined => (typeof v === "string" ? (text(v, TITLE_MAX) ?? "") : undefined);

/** Start and end in order (an end before the start: the two are swapped). */
function span(a: Day, b: Day): [Day, Day] {
  return b < a ? [b, a] : [a, b];
}

// A tombstone only has to say "this id is gone since then": it is kept whatever else it carries, and what
// the type requires is filled in. A live entry with a missing or wrong required field is dropped.

function session(o: Rec): Session | null {
  const s = stamp(o);
  if (!s) return null;
  const gone = s.deleted === true;
  const d = day(o.day) ?? (gone ? NO_DAY : undefined);
  const sport = text(o.sport, SHORT_MAX) ?? (gone ? "" : undefined);
  const status = oneOf(o.status, STATUSES) ?? (gone ? "geplant" : undefined);
  if (d === undefined || sport === undefined || status === undefined) return null;
  return compact<Session>({
    ...s,
    day: d,
    moment: oneOf(o.moment, MOMENTS),
    time: clock(o.time),
    sport,
    title: text(o.title, TITLE_MAX),
    plannedMin: int(o.plannedMin, 0, 1440),
    doneMin: int(o.doneMin, 0, 1440),
    status,
    rpe: int(o.rpe, 1, 10),
    feeling: int(o.feeling, 1, 5),
    distanceKm: rounded(o.distanceKm, 0, 10_000, 3),
    notes: text(o.notes, NOTES_MAX),
  });
}

function raceRun(o: unknown): RaceRun {
  if (!isRec(o)) return {};
  return compact<RaceRun>({ time: rounded(o.time, 0, 86_400, 2), penalties: rounded(o.penalties, 0, 10_000, 2) });
}

function raceResult(o: unknown): RaceResult | undefined {
  if (!isRec(o)) return undefined;
  // a run keeps its place (first run, second run), also when nothing is entered for it yet
  const runs = Array.isArray(o.runs) ? o.runs.slice(0, RUNS_MAX).map(raceRun) : [];
  const r = compact<RaceResult>({ rank: int(o.rank, 1, 9999), runs: runs.length ? runs : undefined, note: text(o.note, NOTES_MAX) });
  return Object.keys(r).length ? r : undefined;
}

function race(o: Rec): Race | null {
  const s = stamp(o);
  if (!s) return null;
  const gone = s.deleted === true;
  const t = title(o.title) ?? (gone ? "" : undefined);
  const d = day(o.day) ?? (gone ? NO_DAY : undefined);
  const priority = oneOf(o.priority, PRIORITIES) ?? (gone ? "C" : undefined);
  if (t === undefined || d === undefined || priority === undefined) return null;
  const end = day(o.endDay);
  const [first, last]: [Day, Day | undefined] = end === undefined ? [d, undefined] : span(d, end);
  return compact<Race>({
    ...s,
    title: t,
    day: first,
    endDay: last,
    location: text(o.location, TITLE_MAX),
    priority,
    discipline: text(o.discipline, SHORT_MAX),
    goal: text(o.goal, TEXT_MAX),
    result: raceResult(o.result),
    notes: text(o.notes, NOTES_MAX),
  });
}

function phase(o: Rec): Phase | null {
  const s = stamp(o);
  if (!s) return null;
  const gone = s.deleted === true;
  const t = title(o.title) ?? (gone ? "" : undefined);
  const kind = oneOf(o.kind, PHASE_KINDS) ?? (gone ? "grundlage" : undefined);
  const a = day(o.start) ?? (gone ? NO_DAY : undefined);
  const b = day(o.end) ?? (gone ? NO_DAY : undefined);
  if (t === undefined || kind === undefined || a === undefined || b === undefined) return null;
  const [start, end] = span(a, b);
  return compact<Phase>({ ...s, title: t, kind, start, end, weeklyHours: rounded(o.weeklyHours, 0, 60, 2), focus: text(o.focus, TEXT_MAX) });
}

function camp(o: Rec): Camp | null {
  const s = stamp(o);
  if (!s) return null;
  const gone = s.deleted === true;
  const t = title(o.title) ?? (gone ? "" : undefined);
  const kind = oneOf(o.kind, CAMP_KINDS) ?? (gone ? "lager" : undefined);
  const a = day(o.start) ?? (gone ? NO_DAY : undefined);
  const b = day(o.end) ?? (gone ? NO_DAY : undefined);
  if (t === undefined || kind === undefined || a === undefined || b === undefined) return null;
  const [start, end] = span(a, b);
  return compact<Camp>({ ...s, title: t, kind, start, end, location: text(o.location, TITLE_MAX), notes: text(o.notes, NOTES_MAX) });
}

function mark(o: Rec): Mark | null {
  const s = stamp(o);
  if (!s) return null;
  return compact<Mark>({ ...s, status: oneOf(o.status, MARK_STATUSES), rpe: int(o.rpe, 1, 10), feeling: int(o.feeling, 1, 5), note: text(o.note, NOTES_MAX) });
}

function profile(o: unknown): Profile {
  if (!isRec(o)) return { updatedAt: 0 };
  return compact<Profile>({
    name: text(o.name, SHORT_MAX),
    discipline: text(o.discipline, SHORT_MAX),
    weeklyHours: rounded(o.weeklyHours, 0, 60, 2),
    seasonGoal: text(o.seasonGoal, TEXT_MAX),
    updatedAt: num(o.updatedAt, 0, Number.MAX_VALUE) ?? 0,
  });
}

// ---------- collections ----------

/** Of two versions of one entry: the newer; equally old, the deleted one; otherwise the first. */
function newer<T extends Stamped>(a: T, b: T): T {
  if (b.updatedAt !== a.updatedAt) return b.updatedAt > a.updatedAt ? b : a;
  return b.deleted === true && a.deleted !== true ? b : a;
}

// plain code-unit order: the same on every device, whatever its language
const byId = (a: Stamped, b: Stamped) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
/** When there are too many: live entries before tombstones, the most recently changed first. */
const byWorth = (a: Stamped, b: Stamped) => Number(a.deleted === true) - Number(b.deleted === true) || b.updatedAt - a.updatedAt || byId(a, b);

/** One version per id, at most `cap` of them, in the order of their ids. */
function settle<T extends Stamped>(entries: Iterable<T>, cap: number): T[] {
  const seen = new Map<string, T>();
  for (const e of entries) {
    const before = seen.get(e.id);
    seen.set(e.id, before ? newer(before, e) : e);
  }
  let list = [...seen.values()];
  if (list.length > cap) list = list.sort(byWorth).slice(0, cap);
  return list.sort(byId);
}

function collection<T extends Stamped>(raw: unknown, one: (o: Rec) => T | null, cap: number): T[] {
  if (!Array.isArray(raw)) return [];
  const out: T[] = [];
  for (const item of raw) {
    const e = isRec(item) ? one(item) : null;
    if (e) out.push(e);
  }
  return settle(out, cap);
}

// ---------- the document ----------

/**
 * Anything (parsed JSON from this device or the server) → a valid document. Never throws.
 * - what is no entry (no text id, no numeric updatedAt, a required field missing or wrong) is dropped;
 * - texts are trimmed and cut (titles 200, notes 4000), an empty optional text is left out;
 * - numbers outside their range are left out (RPE 1–10, feeling 1–5, minutes 0–1440, hours per week 0–60);
 * - days must be real calendar days; an end before its start is swapped with it;
 * - one entry per id (the newer one), each collection capped and in the order of its ids.
 * A tombstone is kept even when the rest of it is missing: `{ id, updatedAt, deleted: true }` is enough.
 */
export function sanitizeDoc(raw: unknown): SportDoc {
  const o: Rec = isRec(raw) ? raw : {};
  return {
    v: 1,
    profile: profile(o.profile),
    sessions: collection(o.sessions, session, DOC_LIMITS.sessions),
    races: collection(o.races, race, DOC_LIMITS.races),
    phases: collection(o.phases, phase, DOC_LIMITS.phases),
    camps: collection(o.camps, camp, DOC_LIMITS.camps),
    marks: collection(o.marks, mark, DOC_LIMITS.marks),
  };
}

/**
 * Two copies of the document → one. Per collection and id the entry with the larger updatedAt wins; equally
 * old, the deleted one wins, otherwise the one from `a`. Tombstones stay, so a delete travels. The profile
 * with the larger updatedAt wins (equally old: `a`). Both sides are sanitised first, so
 * mergeDocs(a, a) equals sanitizeDoc(a), and the result does not depend on the order of the entries.
 */
export function mergeDocs(a: SportDoc, b: SportDoc): SportDoc {
  const x = sanitizeDoc(a);
  const y = sanitizeDoc(b);
  return {
    v: 1,
    profile: y.profile.updatedAt > x.profile.updatedAt ? y.profile : x.profile,
    sessions: settle([...x.sessions, ...y.sessions], DOC_LIMITS.sessions),
    races: settle([...x.races, ...y.races], DOC_LIMITS.races),
    phases: settle([...x.phases, ...y.phases], DOC_LIMITS.phases),
    camps: settle([...x.camps, ...y.camps], DOC_LIMITS.camps),
    marks: settle([...x.marks, ...y.marks], DOC_LIMITS.marks),
  };
}

/**
 * Drops the tombstones older than `maxAgeMs` (90 days): by then every device that is still in use has
 * seen the delete. Returns the document itself when there was nothing to drop.
 */
export function pruneTombstones(doc: SportDoc, now: number, maxAgeMs: number = TOMBSTONE_MAX_AGE_MS): SportDoc {
  let dropped = false;
  const keep = <T extends Stamped>(list: T[]): T[] => {
    const out = list.filter((e) => !(e.deleted === true && now - e.updatedAt > maxAgeMs));
    if (out.length !== list.length) dropped = true;
    return out;
  };
  const out: SportDoc = { ...doc, sessions: keep(doc.sessions), races: keep(doc.races), phases: keep(doc.phases), camps: keep(doc.camps), marks: keep(doc.marks) };
  return dropped ? out : doc;
}

/** The document as text that is the same for the same content: collections by id, keys in order. */
function canonical(doc: SportDoc): string {
  const sorted = (list: unknown) => (Array.isArray(list) ? [...list].sort((a, b) => byId(a ?? {}, b ?? {})) : list);
  const ordered: Rec = { ...doc, sessions: sorted(doc.sessions), races: sorted(doc.races), phases: sorted(doc.phases), camps: sorted(doc.camps), marks: sorted(doc.marks) };
  return JSON.stringify(ordered, (key, value: unknown) => {
    if (key === "deleted") return value === true ? true : undefined; // `deleted: false` says the same as no key
    if (!isRec(value)) return value;
    const out: Rec = {};
    for (const k of Object.keys(value).sort()) out[k] = value[k];
    return out;
  });
}

/** Whether two documents hold the same (the order of entries and of keys does not count). Cheap enough to
 *  ask before every push. */
export function docEquals(a: SportDoc, b: SportDoc): boolean {
  return a === b || canonical(a) === canonical(b);
}
