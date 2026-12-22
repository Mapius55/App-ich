// Linie: rows of the account's tables → what the screens show. The planned entries are calendar rows the
// server writes (plannedToEvent); the round trips below build them with the server's own code, so a change
// of its notes format shows up here.
import { describe, expect, it } from "vitest";
import { mapDoneRow, mapPlannedRow, mapRecoveryRow, parsePlannedNotes } from "../src/sport/lib/extMap";
import { type NolioPlannedEvent, type NolioRealEvent, parseRealEvent, plannedToEvent, sportIndex, volumeLabel } from "../supabase/functions/_shared/nolio";

// fixtures shaped like the Nolio v2 schemas (made-up ids, no real data)
const TZ = "Europe/Zurich";
const KAYAK = "spt_K4yakSl4l0mXq";
const GYM = "spt_Mu5cu1ati0nZz";
const sports = sportIndex([
  { id: KAYAK, name: "Canoë-kayak", slug: "canoe-kayak" },
  { id: GYM, name: "Musculation", slug: "musculation" },
]);
const training = { tz: TZ, sports, goals: [], kind: "training" as const };
const competition = { ...training, kind: "competition" as const };

/** The row as the sync stores it and PostgREST hands it out again. */
function stored(p: NolioPlannedEvent, opts: typeof training | typeof competition) {
  const e = plannedToEvent(p, opts)!;
  expect(e, "plannedToEvent").not.toBeNull();
  const { reminder_minutes: _r, goal_id: _g, ...row } = e;
  return { ...row, source: "nolio", starts_at: row.starts_at.replace(".000Z", "+00:00"), ends_at: row.ends_at?.replace(".000Z", "+00:00") ?? null };
}

const water: NolioPlannedEvent = {
  id: "ptrn_9aK2xQ7bLm4Fw",
  name: "Technik Kanal",
  date_start: "2026-12-23",
  time: null,
  moment: "afternoon",
  sport: KAYAK,
  description: "  6x Torkombination oben, volle Pause.\n\nDanach 20' locker ausfahren.  ",
  duration: { value: 3600, unit: "s" },
  total_duration: { value: 5400, unit: "s" },
  distance: { value: 12, unit: "km" },
  total_distance: null,
};

// ---------- the coach's plan: round trips through the server's format ----------

