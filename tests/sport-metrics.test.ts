// Linie: what the screens compute. Own sessions and the platform's planned and recorded trainings
// become one list (buildEntries), a week is summed and gets its target (sumWeek, weekTarget), the
// load of every day becomes fitness, fatigue and form (loadCurve), and weeks in a row are counted
// (weekStreak). All of it is pure: a document, the platform's data and "today" go in.
import { describe, expect, it } from "vitest";
import { addDays, daysBetween, weekStart } from "../src/sport/lib/dates";
import { buildEntries, byDay, camps, entryHour, estimateLoad, formWord, loadCurve, nextRaces, phaseAt, phases, races, sumCategories, sumWeek, weekStreak, weekTarget } from "../src/sport/lib/metrics";
import { emptyDoc, emptyExt, type Camp, type Day, type Entry, type ExtData, type ExtDone, type ExtPlanned, type Mark, type Phase, type Race, type Session, type SportDoc } from "../src/sport/lib/types";

/** a Tuesday */
const NOW: Day = "2026-12-22";
const MONDAY: Day = "2026-12-21";

const session = (over: Partial<Session> = {}): Session => ({ id: "s1", updatedAt: 1000, day: NOW, sport: "slalom-ww", status: "geplant", ...over });
const race = (over: Partial<Race> = {}): Race => ({ id: "r1", updatedAt: 1000, title: "Frühlingslauf", day: "2027-03-20", priority: "B", ...over });
const phase = (over: Partial<Phase> = {}): Phase => ({ id: "ph1", updatedAt: 1000, title: "Grundlage", kind: "grundlage", start: "2026-12-01", end: "2027-01-31", ...over });
const camp = (over: Partial<Camp> = {}): Camp => ({ id: "c1", updatedAt: 1000, title: "Lager", kind: "lager", start: "2027-02-06", end: "2027-02-13", ...over });
const mark = (over: Partial<Mark> = {}): Mark => ({ id: "ptrn_a", updatedAt: 1000, ...over });
const planned = (over: Partial<ExtPlanned> = {}): ExtPlanned => ({ id: "ptrn_a", kind: "training", day: NOW, time: null, moment: null, title: "Wildwater gates", minutes: 60, distanceKm: null, description: null, location: null, ...over });
const done = (over: Partial<ExtDone> = {}): ExtDone => ({
  id: "trn_a",
  kind: "training",
  day: NOW,
  startedAt: null,
  sportName: "Wildwater gates",
  title: null,
  minutes: 60,
  distanceKm: null,
  load: null,
  rpe: null,
  feeling: null,
  source: "manual",
  device: null,
  restricted: false,
  plannedId: null,
  ...over,
});
const doc = (over: Partial<SportDoc> = {}): SportDoc => ({ ...emptyDoc(), ...over });
const ext = (over: Partial<ExtData> = {}): ExtData => ({ ...emptyExt(), ...over });
const entry = (over: Partial<Entry> = {}): Entry => ({
  key: "s:x",
  origin: "eigen",
  day: NOW,
  moment: null,
  time: null,
  sportKey: "slalom-ww",
  sportLabel: "Slalom Wildwasser",
  category: "wasser",
  title: "Slalom Wildwasser",
  plannedMin: null,
  doneMin: null,
  status: "geplant",
  load: null,
  rpe: null,
  feeling: null,
  distanceKm: null,
  description: null,
  notes: null,
  isRace: false,
  restricted: false,
  source: null,
  device: null,
  ...over,
});
const one = (d: SportDoc, e: ExtData = ext(), now: Day = NOW): Entry => {
  const list = buildEntries(d, e, now);
  expect(list).toHaveLength(1);
  return list[0];
};

// ---------- estimateLoad ----------

describe("estimateLoad", () => {
  it("is minutes × (effort + 1) / 6, with one decimal", () => {
    expect(estimateLoad(60, 5)).toBe(60);
    expect(estimateLoad(60, 10)).toBe(110);
    expect(estimateLoad(60, 1)).toBe(20);
    expect(estimateLoad(90, 7)).toBe(120);
    expect(estimateLoad(45, 6)).toBe(52.5);
    expect(estimateLoad(100, 4)).toBe(83.3);
    expect(estimateLoad(1, 1)).toBe(0.3);
  });

  it("takes a middle effort where none was given", () => {
    expect(estimateLoad(60, null)).toBe(estimateLoad(60, 5));
    expect(estimateLoad(75, null)).toBe(75);
  });

  it("is nothing without a duration", () => {
    expect(estimateLoad(null, 7)).toBeNull();
    expect(estimateLoad(0, 7)).toBeNull();
    expect(estimateLoad(-30, 7)).toBeNull();
    expect(estimateLoad(null, null)).toBeNull();
  });
});

// ---------- buildEntries ----------

