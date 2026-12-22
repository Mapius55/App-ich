// Linie: the year as a river. riverWeeks turns the document into one step per week (what was done, what
// the plan asks for, and how the running week is paced), riverGeometry turns the weeks into SVG paths
// and answers "where is the river at this point", and spreadLabels keeps the labels beside it apart.
import { describe, expect, it } from "vitest";
import { addDays, daysBetween, weekStart } from "../src/sport/lib/dates";
import { byDay } from "../src/sport/lib/metrics";
import { labelsEnd, riverGeometry, riverWeeks, spreadLabels, type RiverGeometry, type RiverOptions, type RiverWeek } from "../src/sport/lib/river";
import { emptyDoc, type Category, type Day, type Entry, type Phase, type SportDoc } from "../src/sport/lib/types";

/** a Tuesday */
const NOW: Day = "2026-12-22";
const MONDAY: Day = "2026-12-21";

const doc = (over: Partial<SportDoc> = {}): SportDoc => ({ ...emptyDoc(), ...over });
const phase = (over: Partial<Phase> = {}): Phase => ({ id: "ph1", updatedAt: 1000, title: "Grundlage", kind: "grundlage", start: "2026-12-01", end: "2027-01-31", ...over });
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
const doneOn = (day: Day, minutes: number, category: Category = "wasser"): Entry => entry({ key: `s:${day}-${category}-${minutes}`, day, status: "erledigt", doneMin: minutes, category });
const plannedOn = (day: Day, minutes: number): Entry => entry({ key: `s:plan-${day}`, day, status: "geplant", plannedMin: minutes });

const week = (i: number, over: Partial<RiverWeek> = {}): RiverWeek => ({ monday: addDays("2026-10-05", 7 * i), done: { wasser: 0, kraft: 0, ausdauer: 0, anderes: 0 }, doneMin: 0, planMin: 0, when: "future", pace: 1, ...over });
const trained = (i: number, done: Partial<Record<Category, number>>, planMin = 0, over: Partial<RiverWeek> = {}): RiverWeek => {
  const all = { wasser: 0, kraft: 0, ausdauer: 0, anderes: 0, ...done };
  return week(i, { done: all, doneMin: all.wasser + all.kraft + all.ausdauer + all.anderes, planMin, when: "past", ...over });
};

/** the year view of a phone, and the strip on the first screen */
const DOWN: RiverOptions = { step: 40, pxPerHour: 6.5, minWidth: 5, maxWidth: 118, meander: 9, orient: "down", axis: 122 };
const RIGHT: RiverOptions = { step: 21.5, pxPerHour: 3.4, minWidth: 5, maxWidth: 64, meander: 9, orient: "right", axis: 60 };

// ---------- reading a path back ----------

type Pt = [number, number];
interface Cubic {
  p0: Pt;
  p1: Pt;
  p2: Pt;
  p3: Pt;
}
const NUM = "-?\\d+\\.\\d";
const LINE = new RegExp(`^M ${NUM} ${NUM}(?: C(?: ${NUM}){6})+$`);
const RIBBON = new RegExp(`^M ${NUM} ${NUM}(?: C(?: ${NUM}){6})+ L ${NUM} ${NUM}(?: C(?: ${NUM}){6})+ Z$`);

