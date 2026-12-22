// An invented season for trying the app without an account. Nothing here is anyone's real training:
// names, results and numbers are made up, the same every time (seeded).
import { addDays, toDate, weekStart, weekdayIndex } from "./dates";
import { estimateLoad } from "./metrics";
import type { Camp, Day, ExtData, ExtDone, ExtPlanned, ExtRecovery, Moment, Phase, PhaseKind, Priority, Race, SportDoc } from "./types";

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** the season a day belongs to: it starts in November and is named after the year it ends in */
export const seasonYear = (now: Day): number => {
  const d = toDate(now);
  return d.getMonth() >= 10 ? d.getFullYear() + 1 : d.getFullYear();
};

/** every invented entry carries this time: anything newer was made by the person */
export const DEMO_STAMP = 1;
const STAMP = DEMO_STAMP;
const saturday = (day: Day): Day => addDays(weekStart(day), 5);

export function demoDoc(now: Day): SportDoc {
  const y = seasonYear(now);
  const p = y - 1;

  const plan: [Day, PhaseKind, string, number, string][] = [
    [`${p}-11-02`, "grundlage", "Grundlage I", 13, "Lange, ruhige Einheiten auf dem Flachwasser. Maximalkraft."],
    [`${p}-12-21`, "erholung", "Festtage", 6, "Kopf lüften, locker bleiben."],
    [`${y}-01-04`, "grundlage", "Grundlage II", 14, "Kraftausdauer, Technik im Flachwasser, Langlauf."],
    [`${y}-02-15`, "aufbau", "Aufbau", 12, "Tortechnik im Wildwasser, Schnelligkeitsausdauer."],
    [`${y}-03-29`, "spezifisch", "Spezifisch", 10, "Wettkampfläufe, Videoanalyse, Starts."],
    [`${y}-05-03`, "wettkampf", "Frühjahrsrennen", 8.5, "Rennen fahren, dazwischen frisch bleiben."],
    [`${y}-06-21`, "tapering", "Tapering", 6, "Umfang runter, Spritzigkeit halten."],
    [`${y}-07-05`, "erholung", "Zwischensaison", 4, "Zwei Wochen ohne Plan."],
    [`${y}-07-19`, "wettkampf", "Spätsaison", 9, "Zweiter Formaufbau, Kajak Cross."],
    [`${y}-09-20`, "erholung", "Übergang", 5, "Anderes ausprobieren, Saison auswerten."],
  ];
  const starts = plan.map(([d]) => weekStart(d));
  const phases: Phase[] = plan.map(([, kind, title, weeklyHours, focus], i) => ({
    id: `demo-phase-${i}`,
    updatedAt: STAMP,
    title,
    kind,
    start: starts[i],
    end: addDays(i + 1 < starts.length ? starts[i + 1] : weekStart(`${y}-11-02`), -1),
    weeklyHours,
    focus,
  }));

  const list: [Day, number, string, Priority, string, string?][] = [
    [`${p}-10-10`, 1, "Herbstslalom", "B", "K1"],
    [`${y}-03-20`, 1, "Frühjahrsslalom", "C", "K1", "Saisonstart ohne Druck"],
    [`${y}-04-17`, 1, "Swiss Cup 1", "B", "K1", "Zwei saubere Läufe"],
    [`${y}-05-08`, 2, "Selektionsrennen", "A", "K1", "Unter die ersten drei"],
    [`${y}-05-29`, 1, "Swiss Cup 2", "B", "K1"],
    [`${y}-06-12`, 2, "Internationaler Slalom", "B", "K1", "Halbfinal"],
    [`${y}-07-03`, 2, "Schweizermeisterschaft", "A", "K1", "Podest"],
    [`${y}-08-14`, 1, "Kajak Cross Open", "C", "Kajak Cross"],
    [`${y}-09-11`, 1, "Swiss Cup Final", "B", "K1"],
  ];
  const races: Race[] = list.map(([d, days, title, priority, discipline, goal], i) => {
    const day = saturday(d);
    const race: Race = { id: `demo-race-${i}`, updatedAt: STAMP, title, day, priority, discipline };
    if (days > 1) race.endDay = addDays(day, days - 1);
    if (goal) race.goal = goal;
    if (i === 0)
      race.result = {
        rank: 4,
        runs: [
          { time: 96.84, penalties: 2 },
          { time: 94.31, penalties: 0 },
        ],
        note: "Zweiter Lauf sauber, oben zu vorsichtig.",
      };
    return race;
  });

  const camps: Camp[] = [
    { id: "demo-camp-0", updatedAt: STAMP, title: "Trainingslager Wildwasser", kind: "lager", start: `${y}-02-20`, end: `${y}-03-01`, location: "Wildwasserkanal" },
    { id: "demo-camp-1", updatedAt: STAMP, title: "Sommerpause", kind: "pause", start: weekStart(`${y}-07-05`), end: addDays(weekStart(`${y}-07-19`), -1) },
  ];

  return {
    v: 1,
    profile: { discipline: "K1", weeklyHours: 11, seasonGoal: "Podest an der Schweizermeisterschaft", updatedAt: STAMP },
    sessions: [],
    races,
    phases,
    camps,
    marks: [],
  };
}

interface Slot {
  weekday: number;
  moment: Moment;
  title: string;
  minutes: number;
  rpe: number;
  description: string;
  kmPerHour?: number;
  chance?: number;
}