describe("buildEntries: own sessions", () => {
  it("is empty for an empty document", () => {
    expect(buildEntries(doc(), ext(), NOW)).toEqual([]);
  });

  it("shows a planned session of today or later as planned, and one of a past day as open", () => {
    expect(one(doc({ sessions: [session({ day: NOW })] })).status).toBe("geplant");
    expect(one(doc({ sessions: [session({ day: addDays(NOW, 3) })] })).status).toBe("geplant");
    expect(one(doc({ sessions: [session({ day: addDays(NOW, -1) })] })).status).toBe("offen");
    // the stored status is not touched: the same session is planned again when "today" is earlier
    expect(one(doc({ sessions: [session({ day: addDays(NOW, -1) })] }), ext(), addDays(NOW, -1)).status).toBe("geplant");
  });

  it("keeps done and crossed out as they are, whatever the day", () => {
    expect(one(doc({ sessions: [session({ day: addDays(NOW, -5), status: "erledigt" })] })).status).toBe("erledigt");
    expect(one(doc({ sessions: [session({ day: addDays(NOW, -5), status: "ausgefallen" })] })).status).toBe("ausgefallen");
    expect(one(doc({ sessions: [session({ day: addDays(NOW, 5), status: "ausgefallen" })] })).status).toBe("ausgefallen");
  });

  it("counts the done minutes of a done session: what was noted, else the plan", () => {
    const noted = one(doc({ sessions: [session({ status: "erledigt", plannedMin: 90, doneMin: 75, rpe: 7 })] }));
    expect(noted).toMatchObject({ plannedMin: 90, doneMin: 75, rpe: 7, load: estimateLoad(75, 7) });
    const asPlanned = one(doc({ sessions: [session({ status: "erledigt", plannedMin: 90 })] }));
    expect(asPlanned).toMatchObject({ plannedMin: 90, doneMin: 90, load: 90 });
    const bare = one(doc({ sessions: [session({ status: "erledigt" })] }));
    expect(bare).toMatchObject({ plannedMin: null, doneMin: null, load: null });
  });

  it("gives a session that is not done neither done minutes nor load", () => {
    for (const status of ["geplant", "ausgefallen"] as const) {
      expect(one(doc({ sessions: [session({ status, plannedMin: 90, doneMin: 80, rpe: 8 })] })), status).toMatchObject({ plannedMin: 90, doneMin: null, load: null });
    }
  });

  it("names a session by its title, else by its sport", () => {
    expect(one(doc({ sessions: [session({ title: "  Torkombinationen " })] }))).toMatchObject({ key: "s:s1", origin: "eigen", sessionId: "s1", title: "Torkombinationen", sportLabel: "Slalom Wildwasser", category: "wasser" });
    expect(one(doc({ sessions: [session({ title: "   " })] })).title).toBe("Slalom Wildwasser");
    expect(one(doc({ sessions: [session({ sport: "rumpf" })] }))).toMatchObject({ title: "Rumpf", category: "kraft" });
  });

  it("shows a sport it does not know as 'Anderes' and keeps its key", () => {
    expect(one(doc({ sessions: [session({ sport: "unterwasserrugby" })] }))).toMatchObject({ sportKey: "unterwasserrugby", sportLabel: "Anderes", category: "anderes", title: "Anderes" });
  });

  it("leaves removed sessions out", () => {
    const list = buildEntries(doc({ sessions: [session({ id: "a" }), session({ id: "b", deleted: true })] }), ext(), NOW);
    expect(list.map((e) => e.key)).toEqual(["s:a"]);
  });

  it("carries moment, time, distance, feeling and notes", () => {
    expect(one(doc({ sessions: [session({ moment: "abend", time: "18:15", distanceKm: 6.5, feeling: 4, notes: "Wind" })] }))).toMatchObject({ moment: "abend", time: "18:15", distanceKm: 6.5, feeling: 4, notes: "Wind", description: null, isRace: false, restricted: false });
  });
});

describe("buildEntries: planned trainings from the platform", () => {
  it("shows a plan of today or later as planned, and one of a past day as open", () => {
    expect(one(doc(), ext({ planned: [planned({ day: NOW })] }))).toMatchObject({ key: "p:ptrn_a", origin: "nolio", status: "geplant", plannedMin: 60, doneMin: null, load: null, plannedId: "ptrn_a" });
    expect(one(doc(), ext({ planned: [planned({ day: addDays(NOW, 1) })] })).status).toBe("geplant");
    expect(one(doc(), ext({ planned: [planned({ day: addDays(NOW, -1) })] })).status).toBe("offen");
    expect(one(doc(), ext({ planned: [planned({ day: addDays(NOW, -1) })] })).doneId).toBeUndefined();
  });

  it("takes the person's own mark: done with the planned minutes and a load from their effort", () => {
    const e = one(doc({ marks: [mark({ status: "erledigt", rpe: 8, feeling: 4, note: "ging gut" })] }), ext({ planned: [planned({ day: addDays(NOW, -1), minutes: 80 })] }));
    expect(e).toMatchObject({ status: "erledigt", plannedMin: 80, doneMin: 80, rpe: 8, feeling: 4, notes: "ging gut", load: estimateLoad(80, 8) });
  });

  it("takes a mark 'crossed out', and gives it neither minutes nor load", () => {
    const e = one(doc({ marks: [mark({ status: "ausgefallen", rpe: 8 })] }), ext({ planned: [planned({ day: addDays(NOW, -1) })] }));
    expect(e).toMatchObject({ status: "ausgefallen", doneMin: null, load: null });
  });

  it("a mark that only holds a note leaves the status to the calendar", () => {
    const m = [mark({ note: "Schulter schonen" })];
    expect(one(doc({ marks: m }), ext({ planned: [planned({ day: addDays(NOW, 2) })] }))).toMatchObject({ status: "geplant", notes: "Schulter schonen" });
    expect(one(doc({ marks: m }), ext({ planned: [planned({ day: addDays(NOW, -2) })] }))).toMatchObject({ status: "offen", notes: "Schulter schonen" });
  });

  it("ignores a removed mark and a mark for another entry", () => {
    const p = ext({ planned: [planned({ day: addDays(NOW, -1) })] });
    expect(one(doc({ marks: [mark({ status: "erledigt", deleted: true })] }), p).status).toBe("offen");
    expect(one(doc({ marks: [mark({ id: "ptrn_other", status: "erledigt" })] }), p).status).toBe("offen");
  });

  it("marks a planned race as a race", () => {
    expect(one(doc(), ext({ planned: [planned({ id: "pcmp_a", kind: "competition", title: "Regionalslalom" })] }))).toMatchObject({ isRace: true, key: "p:pcmp_a" });
    expect(one(doc(), ext({ planned: [planned()] })).isRace).toBe(false);
  });

  it("names a plan by the sport it recognises, and keeps the title of one it does not", () => {
    expect(one(doc(), ext({ planned: [planned({ title: "Wildwater gates" })] }))).toMatchObject({ sportKey: "slalom-ww", title: "Slalom Wildwasser", category: "wasser" });
    expect(one(doc(), ext({ planned: [planned({ title: "Videoanalyse" })] }))).toMatchObject({ sportKey: "anderes", title: "Videoanalyse", category: "anderes" });
  });

  it("carries moment, time, distance and description of the plan", () => {
    expect(one(doc(), ext({ planned: [planned({ moment: "morgen", time: "07:30", distanceKm: 8, description: "5 × 8' ruhig" })] }))).toMatchObject({ moment: "morgen", time: "07:30", distanceKm: 8, description: "5 × 8' ruhig" });
  });
});