/** the cubic segments of "M x y C … C …" */
function cubics(d: string): Cubic[] {
  const nums = (d.match(/-?\d+\.\d/g) ?? []).map(Number);
  const out: Cubic[] = [];
  let p0: Pt = [nums[0], nums[1]];
  for (let i = 2; i + 5 < nums.length; i += 6) {
    const seg: Cubic = { p0, p1: [nums[i], nums[i + 1]], p2: [nums[i + 2], nums[i + 3]], p3: [nums[i + 4], nums[i + 5]] };
    out.push(seg);
    p0 = seg.p3;
  }
  return out;
}
const bezier = (c: Cubic, t: number): Pt => {
  const u = 1 - t;
  const at = (k: 0 | 1) => u * u * u * c.p0[k] + 3 * u * u * t * c.p1[k] + 3 * u * t * t * c.p2[k] + t * t * t * c.p3[k];
  return [at(0), at(1)];
};
/** [along, across] of an [x, y] */
const flow = (o: RiverOptions, [x, y]: Pt): Pt => (o.orient === "down" ? [y, x] : [x, y]);
/** the two banks of a ribbon "M … C … L … C … Z": left downstream, right downstream */
function banks(d: string): { left: Cubic[]; right: Cubic[] } {
  const [a, b] = d.replace(/ Z$/, "").split(" L ");
  const left = cubics(a);
  // the right bank is drawn upstream: turn it round
  const right = cubics(`M ${b}`)
    .reverse()
    .map((c) => ({ p0: c.p3, p1: c.p2, p2: c.p1, p3: c.p0 }));
  return { left, right };
}
/** the paths carry one decimal: a number read back from one may be off by 0.05 */
const near = (got: number, want: number, label = "") => expect(Math.abs(got - want), `${label} ${got} ≈ ${want}`).toBeLessThan(0.0501);
const finite = (geo: RiverGeometry) => {
  for (const d of [geo.channel, geo.thalweg, ...geo.bands.map((b) => b.d)]) expect(d).not.toMatch(/NaN|Infinity|undefined|null/);
  expect(Number.isFinite(geo.length)).toBe(true);
};

// ---------- riverWeeks ----------