describe("mapPlannedRow reads back what plannedToEvent wrote", () => {
  it("a training with a part of the day, duration, distance and the coach's text", () => {
    const row = stored(water, training);
    expect(row).toMatchObject({ all_day: true, kind: "block", notes: "Tageszeit: nachmittags\nGeplant: 1 Std 30 · 12 km\n\n6x Torkombination oben, volle Pause.\n\nDanach 20' locker ausfahren." });
    expect(mapPlannedRow(row)).toEqual({
      id: "ptrn_9aK2xQ7bLm4Fw",
      kind: "training",
      day: "2026-12-23",
      time: null,
      moment: "nachmittag",
      title: "Technik Kanal",
      minutes: 90,
      distanceKm: 12,
      description: "6x Torkombination oben, volle Pause.\n\nDanach 20' locker ausfahren.",
      location: null,
      priority: null,
      meta: [],
    });
  });

  it("a training at a time: day and time in the plan's zone, winter and summer", () => {
    const winter = stored({ ...water, time: "18:15", moment: null }, training);
    expect(winter).toMatchObject({ all_day: false, starts_at: "2026-12-23T17:15:00+00:00", ends_at: "2026-12-23T18:45:00+00:00" });
    expect(mapPlannedRow(winter)).toMatchObject({ kind: "training", day: "2026-12-23", time: "18:15", moment: null, minutes: 90, distanceKm: 12, description: "6x Torkombination oben, volle Pause.\n\nDanach 20' locker ausfahren." });

    const summer = stored({ ...water, id: "ptrn_summer", date_start: "2027-07-01", time: "06:30", moment: null, description: null, total_duration: { value: 2700, unit: "s" }, distance: null }, training);
    expect(summer.starts_at).toBe("2027-07-01T04:30:00+00:00");
    expect(mapPlannedRow(summer)).toMatchObject({ id: "ptrn_summer", day: "2027-07-01", time: "06:30", minutes: 45, distanceKm: null, description: null });

    // late in the evening it is already the next day in UTC terms the other way round: 00:10 local
    const night = stored({ ...water, id: "ptrn_night", date_start: "2027-07-02", time: "00:10", moment: null }, training);
    expect(night.starts_at).toBe("2027-07-01T22:10:00+00:00");
    expect(mapPlannedRow(night)).toMatchObject({ day: "2027-07-02", time: "00:10" });
  });

  it("a race: all-day, with its level, start time, place and the event's name", () => {
    const race: NolioPlannedEvent = {
      id: "pcmp_9aK2xQ7bLm4Fw",
      name: "SM Slalom",
      date_start: "2027-06-12",
      time: "09:30",
      moment: null,
      sport: KAYAK,
      description: "Qualifikation am Samstag, Final am Sonntag.",
      duration: null,
      distance: null,
      event: "Schweizermeisterschaft Kanuslalom",
      location: "Hüningen",
      goal_type: "a",
    };
    const row = stored(race, competition);
    expect(row).toMatchObject({ all_day: true, kind: "termin", notes: "Schweizermeisterschaft Kanuslalom\nA-Wettkampf (Hauptziel)\nStart: 09:30\n\nQualifikation am Samstag, Final am Sonntag." });
    expect(mapPlannedRow(row)).toEqual({
      id: "pcmp_9aK2xQ7bLm4Fw",
      kind: "competition",
      day: "2027-06-12",
      time: "09:30",
      moment: null,
      title: "SM Slalom",
      minutes: null,
      distanceKm: null,
      description: "Qualifikation am Samstag, Final am Sonntag.",
      location: "Hüningen",
      priority: "A",
      meta: ["Schweizermeisterschaft Kanuslalom", "A-Wettkampf (Hauptziel)", "Start: 09:30"],
    });

    // a secondary race in the morning, a distance, no text of the coach
    const b = stored({ ...race, id: "pcmp_b", name: null, time: null, moment: "morning", goal_type: "b", description: "", distance: { value: 42.195, unit: "km" }, location: null }, competition);
    expect(b.notes).toBe("B-Wettkampf\nTageszeit: morgens\nGeplant: 42,2 km");
    expect(mapPlannedRow(b)).toMatchObject({ kind: "competition", title: "Schweizermeisterschaft Kanuslalom", time: null, moment: "morgen", distanceKm: 42.2, minutes: null, description: null, location: null, priority: "B", meta: ["B-Wettkampf"] });

    // nothing but the event's name and the coach's text: no header, all of it is the description
    const plain = stored({ ...race, id: "pcmp_c", time: null, goal_type: null, description: "Nur zum Spass." }, competition);
    expect(plain.notes).toBe("Schweizermeisterschaft Kanuslalom\n\nNur zum Spass.");
    expect(mapPlannedRow(plain)).toMatchObject({ kind: "competition", time: null, priority: null, meta: [], description: "Schweizermeisterschaft Kanuslalom\n\nNur zum Spass." });
  });

  it("every combination of part of the day, duration, distance and text", () => {
    const moments = [null, "morning", "noon", "afternoon", "evening"] as const;
    const words = { morning: "morgen", noon: "mittag", afternoon: "nachmittag", evening: "abend" } as const;
    const durations = [null, 45, 600, 2700, 3600, 3900, 5400, 7200, 36000];
    const distances = [null, 0.5, 8, 12.34, 21.0975, 180];
    const texts = [null, "Locker.", "Erster Absatz.\n\nZweiter Absatz:\n- eins\n- zwei", "Tageszeit egal, Hauptsache locker", "3 km einfahren, dann 5x 1 km"];
    let n = 0;
    for (const moment of moments) {
      for (const secs of durations) {
        for (const km of distances) {
          for (const description of texts) {
            for (const time of [null, "07:05"]) {
              const p: NolioPlannedEvent = { id: `ptrn_${n++}`, name: "Einheit", date_start: "2027-03-28", time, moment: time ? null : moment, sport: GYM, description, total_duration: secs === null ? null : { value: secs, unit: "s" }, distance: km === null ? null : { value: km, unit: "km" } };
              const got = mapPlannedRow(stored(p, training))!;
              const label = volumeLabel(secs, km);
              expect(got, `${p.id} ${JSON.stringify(p)}`).toMatchObject({
                day: "2027-03-28", // the day the clocks change
                time,
                moment: time || !moment ? null : words[moment],
                // under a minute the server writes no duration; with a time the row's end still says it
                minutes: secs === null ? null : secs >= 60 ? Math.round(secs / 60) : time ? 1 : null,
                distanceKm: km === null ? null : Math.round(km * 10) / 10,
                description,
                priority: null,
                meta: [],
              });
              // and the label really was in the notes whenever there was one
              if (label) expect(stored(p, training).notes).toContain(`Geplant: ${label}`);
            }
          }
        }
      }
    }
    expect(n).toBe(5 * 9 * 6 * 5 * 2);
  });

  it("keeps a text the server cut at 2000 characters", () => {
    const row = stored({ ...water, description: "Sehr lang. ".repeat(400) }, training);
    expect(row.notes).toHaveLength(2000);
    const got = mapPlannedRow(row)!;
    expect(got).toMatchObject({ moment: "nachmittag", minutes: 90, distanceKm: 12 });
    expect(got.description!.startsWith("Sehr lang. Sehr lang.")).toBe(true);
    expect(got.description!.endsWith("…")).toBe(true);
  });
});