describe("buildEntries: a recorded training fulfils a plan", () => {
  const pair = ext({ planned: [planned({ day: addDays(NOW, -2), minutes: 60, moment: "abend" })], done: [done({ day: addDays(NOW, -2), minutes: 72, load: 95, rpe: 6, feeling: 4, plannedId: "ptrn_a", device: "Uhr", source: "garmin", distanceKm: 7.2 })] });

  it("becomes one entry: the plan's minutes beside what was done", () => {
    const e = one(doc(), pair);
    expect(e).toMatchObject({ key: "p:ptrn_a", status: "erledigt", plannedMin: 60, doneMin: 72, load: 95, rpe: 6, feeling: 4, plannedId: "ptrn_a", doneId: "trn_a", moment: "abend", device: "Uhr", source: "garmin", distanceKm: 7.2 });
  });

  it("is done whatever the person had marked before", () => {
    expect(one(doc({ marks: [mark({ status: "ausgefallen" })] }), pair).status).toBe("erledigt");
    expect(one(doc({ marks: [mark({ note: "Notiz bleibt" })] }), pair)).toMatchObject({ status: "erledigt", notes: "Notiz bleibt" });
  });

  it("stands on the day it was done, not on the day it was planned", () => {
    const moved = ext({ planned: [planned({ day: addDays(NOW, -2) })], done: [done({ day: addDays(NOW, -1), plannedId: "ptrn_a" })] });
    expect(one(doc(), moved).day).toBe(addDays(NOW, -1));
  });

  it("estimates the load from minutes and effort where the platform has none", () => {
    const noLoad = ext({ planned: [planned()], done: [done({ minutes: 90, rpe: 7, plannedId: "ptrn_a" })] });
    expect(one(doc(), noLoad).load).toBe(estimateLoad(90, 7));
    const nothing = ext({ planned: [planned()], done: [done({ minutes: null, plannedId: "ptrn_a" })] });
    expect(one(doc(), nothing)).toMatchObject({ doneMin: null, load: null, status: "erledigt" });
  });

  it("takes effort and feeling from the recording first, then from the person's mark", () => {
    const m = [mark({ rpe: 9, feeling: 2 })];
    expect(one(doc({ marks: m }), pair)).toMatchObject({ rpe: 6, feeling: 4 });
    const bare = ext({ planned: [planned()], done: [done({ plannedId: "ptrn_a" })] });
    expect(one(doc({ marks: m }), bare)).toMatchObject({ rpe: 9, feeling: 2 });
  });

  it("reads the sport from the plan's title first, then from the recording", () => {
    const e = one(doc(), ext({ planned: [planned({ title: "Training" })], done: [done({ sportName: "Running", plannedId: "ptrn_a" })] }));
    expect(e).toMatchObject({ sportKey: "laufen", category: "ausdauer", title: "Laufen" });
  });

  it("keeps a recording apart when its plan is not there", () => {
    const list = buildEntries(doc(), ext({ planned: [planned({ id: "ptrn_b", day: addDays(NOW, 1) })], done: [done({ plannedId: "ptrn_gone" })] }), NOW);
    expect(list.map((e) => e.key).sort()).toEqual(["d:trn_a", "p:ptrn_b"]);
  });

  it("with two recordings for one plan shows both, one of them with the plan", () => {
    const list = buildEntries(doc(), ext({ planned: [planned()], done: [done({ id: "trn_1", plannedId: "ptrn_a", minutes: 30 }), done({ id: "trn_2", plannedId: "ptrn_a", minutes: 40 })] }), NOW);
    expect(list).toHaveLength(2);
    expect(list.filter((e) => e.key === "p:ptrn_a")).toHaveLength(1);
    expect(list.reduce((n, e) => n + (e.doneMin ?? 0), 0)).toBe(70);
  });

  // Marking a planned training as done with effort 9 gives load 100; when the platform then delivers
  // the recording without an effort, the training must not silently count 60.
  it("estimates the load with the effort the entry shows", () => {
    const e = one(doc({ marks: [mark({ status: "erledigt", rpe: 9 })] }), ext({ planned: [planned({ minutes: 60 })], done: [done({ minutes: 60, plannedId: "ptrn_a" })] }));
    expect(e.rpe).toBe(9);
    expect(e.load).toBe(estimateLoad(60, 9));
  });
});