describe("riverWeeks", () => {
  it("lists every week from the one holding the first day to the one holding the last", () => {
    const weeks = riverWeeks(doc(), new Map(), "2026-12-03", "2027-01-13", NOW);
    expect(weeks.map((w) => w.monday)).toEqual(["2026-11-30", "2026-12-07", "2026-12-14", "2026-12-21", "2026-12-28", "2027-01-04", "2027-01-11"]);
    expect(weeks.map((w) => w.when)).toEqual(["past", "past", "past", "current", "future", "future", "future"]);
  });

  it("is one week for a single day and nothing when the last day lies before the first", () => {
    expect(riverWeeks(doc(), new Map(), NOW, NOW, NOW).map((w) => w.monday)).toEqual([MONDAY]);
    expect(riverWeeks(doc(), new Map(), "2026-12-27", "2026-12-27", NOW).map((w) => w.monday)).toEqual([MONDAY]);
    expect(riverWeeks(doc(), new Map(), "2027-01-10", "2026-12-01", NOW)).toEqual([]);
  });

  it("steps a whole year of Mondays, across clock changes", () => {
    const weeks = riverWeeks(doc(), new Map(), "2026-01-01", "2027-03-31", NOW);
    expect(weeks[0].monday).toBe("2025-12-29");
    expect(weeks).toHaveLength(66);
    weeks.forEach((w, i) => {
      expect(w.monday).toBe(weekStart(w.monday));
      expect(daysBetween(weeks[0].monday, w.monday)).toBe(7 * i);
    });
  });

  it("an empty week is zero everywhere and paced at 1", () => {
    for (const w of riverWeeks(doc(), new Map(), "2026-12-01", "2027-01-15", NOW)) {
      expect(w).toMatchObject({ doneMin: 0, planMin: 0, pace: 1, done: { wasser: 0, kraft: 0, ausdauer: 0, anderes: 0 } });
    }
  });

  it("carries what was done in a week, by category", () => {
    const map = byDay([doneOn("2026-12-14", 60), doneOn("2026-12-16", 45, "kraft"), doneOn("2026-12-20", 90, "ausdauer"), doneOn("2026-12-21", 30)]);
    const [last, current] = riverWeeks(doc(), map, "2026-12-14", "2026-12-27", NOW);
    expect(last).toMatchObject({ monday: "2026-12-14", when: "past", doneMin: 195, done: { wasser: 60, kraft: 45, ausdauer: 90, anderes: 0 } });
    expect(current).toMatchObject({ monday: MONDAY, when: "current", doneMin: 30, done: { wasser: 30, kraft: 0, ausdauer: 0, anderes: 0 } });
  });

  it("asks for the phase's hours (by Thursday), else for the usual week from the profile", () => {
    const d = doc({ profile: { weeklyHours: 5, updatedAt: 1 }, phases: [phase({ start: "2026-12-10", end: "2026-12-30", weeklyHours: 12 })] });
    const weeks = riverWeeks(d, new Map(), "2026-11-30", "2027-01-10", NOW);
    expect(weeks.map((w) => [w.monday, w.planMin])).toEqual([
      ["2026-11-30", 300],
      ["2026-12-07", 720],
      ["2026-12-14", 720],
      ["2026-12-21", 720],
      ["2026-12-28", 300],
      ["2027-01-04", 300],
    ]);
  });

  it("ahead, the bed is never narrower than what stands in the calendar", () => {
    const map = byDay([plannedOn("2026-12-23", 200), plannedOn("2026-12-30", 500), plannedOn("2027-01-06", 100)]);
    const d = doc({ phases: [phase({ weeklyHours: 5 })] });
    const weeks = riverWeeks(d, map, MONDAY, "2027-01-10", NOW);
    expect(weeks.map((w) => w.planMin)).toEqual([300, 500, 300]);
    // without any target the calendar alone makes the bed
    expect(riverWeeks(doc(), map, MONDAY, "2027-01-10", NOW).map((w) => w.planMin)).toEqual([200, 500, 100]);
  });

  describe("the running week", () => {
    const paceOn = (now: Day, doneMin: number, hours: number | undefined) => {
      const d = doc({ phases: hours === undefined ? [] : [phase({ weeklyHours: hours })] });
      const map = byDay(doneMin ? [doneOn(MONDAY, doneMin)] : []);
      const w = riverWeeks(d, map, MONDAY, addDays(MONDAY, 6), now)[0];
      expect(w.when).toBe("current");
      return w.pace;
    };

    it("scales what was done so far to a whole week", () => {
      // Tuesday: two of seven days are gone
      expect(paceOn("2026-12-22", 120, 10)).toBeCloseTo(3.5, 10);
      // Thursday: four of seven
      expect(paceOn("2026-12-24", 120, 10)).toBeCloseTo(1.75, 10);
      // Monday: one of seven, but never beyond the plan (600 / 120)
      expect(paceOn("2026-12-21", 120, 10)).toBeCloseTo(5, 10);
    });

    it("never scales beyond the plan", () => {
      expect(paceOn("2026-12-22", 300, 10)).toBeCloseTo(2, 10);
      expect(paceOn("2026-12-22", 500, 10)).toBeCloseTo(1.2, 10);
      for (const now of ["2026-12-21", "2026-12-22", "2026-12-25"]) {
        for (const doneMin of [10, 120, 300, 599, 600]) expect(doneMin * paceOn(now, doneMin, 10), `${now} ${doneMin}`).toBeLessThanOrEqual(600 + 1e-9);
      }
    });

    it("is 1 on Sunday, without a plan, with nothing done, and once the plan is reached", () => {
      expect(paceOn("2026-12-27", 120, 10)).toBe(1);
      expect(paceOn("2026-12-22", 120, undefined)).toBe(1);
      expect(paceOn("2026-12-22", 0, 10)).toBe(1);
      expect(paceOn("2026-12-22", 600, 10)).toBe(1);
      expect(paceOn("2026-12-22", 900, 10)).toBe(1);
    });

    it("leaves past and coming weeks at 1", () => {
      const map = byDay([doneOn("2026-12-15", 120), doneOn(MONDAY, 120)]);
      const weeks = riverWeeks(doc({ phases: [phase({ weeklyHours: 10 })] }), map, "2026-12-14", "2027-01-03", NOW);
      expect(weeks.map((w) => w.pace)).toEqual([1, 3.5, 1]);
      for (const w of weeks) expect(Number.isFinite(w.pace) && w.pace >= 1).toBe(true);
    });
  });
});