// ---------- the notes on their own ----------

describe("parsePlannedNotes", () => {
  const none = { moment: null, minutes: null, distanceKm: null, description: null, meta: [], priority: null, start: null };

  it("nothing in, nothing out", () => {
    for (const v of [null, undefined, "", "   \n  "]) expect(parsePlannedNotes(v)).toEqual(none);
  });

  it("reads the header lines the server writes", () => {
    expect(parsePlannedNotes("Tageszeit: morgens")).toEqual({ ...none, moment: "morgen" });
    expect(parsePlannedNotes("Tageszeit: mittags")).toEqual({ ...none, moment: "mittag" });
    expect(parsePlannedNotes("Tageszeit: abends\nGeplant: 45 Min")).toEqual({ ...none, moment: "abend", minutes: 45 });
    expect(parsePlannedNotes("Geplant: 1 Std")).toEqual({ ...none, minutes: 60 });
    expect(parsePlannedNotes("Geplant: 1 Std 5")).toEqual({ ...none, minutes: 65 });
    expect(parsePlannedNotes("Geplant: 2 Std 30 · 21,1 km")).toEqual({ ...none, minutes: 150, distanceKm: 21.1 });
    expect(parsePlannedNotes("Geplant: 8 km")).toEqual({ ...none, distanceKm: 8 });
    expect(parsePlannedNotes("Geplant: 10 Std\n\nLange Tour")).toEqual({ ...none, minutes: 600, description: "Lange Tour" });
    expect(parsePlannedNotes("A-Wettkampf (Hauptziel)\nStart: 09:30")).toEqual({ ...none, priority: "A", start: "09:30", meta: ["A-Wettkampf (Hauptziel)", "Start: 09:30"] });
    expect(parsePlannedNotes("B-Wettkampf\n\nZum Formtest")).toEqual({ ...none, priority: "B", meta: ["B-Wettkampf"], description: "Zum Formtest" });
    // Windows line ends
    expect(parsePlannedNotes("Tageszeit: nachmittags\r\nGeplant: 30 Min\r\n\r\nLocker\r\nbleiben")).toEqual({ ...none, moment: "nachmittag", minutes: 30, description: "Locker\nbleiben" });
  });

  it("notes without a header are the description, untouched", () => {
    for (const text of ["Locker paddeln", "Locker paddeln\nGeplant: 1 Std", "Erster Absatz\n\nTageszeit: abends", "Tageszeit: nachts", "Geplant: nach Gefühl", "Geplant: 1 Std 30 · viel", "Start: 9 Uhr", "Start 09:30"]) {
      expect(parsePlannedNotes(text), text).toEqual({ ...none, description: text });
    }
  });

  it("a race's first line above its header is the event's name", () => {
    const notes = "City Marathon\nA-Wettkampf (Hauptziel)\nStart: 09:00\nGeplant: 42,2 km\n\nGoal race of the season.";
    const want = { ...none, priority: "A", start: "09:00", distanceKm: 42.2, description: "Goal race of the season.", meta: ["City Marathon", "A-Wettkampf (Hauptziel)", "Start: 09:00"] };
    expect(parsePlannedNotes(notes)).toEqual(want);
    expect(parsePlannedNotes(notes, { competition: true })).toEqual(want);
    // only a race has a start line under its name; for anything else that is the coach's text
    const start = "Regionalrennen\nStart: 10:15";
    expect(parsePlannedNotes(start, { competition: true })).toEqual({ ...none, start: "10:15", meta: ["Regionalrennen", "Start: 10:15"] });
    expect(parsePlannedNotes(start)).toEqual({ ...none, description: start });
  });

  it("a training has no race lines: they stay in the coach's text", () => {
    expect(parsePlannedNotes("Start: 09:30\nTreffpunkt Bootshaus", { competition: false })).toEqual({ ...none, description: "Start: 09:30\nTreffpunkt Bootshaus" });
    expect(parsePlannedNotes("Geplant: 1 Std\n\nB-Wettkampf\nals Training fahren", { competition: false })).toEqual({ ...none, minutes: 60, description: "B-Wettkampf\nals Training fahren" });
  });

  it("each header line counts once: a second one is already text", () => {
    expect(parsePlannedNotes("Geplant: 1 Std\nGeplant: 2 Std")).toEqual({ ...none, minutes: 60, description: "Geplant: 2 Std" });
  });
});