describe("buildEntries: recorded trainings without a plan", () => {
  it("are done, with what the platform measured", () => {
    const e = one(doc(), ext({ done: [done({ minutes: 50, load: 70, rpe: 6, feeling: 3, distanceKm: 9.5, source: "polar", device: "Uhr" })] }));
    expect(e).toMatchObject({ key: "d:trn_a", origin: "nolio", status: "erledigt", plannedMin: null, doneMin: 50, load: 70, rpe: 6, feeling: 3, distanceKm: 9.5, source: "polar", device: "Uhr", doneId: "trn_a", moment: null, time: null });
    expect(e.plannedId).toBeUndefined();
  });

  it("estimate their load where the platform has none", () => {
    expect(one(doc(), ext({ done: [done({ minutes: 45, rpe: 6 })] })).load).toBe(52.5);
    expect(one(doc(), ext({ done: [done({ minutes: 45 })] })).load).toBe(45);
    expect(one(doc(), ext({ done: [done({ minutes: null })] })).load).toBeNull();
  });

  it("read the sport from the platform's sport first, then from the title", () => {
    expect(one(doc(), ext({ done: [done({ sportName: "Strength training", title: "Slalom" })] }))).toMatchObject({ sportKey: "kraft", title: "Kraft" });
    expect(one(doc(), ext({ done: [done({ sportName: null, title: "Slalom Technik" })] }))).toMatchObject({ sportKey: "slalom-ww" });
    expect(one(doc(), ext({ done: [done({ sportName: "Sonstiges", title: "Physiotherapie" })] }))).toMatchObject({ sportKey: "anderes", title: "Physiotherapie" });
    expect(one(doc(), ext({ done: [done({ sportName: null, title: null })] })).title).toBe("Anderes");
  });

  it("carry the person's note, and what stays with the platform is marked", () => {
    const e = one(doc({ marks: [mark({ id: "trn_a", note: "Knie gespürt" })] }), ext({ done: [done({ restricted: true, minutes: null })] }));
    expect(e).toMatchObject({ notes: "Knie gespürt", restricted: true, status: "erledigt" });
  });

  it("mark a recorded race as a race", () => {
    expect(one(doc(), ext({ done: [done({ kind: "competition" })] })).isRace).toBe(true);
  });
});

describe("buildEntries: order", () => {
  it("sorts by day, then by the hour, then by key", () => {
    const list = buildEntries(
      doc({
        sessions: [
          session({ id: "abend", moment: "abend" }),
          session({ id: "frueh", time: "06:45" }),
          session({ id: "ohne" }),
          session({ id: "morgen", moment: "morgen" }),
          session({ id: "gestern", day: addDays(NOW, -1), moment: "abend" }),
          session({ id: "zeit-vor-moment", time: "11:00", moment: "abend" }),
        ],
      }),
      ext({ planned: [planned({ id: "ptrn_mittag", moment: "mittag" }), planned({ id: "ptrn_morgen", day: addDays(NOW, 1), time: "05:00" })], done: [done({ id: "trn_frei" })] }),
      NOW,
    );
    expect(list.map((e) => e.key)).toEqual(["s:gestern", "s:frueh", "s:morgen", "s:zeit-vor-moment", "p:ptrn_mittag", "d:trn_frei", "s:ohne", "s:abend", "p:ptrn_morgen"]);
  });

  it("gives the same list whatever the order in the document", () => {
    const sessions = [session({ id: "a", moment: "abend" }), session({ id: "b", moment: "morgen" }), session({ id: "c", day: addDays(NOW, -3) }), session({ id: "d" }), session({ id: "e" })];
    const forward = buildEntries(doc({ sessions }), ext(), NOW).map((e) => e.key);
    const backward = buildEntries(doc({ sessions: [...sessions].reverse() }), ext(), NOW).map((e) => e.key);
    expect(backward).toEqual(forward);
    expect(forward).toEqual(["s:c", "s:b", "s:d", "s:e", "s:a"]);
  });

  it("does not change the document or the platform's data", () => {
    const d = doc({ sessions: [session({ id: "z" }), session({ id: "a", day: addDays(NOW, -1) })], marks: [mark()] });
    const e = ext({ planned: [planned({ day: addDays(NOW, 2) }), planned({ id: "ptrn_b" })], done: [done()] });
    const before = JSON.stringify([d, e]);
    buildEntries(d, e, NOW);
    expect(JSON.stringify([d, e])).toBe(before);
  });
});

describe("entryHour and byDay", () => {
  it("reads the hour from the time, else from the time of day, else early afternoon", () => {
    expect(entryHour({ time: "07:30", moment: null })).toBe(7.5);
    expect(entryHour({ time: "18:15", moment: "morgen" })).toBe(18.25);
    expect(entryHour({ time: "00:00", moment: null })).toBe(0);
    expect(entryHour({ time: null, moment: "morgen" })).toBe(8);
    expect(entryHour({ time: null, moment: "mittag" })).toBe(12);
    expect(entryHour({ time: null, moment: "nachmittag" })).toBe(15);
    expect(entryHour({ time: null, moment: "abend" })).toBe(18);
    expect(entryHour({ time: null, moment: null })).toBe(13);
  });

  it("groups entries by day and keeps their order", () => {
    const list = [entry({ key: "s:1", day: "2026-12-21" }), entry({ key: "s:2", day: "2026-12-22" }), entry({ key: "s:3", day: "2026-12-21" })];
    const map = byDay(list);
    expect([...map.keys()]).toEqual(["2026-12-21", "2026-12-22"]);
    expect(map.get("2026-12-21")?.map((e) => e.key)).toEqual(["s:1", "s:3"]);
    expect(map.get("2026-12-23")).toBeUndefined();
    expect(byDay([]).size).toBe(0);
  });
});

// ---------- races, phases, camps ----------