// ---------- riverGeometry ----------

describe("riverGeometry: paths", () => {
  const cases: [string, RiverWeek[]][] = [
    ["one empty week", [week(0)]],
    ["one trained week", [trained(0, { wasser: 300, kraft: 60 }, 600)]],
    ["two weeks", [trained(0, { wasser: 300 }), week(1, { planMin: 480 })]],
    ["a year of empty weeks", Array.from({ length: 52 }, (_, i) => week(i))],
    ["empty weeks between trained ones", [trained(0, { wasser: 200 }), week(1, { when: "past" }), week(2, { when: "past" }), trained(3, { ausdauer: 90, anderes: 30 }), week(4), week(5, { planMin: 900 })]],
    ["a week far beyond the widest", [trained(0, { wasser: 6000, kraft: 3000 }, 100), week(1, { planMin: 100_000 })]],
    ["a week with a single minute", [trained(0, { anderes: 1 }), trained(1, { kraft: 1 }, 1)]],
    ["a paced running week", [trained(0, { wasser: 400 }, 600), trained(1, { wasser: 120 }, 600, { when: "current", pace: 3.5 }), week(2, { planMin: 600 })]],
  ];

  for (const [name, weeks] of cases) {
    for (const o of [DOWN, RIGHT]) {
      it(`${name}, flowing ${o.orient}: every path is made of finite numbers`, () => {
        const geo = riverGeometry(weeks, o);
        finite(geo);
        expect(geo.length).toBeCloseTo(weeks.length * o.step, 10);
        expect(geo.channel).toMatch(RIBBON);
        expect(geo.thalweg).toMatch(LINE);
        for (const b of geo.bands) expect(b.d, b.category).toMatch(RIBBON);
        // one curve to the middle of every week, and one to the end
        expect(cubics(geo.thalweg)).toHaveLength(weeks.length + 1);
        for (const a of [-50, 0, 1, geo.length / 2, geo.length, geo.length + 50]) {
          expect(Number.isFinite(geo.centerAt(a)), `centerAt(${a})`).toBe(true);
          expect(Number.isFinite(geo.halfWidthAt(a)), `halfWidthAt(${a})`).toBe(true);
        }
      });
    }
  }

  it("has no paths without weeks, and still answers with numbers", () => {
    const geo = riverGeometry([], DOWN);
    expect(geo).toMatchObject({ length: 0, channel: "", thalweg: "", bands: [] });
    expect(geo.centerAt(0)).toBe(DOWN.axis);
    expect(Number.isFinite(geo.halfWidthAt(0))).toBe(true);
    expect(Number.isFinite(geo.along(NOW))).toBe(true);
  });

  it("runs from the first week's start to the last week's end", () => {
    const weeks = [trained(0, { wasser: 300 }), week(1), week(2, { planMin: 400 })];
    for (const o of [DOWN, RIGHT]) {
      const line = cubics(riverGeometry(weeks, o).thalweg);
      expect(flow(o, line[0].p0)[0]).toBeCloseTo(0, 5);
      near(flow(o, line[line.length - 1].p3)[0], 3 * o.step);
      // downstream all the way
      let before = -1;
      for (const c of line) {
        const a = flow(o, c.p3)[0];
        expect(a).toBeGreaterThan(before);
        before = a;
      }
    }
  });

  it("draws the same river turned by a quarter when it flows to the right", () => {
    const weeks = [trained(0, { wasser: 300, kraft: 100 }, 500), trained(1, { ausdauer: 200 }), week(2, { planMin: 700 })];
    const swap = (d: string) => d.replace(/(-?\d+\.\d) (-?\d+\.\d)/g, "$2 $1");
    const down = riverGeometry(weeks, DOWN);
    const right = riverGeometry(weeks, { ...DOWN, orient: "right" });
    expect(right.channel).toBe(swap(down.channel));
    expect(right.thalweg).toBe(swap(down.thalweg));
    expect(right.bands.map((b) => b.d)).toEqual(down.bands.map((b) => swap(b.d)));
    expect(down.point(10, 3)).toEqual([3, 10]);
    expect(right.point(10, 3)).toEqual([10, 3]);
  });
});