const WEEK: Slot[] = [
  { weekday: 0, moment: "abend", title: "Strength", minutes: 90, rpe: 7, description: "Maximalkraft: Bankziehen, Klimmzüge mit Gewicht, Rumpf mit Rotation." },
  { weekday: 1, moment: "mittag", title: "Strength", minutes: 70, rpe: 6, description: "" },
  { weekday: 1, moment: "abend", title: "Slalom - Wildwater Gates (WTT)", minutes: 75, rpe: 5, description: "Einfahren\n5 × 8' ruhig durch die Tore\nAusfahren", kmPerHour: 3.6 },
  { weekday: 2, moment: "abend", title: "Slalom - Flat water gates (FTT)", minutes: 90, rpe: 4, description: "Technik: Aufwärtstore auf beiden Seiten, Bootsführung.", kmPerHour: 4.2 },
  { weekday: 3, moment: "morgen", title: "Kayak - Sea", minutes: 75, rpe: 4, description: "6 × 5' zügig, 2' Pause.", kmPerHour: 6.4 },
  { weekday: 3, moment: "mittag", title: "Strength", minutes: 70, rpe: 6, description: "" },
  { weekday: 4, moment: "abend", title: "Running", minutes: 55, rpe: 3, description: "Locker laufen, Puls tief halten.", kmPerHour: 10.2 },
  { weekday: 5, moment: "morgen", title: "Slalom - Wildwater Gates (WTT)", minutes: 95, rpe: 6, description: "Wettkampfnah: 6 × halbe Strecke, volle Pause.", kmPerHour: 3.2 },
  { weekday: 5, moment: "nachmittag", title: "Kayak - River", minutes: 70, rpe: 4, description: "", kmPerHour: 4.6, chance: 0.6 },
  { weekday: 6, moment: "morgen", title: "Running", minutes: 50, rpe: 3, description: "", kmPerHour: 9.8, chance: 0.3 },
];

/** Invented trainings in the platform's shape: about twenty weeks back, three weeks ahead. */
export function demoExt(now: Day): ExtData {
  const rand = rng(20270703);
  const doc = demoDoc(now);
  const done: ExtDone[] = [];
  const planned: ExtPlanned[] = [];
  const first = addDays(weekStart(now), -20 * 7);
  const last = addDays(weekStart(now), 3 * 7 + 6);

  for (let monday = first, w = 0; monday <= last; monday = addDays(monday, 7), w++) {
    const phase = doc.phases.find((p) => p.start <= addDays(monday, 3) && addDays(monday, 3) <= p.end);
    const easyWeek = w % 4 === 3;
    const volume = ((phase?.weeklyHours ?? 10.5) / 11.5) * (easyWeek ? 0.68 : 1);
    for (const slot of WEEK) {
      const day = addDays(monday, slot.weekday);
      const roll = rand();
      const vary = 0.86 + rand() * 0.3;
      const effort = rand();
      const mood = rand();
      const skip = rand();
      if (slot.chance !== undefined && roll > slot.chance * (easyWeek ? 0.5 : 1)) continue;
      const minutes = Math.round((slot.minutes * volume) / 5) * 5;
      if (minutes < 20) continue;
      const id = `demo-${day}-${slot.moment}`;
      const km = slot.kmPerHour ? Math.round(((slot.kmPerHour * minutes) / 60) * 10) / 10 : null;
      if (day >= addDays(now, -28)) {
        planned.push({ id: `p-${id}`, kind: "training", day, time: null, moment: slot.moment, title: slot.title, minutes, distanceKm: null, description: slot.description || null, location: null });
      }
      if (day >= now) continue;
      if (skip < 0.07) continue; // a planned training that did not happen
      const doneMin = Math.round(minutes * vary);
      const rpe = Math.min(10, Math.max(1, slot.rpe + (effort < 0.2 ? -1 : effort > 0.8 ? 1 : 0)));
      done.push({
        id: `d-${id}`,
        kind: "training",
        day,
        startedAt: null,
        sportName: slot.title === "Strength" ? "Bodybuilding" : slot.title,
        title: slot.title,
        minutes: doneMin,
        distanceKm: km === null ? null : Math.round(km * vary * 10) / 10,
        load: estimateLoad(doneMin, rpe),
        rpe,
        feeling: mood < 0.1 ? 2 : mood < 0.4 ? 3 : mood < 0.85 ? 4 : 5,
        source: "polar",
        device: null,
        restricted: false,
        plannedId: day >= addDays(now, -28) ? `p-${id}` : null,
      });
    }
  }

  const recovery: ExtRecovery[] = [];
  for (let i = 13; i >= 0; i--) {
    const day = addDays(now, -i);
    const hard = weekdayIndex(day) === 2 || weekdayIndex(day) === 6;
    const score = Math.round(52 + rand() * 38 - (hard ? 14 : 0));
    recovery.push({ day, recovery: score, hrvMs: Math.round(58 + score * 0.42 + rand() * 6), restingHr: Math.round(52 - score * 0.07), sleepMin: Math.round(405 + rand() * 105), strain: Math.round((8 + rand() * 9) * 10) / 10 });
  }

  // one competition that stands in the training plan but not yet on the line: the app offers to take it over
  const clubDay = addDays(weekStart(now), 5 * 7 + 5);
  planned.push({ id: "p-demo-clubrennen", kind: "competition", day: clubDay, time: null, moment: "morgen", title: "Clubrennen", minutes: null, distanceKm: null, description: "Zwei Läufe, danach gemeinsames Mittagessen.", location: null });

  return { done, planned, recovery, fetchedAt: Date.now(), lastSyncAt: null };
}