describe("races, phases, camps", () => {
  it("list what is alive, in order of time, without touching the document", () => {
    const d = doc({
      races: [race({ id: "spaet", day: "2027-06-12" }), race({ id: "weg", day: "2027-01-01", deleted: true }), race({ id: "frueh", day: "2027-03-20" })],
      phases: [phase({ id: "zwei", start: "2027-02-01", end: "2027-03-31" }), phase({ id: "eins" }), phase({ id: "weg", deleted: true })],
      camps: [camp({ id: "zwei", start: "2027-04-01", end: "2027-04-05" }), camp({ id: "eins" }), camp({ id: "weg", deleted: true })],
    });
    expect(races(d).map((r) => r.id)).toEqual(["frueh", "spaet"]);
    expect(phases(d).map((p) => p.id)).toEqual(["eins", "zwei"]);
    expect(camps(d).map((c) => c.id)).toEqual(["eins", "zwei"]);
    expect(d.races.map((r) => r.id)).toEqual(["spaet", "weg", "frueh"]);
    expect(d.phases.map((p) => p.id)).toEqual(["zwei", "eins", "weg"]);
  });

  it("nextRaces keeps today's race and one that is still running", () => {
    const list = [race({ id: "vorbei", day: "2026-12-12" }), race({ id: "laeuft", day: "2026-12-21", endDay: "2026-12-23" }), race({ id: "heute", day: NOW }), race({ id: "gestern-zu-ende", day: "2026-12-19", endDay: "2026-12-21" }), race({ id: "kommt", day: "2027-03-20" })];
    expect(nextRaces(list, NOW).map((r) => r.id)).toEqual(["laeuft", "heute", "kommt"]);
    expect(nextRaces([], NOW)).toEqual([]);
  });
});

describe("phaseAt", () => {
  const list = [phase({ id: "a", start: "2026-12-01", end: "2026-12-23" }), phase({ id: "b", start: "2026-12-24", end: "2027-01-31" })];

  it("finds the phase a day falls into, first and last day included", () => {
    expect(phaseAt(list, "2026-12-01")?.id).toBe("a");
    expect(phaseAt(list, "2026-12-23")?.id).toBe("a");
    expect(phaseAt(list, "2026-12-24")?.id).toBe("b");
    expect(phaseAt(list, "2027-01-31")?.id).toBe("b");
  });

  it("where phases overlap, takes the one that started last: a short block inside a long one decides its days", () => {
    const long = phase({ id: "lang", start: "2026-11-01", end: "2027-02-28" });
    const short = phase({ id: "kurz", start: "2026-12-14", end: "2026-12-27" });
    for (const both of [[long, short], [short, long]]) {
      expect(phaseAt(both, "2026-12-13")?.id).toBe("lang");
      expect(phaseAt(both, "2026-12-14")?.id).toBe("kurz");
      expect(phaseAt(both, "2026-12-27")?.id).toBe("kurz");
      expect(phaseAt(both, "2026-12-28")?.id).toBe("lang");
    }
    // the same first day: the shorter one
    const same = [phase({ id: "lang", start: "2026-12-01", end: "2027-01-31" }), phase({ id: "kurz", start: "2026-12-01", end: "2026-12-07" })];
    expect(phaseAt(same, "2026-12-03")?.id).toBe("kurz");
    expect(phaseAt(same, "2026-12-08")?.id).toBe("lang");
  });

  it("is nothing outside every phase", () => {
    expect(phaseAt(list, "2026-11-30")).toBeNull();
    expect(phaseAt(list, "2027-02-01")).toBeNull();
    expect(phaseAt([], NOW)).toBeNull();
  });
});

describe("weekTarget", () => {
  it("is the weekly hours of the phase the week's Thursday falls into, in minutes", () => {
    expect(weekTarget(doc({ phases: [phase({ weeklyHours: 13 })] }), MONDAY)).toBe(780);
    expect(weekTarget(doc({ phases: [phase({ weeklyHours: 12.5 })] }), MONDAY)).toBe(750);
  });

  it("decides by Thursday where a phase starts or ends inside the week", () => {
    // ends on Wednesday: the week is no longer its week
    expect(weekTarget(doc({ phases: [phase({ end: "2026-12-23", weeklyHours: 13 })] }), MONDAY)).toBeNull();
    // ends on Thursday: still its week
    expect(weekTarget(doc({ phases: [phase({ end: "2026-12-24", weeklyHours: 13 })] }), MONDAY)).toBe(780);
    // starts on Thursday: already its week
    expect(weekTarget(doc({ phases: [phase({ start: "2026-12-24", weeklyHours: 8 })] }), MONDAY)).toBe(480);
    // starts on Friday: not yet
    expect(weekTarget(doc({ phases: [phase({ start: "2026-12-25", weeklyHours: 8 })] }), MONDAY)).toBeNull();
    // one phase hands over to the next on Thursday
    const handover = doc({ phases: [phase({ id: "a", end: "2026-12-23", weeklyHours: 13 }), phase({ id: "b", start: "2026-12-24", end: "2027-01-31", weeklyHours: 6 })] });
    expect(weekTarget(handover, MONDAY)).toBe(360);
    expect(weekTarget(handover, addDays(MONDAY, -7))).toBe(780);
  });

  it("falls back to the usual week from the profile", () => {
    const usual = { profile: { weeklyHours: 2.5, updatedAt: 1 } };
    expect(weekTarget(doc(usual), MONDAY)).toBe(150);
    // a phase elsewhere in the year
    expect(weekTarget(doc({ ...usual, phases: [phase({ start: "2027-03-01", end: "2027-03-31", weeklyHours: 10 })] }), MONDAY)).toBe(150);
    // a phase without hours of its own
    expect(weekTarget(doc({ ...usual, phases: [phase()] }), MONDAY)).toBe(150);
    // the phase wins where it has hours
    expect(weekTarget(doc({ ...usual, phases: [phase({ weeklyHours: 9 })] }), MONDAY)).toBe(540);
  });

  it("is nothing where neither a phase nor the profile says how much", () => {
    expect(weekTarget(doc(), MONDAY)).toBeNull();
    expect(weekTarget(doc({ phases: [phase()] }), MONDAY)).toBeNull();
  });

  it("ignores a removed phase", () => {
    expect(weekTarget(doc({ phases: [phase({ weeklyHours: 13, deleted: true })] }), MONDAY)).toBeNull();
  });

  it("works across a year end", () => {
    const d = doc({ phases: [phase({ start: "2026-12-31", end: "2027-01-10", weeklyHours: 7 })] });
    expect(weekTarget(d, "2026-12-28")).toBe(420);
    expect(weekTarget(d, "2026-12-21")).toBeNull();
  });
});