describe("riverGeometry: width", () => {
  const halfAtWeek = (weeks: RiverWeek[], i: number, o = DOWN) => riverGeometry(weeks, o).halfWidthAt((i + 0.5) * o.step);

  it("is as wide as the hours of the week: what the plan asks for, or what was done if that is more", () => {
    expect(halfAtWeek([week(0, { planMin: 600 })], 0)).toBeCloseTo((10 * DOWN.pxPerHour) / 2, 10);
    expect(halfAtWeek([trained(0, { wasser: 300 }, 600)], 0)).toBeCloseTo((10 * DOWN.pxPerHour) / 2, 10);
    expect(halfAtWeek([trained(0, { wasser: 720 }, 600)], 0)).toBeCloseTo((12 * DOWN.pxPerHour) / 2, 10);
  });

  it("never gets thinner than the thinnest water nor wider than the widest", () => {
    expect(halfAtWeek([week(0)], 0)).toBe(DOWN.minWidth / 2);
    expect(halfAtWeek([trained(0, { wasser: 5 })], 0)).toBe(DOWN.minWidth / 2);
    expect(halfAtWeek([week(0, { planMin: 100_000 })], 0)).toBe(DOWN.maxWidth / 2);
    expect(halfAtWeek([trained(0, { wasser: 90_000 })], 0)).toBe(DOWN.maxWidth / 2);
  });

  it("stays between the widths of two neighbouring weeks on the way from one to the other", () => {
    const geo = riverGeometry([week(0, { planMin: 240 }), week(1, { planMin: 900 }), week(2, { planMin: 300 })], DOWN);
    const w0 = geo.halfWidthAt(0.5 * DOWN.step);
    const w1 = geo.halfWidthAt(1.5 * DOWN.step);
    let before = w0;
    for (let a = 0.5 * DOWN.step; a <= 1.5 * DOWN.step; a += 1) {
      const w = geo.halfWidthAt(a);
      expect(w).toBeGreaterThanOrEqual(before - 1e-9);
      expect(w).toBeLessThanOrEqual(w1 + 1e-9);
      before = w;
    }
    // before the first week's middle and after the last one's it keeps their width
    expect(geo.halfWidthAt(0)).toBe(w0);
    expect(geo.halfWidthAt(-100)).toBe(w0);
    expect(geo.halfWidthAt(geo.length)).toBe(geo.halfWidthAt(2.5 * DOWN.step));
  });

  it("keeps the middle line within the meander around the axis", () => {
    const geo = riverGeometry(Array.from({ length: 80 }, (_, i) => week(i)), DOWN);
    for (let a = 0; a <= geo.length; a += 7) {
      expect(Math.abs(geo.centerAt(a) - DOWN.axis)).toBeLessThanOrEqual(DOWN.meander + 1e-9);
    }
  });
});