// ---------- rows that are none, and other zones ----------

describe("mapPlannedRow", () => {
  const row = { external_id: "ptrn_x", title: "Kraft", kind: "block", starts_at: "2026-12-22T23:00:00+00:00", ends_at: null, all_day: true, notes: null, location: null, source: "nolio" };

  it("is null for what is no planned entry", () => {
    for (const bad of [null, undefined, "x", 3, [], {}, { ...row, external_id: null }, { ...row, external_id: "" }, { ...row, starts_at: "morgen" }, { ...row, starts_at: null }, { ...row, source: "person" }, { ...row, source: "coach" }]) {
      expect(mapPlannedRow(bad), JSON.stringify(bad)).toBeNull();
    }
  });

  it("fills in what a row may lack", () => {
    expect(mapPlannedRow(row)).toEqual({ id: "ptrn_x", kind: "training", day: "2026-12-23", time: null, moment: null, title: "Kraft", minutes: null, distanceKm: null, description: null, location: null, priority: null, meta: [] });
    const { source: _s, ...bare } = row;
    expect(mapPlannedRow({ ...bare, title: "  " })).toMatchObject({ title: "Training" });
    expect(mapPlannedRow({ ...bare, kind: undefined, external_id: "pcmp_y", title: null })).toMatchObject({ kind: "competition", title: "Wettkampf" });
    expect(mapPlannedRow({ ...row, location: "  Hüningen " })).toMatchObject({ location: "Hüningen" });
  });

  it("takes the minutes from the row's end when the notes say none", () => {
    const timed = { ...row, all_day: false, starts_at: "2026-12-23T17:00:00+00:00", ends_at: "2026-12-23T17:45:00+00:00" };
    expect(mapPlannedRow(timed)).toMatchObject({ time: "18:00", minutes: 45 });
    expect(mapPlannedRow({ ...timed, notes: "Geplant: 1 Std" })).toMatchObject({ minutes: 60 });
    expect(mapPlannedRow({ ...timed, ends_at: "2026-12-23T16:00:00+00:00" })).toMatchObject({ minutes: null });
    expect(mapPlannedRow({ ...timed, ends_at: "2026-12-29T17:00:00+00:00" })).toMatchObject({ minutes: null });
    expect(mapPlannedRow({ ...timed, ends_at: "bald" })).toMatchObject({ minutes: null });
  });

  it("reads day and time in the zone the plan was written in", () => {
    // midnight in Auckland on 23 December is 22 December, 11:00 UTC
    const nz = stored({ ...water, date_start: "2026-12-23" }, { ...training, tz: "Pacific/Auckland" });
    expect(nz.starts_at).toBe("2026-12-22T11:00:00+00:00");
    expect(mapPlannedRow(nz, "Pacific/Auckland")!.day).toBe("2026-12-23");
    const timed = stored({ ...water, time: "18:15", moment: null }, { ...training, tz: "America/New_York" });
    expect(mapPlannedRow(timed, "America/New_York")).toMatchObject({ day: "2026-12-23", time: "18:15" });
    expect(mapPlannedRow(timed)).toMatchObject({ day: "2026-12-24", time: "00:15" });
    // a zone this device does not know: Zurich
    expect(mapPlannedRow(timed, "Mars/Olympus")).toMatchObject({ day: "2026-12-24", time: "00:15" });
  });
});

