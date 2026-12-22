// Linie: rows of the account's read-only tables → the shapes the screens use (types.ts, ExtData).
// - public.nolio_trainings (completed trainings and races) → ExtDone
// - public.events with source 'nolio' (what the coach planned) → ExtPlanned
// - public.whoop_days (recovery, at most 14 days) → ExtRecovery
// The planned entries are calendar rows: what the calendar has no column for (part of the day, planned
// duration and distance, the race's level and start time) is written into their notes by the server
// (supabase/functions/_shared/nolio.ts, plannedToEvent) and read back out of them here.
// Pure, and tolerant: a row that is no row gives null, a value that is no value gives null.
import { dayInZone, isDay, timeInZone } from "./dates";
import type { Day, ExtDone, ExtPlanned, ExtRecovery, Moment } from "./types";

/** The time zone the server writes the plan in when the training platform names none. */
export const DEFAULT_TZ = "Europe/Zurich";
/** Rows that came in through these connectors show day and sport only (the server stores no more). */
const RESTRICTED_SOURCES: readonly string[] = ["strava", "whoop"];

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => typeof v === "object" && v !== null && !Array.isArray(v);

/** A number, also when PostgREST sends a numeric column as text ("12.500"). */
function num(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v !== "string" || !/^\s*-?\d+(\.\d+)?\s*$/.test(v)) return null;
  return Number(v);
}
function within(v: unknown, min: number, max: number): number | null {
  const n = num(v);
  return n !== null && n >= min && n <= max ? n : null;
}
function whole(v: unknown, min: number, max: number): number | null {
  const n = within(v, min, max);
  return n === null ? null : Math.round(n);
}
function text(v: unknown, max = 200): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim();
  return s ? s.slice(0, max) : null;
}
/** A date column ("2026-11-18"; a timestamp's day part is accepted too). */
function dayOf(v: unknown): Day | null {
  if (typeof v !== "string") return null;
  const d = v.slice(0, 10);
  return isDay(d) ? d : null;
}
/** A timestamp as ISO text (UTC), null when it is none. */
function instant(v: unknown): string | null {
  if (typeof v !== "string" || !v) return null;
  const t = Date.parse(v);
  return Number.isFinite(t) ? new Date(t).toISOString() : null;
}

// ---------- completed trainings ----------

/**
 * A nolio_trainings row → ExtDone. A restricted row (recorded through Strava or WHOOP, or flagged by the
 * platform) keeps only id, kind, day, sport, source and device: its measurements stay with the platform.
 */
export function mapDoneRow(row: unknown): ExtDone | null {
  if (!isRec(row)) return null;
  const id = text(row.id, 100);
  const day = dayOf(row.day);
  if (!id || !day) return null;
  const source = text(row.source, 50)?.toLowerCase() ?? null;
  const base = {
    id,
    kind: row.kind === "competition" || (row.kind !== "training" && id.startsWith("cmp_")) ? ("competition" as const) : ("training" as const),
    day,
    sportName: text(row.sport_name, 100),
    source,
    device: text(row.device_name, 100),
  };
  if (row.restricted === true || (source !== null && RESTRICTED_SOURCES.includes(source))) {
    return { ...base, startedAt: null, title: null, minutes: null, distanceKm: null, load: null, rpe: null, feeling: null, restricted: true, plannedId: null };
  }
  return {
    ...base,
    startedAt: instant(row.started_at),
    title: text(row.raw_name),
    minutes: whole(row.minutes, 0, 100_000),
    distanceKm: within(row.distance_km, 0, 100_000),
    load: within(row.load, 0, 100_000),
    rpe: whole(row.rpe, 1, 10),
    feeling: whole(row.feeling, 1, 5),
    restricted: false,
    plannedId: text(row.planned_id, 100),
  };
}

// ---------- the coach's plan ----------