describe("riverGeometry: what the paths show is what centerAt and halfWidthAt answer", () => {
  const weeks = [
    trained(0, { wasser: 240, kraft: 60 }, 500),
    trained(1, { wasser: 600, ausdauer: 200, anderes: 40 }, 700),
    week(2, { when: "past" }),
    trained(3, { kraft: 90 }, 0),
    trained(4, { wasser: 150 }, 600, { when: "current", pace: 2.5 }),
    week(5, { planMin: 780 }),
    week(6, { planMin: 5000 }),
    week(7),
  ];

  for (const o of [DOWN, RIGHT]) {
    it(`at the middle of every week, flowing ${o.orient}`, () => {
      const geo = riverGeometry(weeks, o);
      const line = cubics(geo.thalweg);
      const { left, right } = banks(geo.channel);
      weeks.forEach((w, i) => {
        const a = (i + 0.5) * o.step;
        const [lineAlong, lineAcross] = flow(o, line[i].p3);
        near(lineAlong, a);
        near(lineAcross, geo.centerAt(a), `centre of week ${i}`);
        const l = flow(o, left[i].p3);
        const r = flow(o, right[i].p3);
        near(l[0], a);
        near(r[0], a);
        expect(Math.abs((l[1] + r[1]) / 2 - geo.centerAt(a))).toBeLessThan(0.11);
        expect(Math.abs((r[1] - l[1]) / 2 - geo.halfWidthAt(a))).toBeLessThan(0.11);
        const want = Math.min(o.maxWidth, Math.max(o.minWidth, (Math.max(w.planMin, w.doneMin) / 60) * o.pxPerHour));
        expect(geo.halfWidthAt(a)).toBeCloseTo(want / 2, 10);
      });
    });

    it(`all along the curve between the weeks, flowing ${o.orient}`, () => {
      const geo = riverGeometry(weeks, o);
      const line = cubics(geo.thalweg);
      const { left, right } = banks(geo.channel);
      expect(left).toHaveLength(line.length);
      expect(right).toHaveLength(line.length);
      line.forEach((c, i) => {
        for (const t of [0.1, 0.25, 0.4, 0.5, 0.6, 0.75, 0.9]) {
          const [a, across] = flow(o, bezier(c, t));
          expect(Math.abs(geo.centerAt(a) - across), `middle line, curve ${i}, t ${t}`).toBeLessThan(0.15);
          const l = flow(o, bezier(left[i], t));
          const r = flow(o, bezier(right[i], t));
          expect(Math.abs(l[0] - a)).toBeLessThan(0.11);
          expect(Math.abs((r[1] - l[1]) / 2 - geo.halfWidthAt(a)), `width, curve ${i}, t ${t}`).toBeLessThan(0.15);
          expect(Math.abs((r[1] + l[1]) / 2 - geo.centerAt(a))).toBeLessThan(0.15);
        }
      });
    });
  }

  it("a point given along and across lands on the river where the paths are", () => {
    const geo = riverGeometry(weeks, DOWN);
    const a = 1.5 * DOWN.step;
    const [x, y] = geo.point(a, geo.centerAt(a));
    const end = cubics(geo.thalweg)[1].p3;
    near(end[0], x);
    near(end[1], y);
  });
});