// ---------- completed trainings ----------

describe("mapDoneRow", () => {
  const done: NolioRealEvent = {
    id: "trn_7hG3kLm9Qw2Xz",
    name: "Kanal Technik",
    date_start: "2026-12-20",
    hour_start: "09:30:00",
    sport: KAYAK,
    total_duration: { value: 5700, unit: "s" },
    distance: { value: 12.5, unit: "km" },
    load: { coggan: null, foster: 88.4 },
    debrief: { rpe: 7, feeling: 4 },
    source: "Garmin",
    device_name: "fenix_7",
    planned: "ptrn_9aK2xQ7bLm4Fw",
  };

  it("maps a row the sync wrote", () => {
    const row = parseRealEvent(done, { tz: TZ, sports, kind: "training" })!;
    expect(mapDoneRow({ ...row, user_id: "u1", synced_at: "2026-12-20T12:00:00+00:00" })).toEqual({
      id: "trn_7hG3kLm9Qw2Xz",
      kind: "training",
      day: "2026-12-20",
      startedAt: "2026-12-20T08:30:00.000Z",
      sportName: "Canoë-kayak",
      title: "Kanal Technik",
      minutes: 95,
      distanceKm: 12.5,
      load: 88.4,
      rpe: 7,
      feeling: 4,
      source: "garmin",
      device: "fenix_7",
      restricted: false,
      plannedId: "ptrn_9aK2xQ7bLm4Fw",
    });
    expect(mapDoneRow(parseRealEvent({ ...done, id: "cmp_1" }, { tz: TZ, sports, kind: "competition" }))).toMatchObject({ kind: "competition" });
  });

  it("takes numeric columns that arrive as text", () => {
    const row = { id: "trn_1", kind: "training", day: "2026-12-20", started_at: "2026-12-20T08:30:00+00:00", sport_name: "Canoë-kayak", minutes: "95", distance_km: "12.500", load: "88.4", rpe: "7", feeling: "4", source: "polar", device_name: null, restricted: false, raw_name: "Kanal", planned_id: null };
    expect(mapDoneRow(row)).toMatchObject({ minutes: 95, distanceKm: 12.5, load: 88.4, rpe: 7, feeling: 4, startedAt: "2026-12-20T08:30:00.000Z" });
    expect(mapDoneRow({ ...row, minutes: "viel", distance_km: "", load: "1e3", rpe: "11", feeling: 0 })).toMatchObject({ minutes: null, distanceKm: null, load: null, rpe: null, feeling: null });
    expect(mapDoneRow({ ...row, minutes: null, distance_km: -2, load: Number.NaN, started_at: "früh" })).toMatchObject({ minutes: null, distanceKm: null, load: null, startedAt: null });
    expect(mapDoneRow({ ...row, minutes: 0, distance_km: 0 })).toMatchObject({ minutes: 0, distanceKm: 0 });
  });

  it("a restricted row keeps day, sport, source and device, and no measurement", () => {
    const row = parseRealEvent({ ...done, id: "trn_strava", source: "strava" }, { tz: TZ, sports, kind: "training" })!;
    expect(row.restricted).toBe(true);
    const stub = { id: "trn_strava", kind: "training", day: "2026-12-20", startedAt: null, sportName: "Canoë-kayak", title: null, minutes: null, distanceKm: null, load: null, rpe: null, feeling: null, source: "strava", device: null, restricted: true, plannedId: null };
    expect(mapDoneRow(row)).toEqual(stub);
    // whatever a restricted row carries, nothing of it gets through
    expect(mapDoneRow({ ...row, minutes: 95, distance_km: "12.5", load: 80, rpe: 7, feeling: 4, raw_name: "Geheim", started_at: "2026-12-20T08:30:00+00:00", planned_id: "ptrn_1", device_name: "watch" })).toEqual({ ...stub, device: "watch" });
    // the connector alone says it too
    expect(mapDoneRow({ id: "trn_w", day: "2026-12-21", source: "WHOOP", minutes: 30, restricted: false })).toMatchObject({ restricted: true, minutes: null, source: "whoop" });
  });

  it("is null for what is no training", () => {
    for (const bad of [null, "x", [], {}, { id: "trn_1" }, { id: "trn_1", day: "20.12.2026" }, { id: "trn_1", day: "2026-13-01" }, { id: 5, day: "2026-12-20" }, { id: "", day: "2026-12-20" }]) {
      expect(mapDoneRow(bad), JSON.stringify(bad)).toBeNull();
    }
    expect(mapDoneRow({ id: "cmp_9", day: "2026-12-20" })).toMatchObject({ kind: "competition", sportName: null, source: null, restricted: false });
  });
});