// ---------- sumWeek ----------

describe("sumWeek", () => {
  const week = [
    entry({ key: "mo-done", day: "2026-12-21", status: "erledigt", plannedMin: 45, doneMin: 60, load: 60, category: "wasser" }),
    entry({ key: "mo-open", day: "2026-12-21", status: "offen", plannedMin: 30 }),
    entry({ key: "di-plan", day: "2026-12-22", status: "geplant", plannedMin: 90 }),
    entry({ key: "mi-plan", day: "2026-12-23", status: "geplant", plannedMin: 45 }),
    entry({ key: "do-out", day: "2026-12-24", status: "ausgefallen", plannedMin: 60 }),
    entry({ key: "fr-done", day: "2026-12-25", status: "erledigt", plannedMin: null, doneMin: 40, load: 33.3, category: "kraft" }),
    entry({ key: "so-done", day: "2026-12-27", status: "erledigt", plannedMin: null, doneMin: null, load: null, category: "ausdauer" }),
    // outside the week
    entry({ key: "vorher", day: "2026-12-20", status: "erledigt", doneMin: 500, load: 500 }),
    entry({ key: "nachher", day: "2026-12-28", status: "geplant", plannedMin: 500 }),
  ];
  const sum = sumWeek(MONDAY, byDay(week), NOW);

  it("adds up what was done, by category", () => {
    expect(sum.monday).toBe(MONDAY);
    expect(sum.doneMin).toBe(100);
    expect(sum.done).toEqual({ wasser: 60, kraft: 40, ausdauer: 0, anderes: 0 });
    expect(sumCategories(sum.done)).toBe(sum.doneMin);
    expect(sum.sessions).toBe(3);
    expect(sum.load).toBeCloseTo(93.3, 5);
  });

  it("counts as still open what is planned for today or later, not what was missed", () => {
    expect(sum.openMin).toBe(135);
  });

  it("counts the plan of the week: done entries with their plan (or what was done), crossed out ones not", () => {
    expect(sum.plannedMin).toBe(45 + 30 + 90 + 45 + 40);
  });

  it("is all zero for a week without entries", () => {
    expect(sumWeek("2027-03-01", byDay(week), NOW)).toEqual({ monday: "2027-03-01", done: { wasser: 0, kraft: 0, ausdauer: 0, anderes: 0 }, doneMin: 0, openMin: 0, plannedMin: 0, sessions: 0, load: 0 });
  });

  it("no longer counts a plan as open once its day is over", () => {
    const later = sumWeek(MONDAY, byDay(week), "2026-12-23");
    expect(later.openMin).toBe(45);
    const nextWeek = sumWeek(MONDAY, byDay(week), "2026-12-29");
    expect(nextWeek.openMin).toBe(0);
    expect(nextWeek.doneMin).toBe(100);
  });

  it("sums the entries of a real document", () => {
    const d = doc({
      sessions: [
        session({ id: "a", day: "2026-12-21", status: "erledigt", plannedMin: 60, doneMin: 70, rpe: 5, sport: "slalom-ww" }),
        session({ id: "b", day: "2026-12-22", status: "geplant", plannedMin: 45, sport: "kraft" }),
        session({ id: "c", day: "2026-12-21", status: "geplant", plannedMin: 30, sport: "laufen" }),
      ],
    });
    const e = ext({ planned: [planned({ day: "2026-12-26", minutes: 120 })], done: [done({ day: "2026-12-21", minutes: 25, sportName: "Running", load: 20 })] });
    const s = sumWeek(MONDAY, byDay(buildEntries(d, e, NOW)), NOW);
    expect(s).toMatchObject({ doneMin: 95, openMin: 165, plannedMin: 60 + 45 + 30 + 120 + 25, sessions: 2, load: 90 });
    expect(s.done).toEqual({ wasser: 70, kraft: 0, ausdauer: 25, anderes: 0 });
  });
});

// ---------- loadCurve ----------