export interface PlannedNotes {
  moment: Moment | null;
  minutes: number | null;
  distanceKm: number | null;
  /** the coach's text, without the header lines */
  description: string | null;
  /** a race's header lines as written: its event name, "A-Wettkampf (Hauptziel)", "Start: 09:30" */
  meta: string[];
  /** from "A-Wettkampf (Hauptziel)" / "B-Wettkampf" */
  priority: "A" | "B" | null;
  /** from "Start: HH:MM" (a race is an all-day entry, its start time is only in the notes) */
  start: string | null;
}

const MOMENT_WORDS: Record<string, Moment> = { morgens: "morgen", mittags: "mittag", nachmittags: "nachmittag", abends: "abend" };

type Header =
  | { kind: "priority"; priority: "A" | "B" }
  | { kind: "start"; start: string }
  | { kind: "moment"; moment: Moment }
  | { kind: "volume"; minutes: number | null; distanceKm: number | null };

/** "1 Std 30 · 12 km", "45 Min", "1 Std", "42,2 km" (the server's volumeLabel) → minutes and km. */
function parseVolume(label: string): { minutes: number | null; distanceKm: number | null } | null {
  let minutes: number | null = null;
  let distanceKm: number | null = null;
  for (const part of label.split(" · ")) {
    const std = /^(\d{1,3}) Std(?: (\d{1,2}))?$/.exec(part);
    const min = /^(\d{1,4}) Min$/.exec(part);
    const km = /^(\d{1,5}(?:[.,]\d{1,3})?) km$/.exec(part);
    // the duration comes first and once, the distance last and once
    if (std && minutes === null && distanceKm === null) minutes = Number(std[1]) * 60 + Number(std[2] ?? 0);
    else if (min && minutes === null && distanceKm === null) minutes = Number(min[1]);
    else if (km && distanceKm === null) distanceKm = Number(km[1].replace(",", "."));
    else return null;
  }
  return minutes === null && distanceKm === null ? null : { minutes, distanceKm };
}

/** One of the lines the server writes above the coach's text; null for any other line. */
function headerLine(raw: string, raceLines: boolean): Header | null {
  const line = raw.trim();
  if (raceLines) {
    if (line === "A-Wettkampf (Hauptziel)") return { kind: "priority", priority: "A" };
    if (line === "B-Wettkampf") return { kind: "priority", priority: "B" };
    const start = /^Start: ((?:[01]\d|2[0-3]):[0-5]\d)$/.exec(line);
    if (start) return { kind: "start", start: start[1] };
  }
  const moment = /^Tageszeit: (\S+)$/.exec(line);
  if (moment) return MOMENT_WORDS[moment[1]] ? { kind: "moment", moment: MOMENT_WORDS[moment[1]] } : null;
  const volume = /^Geplant: (.+)$/.exec(line);
  if (volume) {
    const v = parseVolume(volume[1]);
    return v ? { kind: "volume", ...v } : null;
  }
  return null;
}

/**
 * The notes of a planned entry, taken apart again. The server writes, each on its own line and only when
 * there is something to say: (races) the event's name, "A-Wettkampf (Hauptziel)" or "B-Wettkampf",
 * "Start: HH:MM"; then "Tageszeit: morgens|mittags|nachmittags|abends", "Geplant: 1 Std 30 · 12 km";
 * then an empty line and the coach's own text.
 * Tolerant: notes that do not begin with such a line have no header, all of it is the description.
 * `competition`: true reads a race (a first line followed by a header line is the event's name), false a
 * training (the race lines are not looked for); left out, both kinds of lines are recognised.
 */