describe("riverGeometry: bands of what was done", () => {
  it("draws one band per category that was trained, in the order of the catalogue", () => {
    const geo = riverGeometry([trained(0, { ausdauer: 60, wasser: 120 }), trained(1, { kraft: 30 })], DOWN);
    expect(geo.bands.map((b) => b.category)).toEqual(["wasser", "kraft", "ausdauer"]);
    expect(riverGeometry([week(0), week(1)], DOWN).bands).toEqual([]);
    expect(riverGeometry([trained(0, { anderes: 45 })], DOWN).bands.map((b) => b.category)).toEqual(["anderes"]);
  });

  it("lays the bands side by side: together as wide as the hours done, each by its share", () => {
    const weeks = [trained(0, { wasser: 300, kraft: 120, ausdauer: 180 }, 900), trained(1, { wasser: 60, anderes: 60 }, 900)];
    const geo = riverGeometry(weeks, DOWN);
    weeks.forEach((w, i) => {
      const a = (i + 0.5) * DOWN.step;
      const total = (w.doneMin / 60) * DOWN.pxPerHour;
      let sum = 0;
      let lowest = Infinity;
      let highest = -Infinity;
      for (const b of geo.bands) {
        const { left, right } = banks(b.d);
        const l = flow(DOWN, left[i].p3)[1];
        const r = flow(DOWN, right[i].p3)[1];
        expect(r - l).toBeGreaterThanOrEqual(-0.11);
        expect(Math.abs(r - l - (total * w.done[b.category]) / w.doneMin), `${b.category}, week ${i}`).toBeLessThan(0.21);
        sum += r - l;
        lowest = Math.min(lowest, l);
        highest = Math.max(highest, r);
      }
      expect(Math.abs(sum - total)).toBeLessThan(0.5);
      // centred on the middle line and inside the bed
      expect(Math.abs((lowest + highest) / 2 - geo.centerAt(a))).toBeLessThan(0.2);
      expect((highest - lowest) / 2).toBeLessThanOrEqual(geo.halfWidthAt(a) + 0.11);
    });
  });

  it("in the running week shows the pace, and with the pace riverWeeks gives never more than the bed", () => {
    const map = byDay([doneOn(MONDAY, 120), doneOn(NOW, 60, "kraft")]);
    for (const hours of [2, 5, 10, 14]) {
      const weeks = riverWeeks(doc({ phases: [phase({ weeklyHours: hours })] }), map, MONDAY, addDays(MONDAY, 6), NOW);
      const geo = riverGeometry(weeks, DOWN);
      finite(geo);
      const a = 0.5 * DOWN.step;
      let lowest = Infinity;
      let highest = -Infinity;
      for (const b of geo.bands) {
        const { left, right } = banks(b.d);
        lowest = Math.min(lowest, flow(DOWN, left[0].p3)[1]);
        highest = Math.max(highest, flow(DOWN, right[0].p3)[1]);
      }
      const shown = highest - lowest;
      expect(Math.abs(shown - ((180 * weeks[0].pace) / 60) * DOWN.pxPerHour), `${hours} h`).toBeLessThan(0.21);
      expect(shown / 2).toBeLessThanOrEqual(geo.halfWidthAt(a) + 0.11);
    }
  });
});

describe("riverGeometry: along", () => {
  const weeks = Array.from({ length: 70 }, (_, i) => week(i, { monday: addDays("2026-01-05", 7 * i) }));
  const geo = riverGeometry(weeks, DOWN);

  it("puts a day at its midday: Thursday is the middle of the week", () => {
    expect(geo.along("2026-01-05")).toBeCloseTo(DOWN.step / 14, 10);
    expect(geo.along("2026-01-08")).toBeCloseTo(DOWN.step / 2, 10);
    expect(geo.along("2026-01-11")).toBeCloseTo(DOWN.step - DOWN.step / 14, 10);
    expect(geo.along("2026-01-12")).toBeCloseTo(DOWN.step + DOWN.step / 14, 10);
    weeks.forEach((w, i) => expect(geo.along(addDays(w.monday, 3)), w.monday).toBeCloseTo((i + 0.5) * DOWN.step, 8));
  });

  it("moves on by the same amount every day, through clock changes and the year end", () => {
    let before = geo.along("2026-01-04");
    for (let i = 0; i < 70 * 7; i++) {
      const a = geo.along(addDays("2026-01-05", i));
      expect(a - before, `day ${i}`).toBeCloseTo(DOWN.step / 7, 8);
      before = a;
    }
    expect(geo.along(addDays("2026-01-05", 70 * 7 - 1))).toBeLessThan(geo.length);
    expect(geo.along("2026-01-05")).toBeGreaterThan(0);
  });

  it("goes on counting before the first and after the last week", () => {
    expect(geo.along("2026-01-04")).toBeLessThan(0);
    expect(geo.along(addDays("2026-01-05", 70 * 7))).toBeGreaterThan(geo.length);
  });
});

// ---------- spreadLabels ----------