describe("loadCurve", () => {
  const TO: Day = "2026-12-22";
  const daily = (load: number, days: number, to: Day = TO): Entry[] => Array.from({ length: days }, (_, i) => entry({ key: `s:${i}`, day: addDays(to, -i), status: "erledigt", doneMin: 60, load }));

  it("gives one point per day from the first to the last day, both included", () => {
    const curve = loadCurve([], "2026-12-01", TO);
    expect(curve).toHaveLength(22);
    expect(curve[0].day).toBe("2026-12-01");
    expect(curve[curve.length - 1].day).toBe(TO);
    curve.forEach((p, i) => expect(p.day).toBe(addDays("2026-12-01", i)));
    expect(loadCurve([], TO, TO)).toHaveLength(1);
  });

  it("gives one point per day across clock changes and a year end", () => {
    const curve = loadCurve([], "2026-03-01", "2027-03-01");
    expect(curve).toHaveLength(366);
    expect(new Set(curve.map((p) => p.day)).size).toBe(366);
    curve.forEach((p, i) => expect(daysBetween("2026-03-01", p.day)).toBe(i));
  });

  it("is flat zero without training", () => {
    for (const p of loadCurve([], "2026-11-01", TO)) expect(p).toMatchObject({ load: 0, fitness: 0, fatigue: 0, form: 0 });
  });

  it("with the same load every day, fitness and fatigue settle at that load and form at zero", () => {
    const curve = loadCurve(daily(100, 900), "2026-11-01", TO, 800);
    const last = curve[curve.length - 1];
    expect(last.load).toBe(100);
    expect(last.fitness).toBeCloseTo(100, 4);
    expect(last.fatigue).toBeCloseTo(100, 4);
    expect(last.form).toBeCloseTo(0, 4);
  });

  it("rises towards a new load without overshooting, fatigue faster than fitness", () => {
    const start = addDays(TO, -59);
    const curve = loadCurve(daily(80, 60), start, TO, 0);
    expect(curve[0]).toMatchObject({ load: 80, form: 0 });
    expect(curve[0].fitness).toBeCloseTo(80 / 42, 10);
    expect(curve[0].fatigue).toBeCloseTo(80 / 7, 10);
    for (let i = 1; i < curve.length; i++) {
      expect(curve[i].fitness).toBeGreaterThan(curve[i - 1].fitness);
      expect(curve[i].fatigue).toBeGreaterThan(curve[i - 1].fatigue);
      expect(curve[i].fitness).toBeLessThan(80);
      expect(curve[i].fatigue).toBeLessThan(80);
      expect(curve[i].fatigue).toBeGreaterThan(curve[i].fitness);
      expect(curve[i].form).toBeLessThan(0);
    }
    // the closed form of an average that moves by 1/42 and 1/7 a day
    const n = curve.length;
    expect(curve[n - 1].fitness).toBeCloseTo(80 * (1 - (41 / 42) ** n), 8);
    expect(curve[n - 1].fatigue).toBeCloseTo(80 * (1 - (6 / 7) ** n), 8);
  });

  it("form is yesterday's fitness minus yesterday's fatigue", () => {
    const entries = [...daily(90, 20, addDays(TO, -30)), ...daily(40, 10, addDays(TO, -3)), entry({ day: TO, status: "erledigt", load: 250 })];
    const curve = loadCurve(entries, addDays(TO, -40), TO);
    for (let i = 1; i < curve.length; i++) expect(curve[i].form).toBeCloseTo(curve[i - 1].fitness - curve[i - 1].fatigue, 10);
    // today's training does not move today's form
    const without = loadCurve(entries.slice(0, -1), addDays(TO, -40), TO);
    expect(curve[curve.length - 1].form).toBeCloseTo(without[without.length - 1].form, 10);
    expect(curve[curve.length - 1].fatigue).toBeGreaterThan(without[without.length - 1].fatigue);
  });

  it("one hard day: fatigue jumps and fades within days, fitness lingers for weeks", () => {
    const day = addDays(TO, -30);
    const curve = loadCurve([entry({ day, status: "erledigt", load: 420 })], day, TO, 0);
    expect(curve[0]).toMatchObject({ load: 420, form: 0 });
    expect(curve[0].fitness).toBeCloseTo(10, 10);
    expect(curve[0].fatigue).toBeCloseTo(60, 10);
    expect(curve[1].form).toBeCloseTo(-50, 10);
    expect(curve[7].fatigue).toBeCloseTo(60 * (6 / 7) ** 7, 10);
    expect(curve[7].fitness).toBeCloseTo(10 * (41 / 42) ** 7, 10);
    // form turns positive once fatigue has dropped below fitness
    const turn = curve.findIndex((p, i) => i > 0 && p.form > 0);
    expect(turn).toBeGreaterThan(7);
    expect(turn).toBeLessThan(20);
    for (let i = turn; i < curve.length; i++) expect(curve[i].form).toBeGreaterThan(0);
  });

  it("adds up several trainings of a day and counts only what is done and has a load", () => {
    const entries = [
      entry({ key: "a", day: TO, status: "erledigt", load: 40 }),
      entry({ key: "b", day: TO, status: "erledigt", load: 25.5 }),
      entry({ key: "c", day: TO, status: "geplant", load: 300 }),
      entry({ key: "d", day: TO, status: "ausgefallen", load: 300 }),
      entry({ key: "e", day: TO, status: "offen", load: 300 }),
      entry({ key: "f", day: TO, status: "erledigt", load: null }),
    ];
    const curve = loadCurve(entries, TO, TO);
    expect(curve[0].load).toBe(65.5);
  });

  it("starts the averages before the first shown day, so that day already carries the weeks before it", () => {
    const from = addDays(TO, -10);
    const entries = daily(100, 60);
    const curve = loadCurve(entries, from, TO);
    expect(curve[0].fitness).toBeGreaterThan(50);
    expect(curve[0].form).not.toBe(0);
    // the same days, started one day earlier, read the same
    const earlier = loadCurve(entries, addDays(from, -1), TO, 83);
    expect(earlier.slice(1)).toEqual(curve);
    // without a warm-up the first day starts from nothing
    expect(loadCurve(entries, from, TO, 0)[0]).toMatchObject({ form: 0 });
  });

  it("with a fixed warm-up, ignores what lies before it and after the last day", () => {
    const from = addDays(TO, -10);
    const entries = [entry({ day: addDays(from, -85), status: "erledigt", load: 9999 }), entry({ day: addDays(TO, 1), status: "erledigt", load: 9999 })];
    for (const p of loadCurve(entries, from, TO, 84)) expect(p).toMatchObject({ load: 0, fitness: 0, fatigue: 0 });
    expect(loadCurve([entry({ day: addDays(from, -84), status: "erledigt", load: 420 })], from, TO, 84)[0].fitness).toBeGreaterThan(0);
  });

  it("without one, starts at the first training and ignores what comes after the last day", () => {
    const from = addDays(TO, -10);
    expect(loadCurve([entry({ day: addDays(from, -200), status: "erledigt", load: 420 })], from, TO)[0].fitness).toBeGreaterThan(0);
    for (const p of loadCurve([entry({ day: addDays(TO, 1), status: "erledigt", load: 9999 })], from, TO)) expect(p).toMatchObject({ load: 0, fitness: 0, fatigue: 0 });
  });

  // The Form screen shows 6 weeks, 3 months or a year: "today" must not change with the choice.
  it("reads the same for today whatever range is shown", () => {
    const entries = daily(100, 500);
    const sixWeeks = loadCurve(entries, addDays(TO, -41), TO);
    const oneYear = loadCurve(entries, addDays(TO, -363), TO);
    expect(sixWeeks[sixWeeks.length - 1]).toEqual(oneYear[oneYear.length - 1]);
  });
});