export function parsePlannedNotes(notes: string | null | undefined, opts: { competition?: boolean } = {}): PlannedNotes {
  const out: PlannedNotes = { moment: null, minutes: null, distanceKm: null, description: null, meta: [], priority: null, start: null };
  if (typeof notes !== "string") return out;
  const full = notes.replace(/\r\n?/g, "\n").trim();
  if (!full) return out;
  const raceLines = opts.competition !== false;
  const lines = full.split("\n");
  let i = 0;
  // the event's name stands above the race lines (only when it differs from the title)
  if (lines.length > 1 && lines[0].trim() && !headerLine(lines[0], raceLines)) {
    const next = headerLine(lines[1], raceLines);
    if (next && (next.kind === "priority" || opts.competition === true)) {
      out.meta.push(lines[0].trim());
      i = 1;
    }
  }
  const seen = new Set<Header["kind"]>();
  for (; i < lines.length; i++) {
    const h = headerLine(lines[i], raceLines);
    if (!h || seen.has(h.kind)) break;
    seen.add(h.kind);
    if (h.kind === "priority") {
      out.priority = h.priority;
      out.meta.push(lines[i].trim());
    } else if (h.kind === "start") {
      out.start = h.start;
      out.meta.push(lines[i].trim());
    } else if (h.kind === "moment") {
      out.moment = h.moment;
    } else {
      out.minutes = h.minutes;
      out.distanceKm = h.distanceKm;
    }
  }
  if (!seen.size) return { ...out, meta: [], description: full };
  out.description = lines.slice(i).join("\n").trim() || null;
  return out;
}

/** ExtPlanned plus what only the notes of a race say (not part of ExtPlanned yet). */
export interface ExtPlannedRow extends ExtPlanned {
  /** "A" main goal, "B" secondary, null: not said (or a training) */
  priority: "A" | "B" | null;
  /** the race's header lines as the server wrote them (event name, level, start) */
  meta: string[];
}

function zoned<T>(read: (tz: string) => T, tz: string): T {
  try {
    return read(tz);
  } catch {
    return read(DEFAULT_TZ); // a time zone this device does not know
  }
}

/**
 * A calendar row with source 'nolio' → ExtPlanned (plus priority and meta). kind 'block' is a training,
 * 'termin' a race. The day and the time are those of `tz`, the zone the server wrote the entry in.
 * A training without a time is an all-day row (time null, the part of the day comes from the notes); a
 * race is always an all-day row, its time is the "Start: HH:MM" of its notes. Minutes: from the notes,
 * else from the row's end.
 */
export function mapPlannedRow(row: unknown, tz: string = DEFAULT_TZ): ExtPlannedRow | null {
  if (!isRec(row)) return null;
  if (typeof row.source === "string" && row.source !== "nolio") return null;
  const id = text(row.external_id, 100);
  const startsAt = instant(row.starts_at);
  if (!id || !startsAt) return null;
  const competition = row.kind === "termin" || (row.kind !== "block" && id.startsWith("pcmp_"));
  const allDay = row.all_day === true;
  const notes = parsePlannedNotes(typeof row.notes === "string" ? row.notes : null, { competition });
  const endsAt = allDay ? null : instant(row.ends_at);
  const span = endsAt ? Math.round((Date.parse(endsAt) - Date.parse(startsAt)) / 60_000) : 0;
  return {
    id,
    kind: competition ? "competition" : "training",
    day: zoned((z) => dayInZone(startsAt, z), tz),
    time: allDay ? notes.start : zoned((z) => timeInZone(startsAt, z), tz),
    moment: notes.moment,
    title: text(row.title) ?? (competition ? "Wettkampf" : "Training"),
    minutes: notes.minutes ?? (span > 0 && span <= 1440 ? span : null),
    distanceKm: notes.distanceKm,
    description: notes.description,
    location: text(row.location),
    priority: notes.priority,
    meta: notes.meta,
  };
}

// ---------- recovery ----------

/** A whoop_days row → ExtRecovery. */
export function mapRecoveryRow(row: unknown): ExtRecovery | null {
  if (!isRec(row)) return null;
  const day = dayOf(row.day);
  if (!day) return null;
  return {
    day,
    recovery: whole(row.recovery_score, 0, 100),
    hrvMs: within(row.hrv_ms, 0, 999),
    restingHr: whole(row.resting_hr, 20, 250),
    sleepMin: whole(row.sleep_minutes, 0, 1440),
    strain: within(row.day_strain, 0, 21),
  };
}