describe("spreadLabels", () => {
  const apart = (list: { top: number; height: number }[], gap: number) => {
    for (let i = 1; i < list.length; i++) expect(list[i].top, `label ${i}`).toBeGreaterThanOrEqual(list[i - 1].top + list[i - 1].height + gap - 1e-9);
  };

  it("is empty for no labels", () => {
    expect(spreadLabels([])).toEqual([]);
  });

  it("leaves labels with room where they belong: centred on their place", () => {
    const out = spreadLabels([
      { id: "a", at: 100, height: 40 },
      { id: "b", at: 300, height: 62 },
      { id: "c", at: 500, height: 80 },
    ]);
    expect(out.map((l) => [l.id, l.top])).toEqual([
      ["a", 80],
      ["b", 269],
      ["c", 460],
    ]);
  });

  it("moves a label downstream when the one before it is in the way, with the gap between", () => {
    const out = spreadLabels([
      { id: "a", at: 100, height: 60 },
      { id: "b", at: 110, height: 60 },
      { id: "c", at: 400, height: 60 },
    ]);
    expect(out.map((l) => l.top)).toEqual([70, 136, 370]);
    expect(spreadLabels([{ at: 100, height: 60 }, { at: 110, height: 60 }], 20).map((l) => l.top)).toEqual([70, 150]);
    expect(spreadLabels([{ at: 100, height: 60 }, { at: 110, height: 60 }], 0).map((l) => l.top)).toEqual([70, 130]);
  });

  it("sorts by place, keeps what came first where two share a place, and carries everything along", () => {
    const items = [
      { id: "spaet", at: 300, height: 40, extra: 1 },
      { id: "frueh", at: 20, height: 40, extra: 2 },
      { id: "gleich-1", at: 150, height: 40, extra: 3 },
      { id: "gleich-2", at: 150, height: 40, extra: 4 },
    ];
    const copy = JSON.parse(JSON.stringify(items));
    const out = spreadLabels(items);
    expect(out.map((l) => l.id)).toEqual(["frueh", "gleich-1", "gleich-2", "spaet"]);
    expect(out.map((l) => l.extra)).toEqual([2, 3, 4, 1]);
    expect(items).toEqual(copy);
  });

  it("thirty labels crowded into one month never overlap, keep their order and never move upstream", () => {
    const items = Array.from({ length: 30 }, (_, i) => ({ id: i, at: 1000 + (i * 40) / 7, height: i % 5 === 0 ? 80 : 62 }));
    const out = spreadLabels(items, 4);
    expect(out.map((l) => l.id)).toEqual(items.map((l) => l.id));
    apart(out, 4);
    for (const l of out) expect(l.top).toBeGreaterThanOrEqual(l.at - l.height / 2);
    expect(out[0].top).toBe(1000 - 40);
  });

  it("never overlaps, whatever the places and heights", () => {
    let seed = 7;
    const rnd = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    for (let round = 0; round < 50; round++) {
      const gap = Math.floor(rnd() * 12);
      const items = Array.from({ length: 1 + Math.floor(rnd() * 40) }, (_, i) => ({ id: i, at: Math.round(rnd() * 1500), height: 20 + Math.round(rnd() * 80) }));
      const out = spreadLabels(items, gap);
      expect(out).toHaveLength(items.length);
      apart(out, gap);
      for (let i = 1; i < out.length; i++) expect(out[i].at).toBeGreaterThanOrEqual(out[i - 1].at);
      for (const l of out) expect(l.top).toBeGreaterThanOrEqual(l.at - l.height / 2);
    }
  });

  // Thirty races in one month need about 2000 px of labels for 170 px of river: no order of them fits
  // beside their gates. They are pushed downstream, past the river's end if need be, and the year
  // view takes its height from labelsEnd so that the last one can still be scrolled into sight.
  it("tells how far down the labels reach, so the view can grow with them", () => {
    expect(labelsEnd([])).toBe(0);
    const step = 40;
    const items = Array.from({ length: 30 }, (_, i) => ({ id: i, at: 1000 + (i * step) / 7, height: 62 }));
    const out = spreadLabels(items, 4);
    const end = labelsEnd(out);
    for (const l of out) expect(l.top + l.height).toBeLessThanOrEqual(end);
    expect(end).toBe(1000 - 31 + 30 * 62 + 29 * 4);
  });
});