describe("formWord", () => {
  it("names the form at its thresholds", () => {
    expect(formWord(30).word).toBe("Sehr frisch");
    expect(formWord(15.1).word).toBe("Sehr frisch");
    expect(formWord(15).word).toBe("Frisch");
    expect(formWord(3.1).word).toBe("Frisch");
    expect(formWord(3).word).toBe("Im Gleichgewicht");
    expect(formWord(0).word).toBe("Im Gleichgewicht");
    expect(formWord(-10).word).toBe("Im Gleichgewicht");
    expect(formWord(-10.1).word).toBe("Im Aufbau");
    expect(formWord(-25).word).toBe("Im Aufbau");
    expect(formWord(-25.1).word).toBe("Stark ermüdet");
    expect(formWord(-80)).toMatchObject({ word: "Stark ermüdet", tone: "bad" });
    for (const v of [30, 10, 0, -15, -40]) expect(formWord(v).hint.length, String(v)).toBeGreaterThan(10);
  });
});

// ---------- weekStreak ----------

describe("weekStreak", () => {
  /** `count` done trainings in the week that starts `weeksAgo` weeks before this one */
  const weekOf = (weeksAgo: number, count: number, status: Entry["status"] = "erledigt"): Entry[] =>
    Array.from({ length: count }, (_, i) => entry({ key: `s:${weeksAgo}-${i}-${status}`, day: addDays(weekStart(NOW), -7 * weeksAgo + (i % 7)), status }));
  const streak = (entries: Entry[], now: Day = NOW, min?: number) => weekStreak(byDay(entries), now, min).weeks;

  it("is zero without training", () => {
    expect(streak([])).toBe(0);
    expect(streak(weekOf(1, 2))).toBe(0);
  });

  it("counts the complete weeks before this one that reach three trainings", () => {
    expect(streak([...weekOf(1, 3)])).toBe(1);
    expect(streak([...weekOf(1, 3), ...weekOf(2, 5), ...weekOf(3, 4)])).toBe(3);
  });

  it("adds this week once it has three, and does not break while it has fewer", () => {
    const before = [...weekOf(1, 3), ...weekOf(2, 3)];
    expect(streak([...weekOf(0, 1), ...before])).toBe(2);
    expect(streak([...weekOf(0, 2), ...before])).toBe(2);
    expect(streak([...weekOf(0, 3), ...before])).toBe(3);
    expect(streak(weekOf(0, 3))).toBe(1);
  });

  it("stops at the first week that falls short", () => {
    expect(streak([...weekOf(1, 3), ...weekOf(2, 2), ...weekOf(3, 6), ...weekOf(4, 6)])).toBe(1);
    expect(streak([...weekOf(0, 4), ...weekOf(2, 4)])).toBe(1);
    expect(streak([...weekOf(2, 4), ...weekOf(3, 4)])).toBe(0);
  });

  it("counts only what is done", () => {
    expect(streak([...weekOf(1, 2), ...weekOf(1, 3, "geplant"), ...weekOf(1, 3, "ausgefallen"), ...weekOf(1, 3, "offen")])).toBe(0);
  });

  it("takes another threshold", () => {
    const entries = [...weekOf(1, 2), ...weekOf(2, 2), ...weekOf(3, 1)];
    expect(streak(entries, NOW, 2)).toBe(2);
    expect(streak(entries, NOW, 1)).toBe(3);
    expect(streak(entries, NOW, 3)).toBe(0);
  });

  it("is the same on every day of the week, and runs across a year end", () => {
    const entries = [...weekOf(1, 3), ...weekOf(2, 3), ...weekOf(3, 3)];
    for (let i = 0; i < 7; i++) expect(streak(entries, addDays(weekStart(NOW), i)), `day ${i}`).toBe(3);
    // three weeks later (the week of 11 January 2027): the weeks in between are empty
    expect(streak(entries, "2027-01-12")).toBe(0);
    const overNewYear = ["2026-12-21", "2026-12-23", "2026-12-27", "2026-12-28", "2026-12-31", "2027-01-03", "2027-01-04", "2027-01-06", "2027-01-08"].map((day, i) => entry({ key: `s:${i}`, day, status: "erledigt" }));
    expect(streak(overNewYear, "2027-01-13")).toBe(3);
  });

  it("counts a long run of weeks", () => {
    const entries = Array.from({ length: 80 }, (_, w) => weekOf(w + 1, 3)).flat();
    expect(streak(entries)).toBe(80);
  });
});