// ---------- recovery ----------

describe("mapRecoveryRow", () => {
  it("maps a whoop_days row, numbers also as text", () => {
    const row = { user_id: "u1", provider: "whoop", day: "2026-12-21", recovery_score: 71, hrv_ms: "64.5", resting_hr: 48, sleep_minutes: 452, sleep_performance: 88, day_strain: "12.4", workout_count: 1, workout_minutes: 60 };
    expect(mapRecoveryRow(row)).toEqual({ day: "2026-12-21", recovery: 71, hrvMs: 64.5, restingHr: 48, sleepMin: 452, strain: 12.4 });
  });

  it("a day without values is a day with nulls; a value out of range is none", () => {
    expect(mapRecoveryRow({ day: "2026-12-21", recovery_score: null })).toEqual({ day: "2026-12-21", recovery: null, hrvMs: null, restingHr: null, sleepMin: null, strain: null });
    expect(mapRecoveryRow({ day: "2026-12-21", recovery_score: 140, hrv_ms: -1, resting_hr: 5, sleep_minutes: 2000, day_strain: 30 })).toEqual({ day: "2026-12-21", recovery: null, hrvMs: null, restingHr: null, sleepMin: null, strain: null });
  });

  it("is null without a day", () => {
    for (const bad of [null, 1, {}, { day: "gestern" }, { day: 20261221 }]) expect(mapRecoveryRow(bad)).toBeNull();
  });
});
