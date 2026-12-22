// The year as a river seen from above. Every week is one step downstream; the river is as wide as the
// hours trained that week (past: what was done, by category; ahead: what the plan asks for).
// Pure geometry: the screens draw the paths.
import { addDays, daysBetween, weekStart } from "./dates";
import { sumWeek, weekTarget, phases as livePhases } from "./metrics";
import { CATEGORIES } from "./sports";
import type { Category, Day, Entry, SportDoc } from "./types";

export interface RiverWeek {
  monday: Day;
  /** minutes done, by category (zero for weeks ahead) */
  done: Record<Category, number>;
  doneMin: number;
  /** minutes the plan asks for: the phase's target, else what is planned in the calendar */
  planMin: number;
  when: "past" | "current" | "future";
  /** 1, except in the running week: what was done so far, scaled to a whole week (never beyond the plan) */
  pace: number;
}

/** the weeks from the one holding `from` to the one holding `to` */
export function riverWeeks(doc: SportDoc, map: Map<Day, Entry[]>, from: Day, to: Day, now: Day): RiverWeek[] {
  const out: RiverWeek[] = [];
  const list = livePhases(doc);
  const thisWeek = weekStart(now);
  for (let monday = weekStart(from); monday <= to; monday = addDays(monday, 7)) {
    const sum = sumWeek(monday, map, now);
    const target = weekTarget(doc, monday, list);
    const when = monday < thisWeek ? "past" : monday === thisWeek ? "current" : "future";
    const planMin = when === "past" ? (target ?? 0) : Math.max(target ?? 0, sum.plannedMin);
    let pace = 1;
    if (when === "current" && sum.doneMin > 0) {
      const elapsed = (daysBetween(monday, now) + 1) / 7;
      pace = Math.max(1, Math.min(1 / elapsed, Math.max(planMin, sum.doneMin) / sum.doneMin));
    }
    out.push({ monday, done: sum.done, doneMin: sum.doneMin, planMin, when, pace });
  }
  return out;
}

export interface RiverOptions {
  /** px per week along the flow */
  step: number;
  /** px of width per hour of training */
  pxPerHour: number;
  /** the thinnest the water gets, px */
  minWidth: number;
  /** the widest it may get, px (hours beyond that are clipped) */
  maxWidth: number;
  /** how far the middle of the river swings from side to side, px */
  meander: number;
  /** "down": time runs top to bottom; "right": left to right */
  orient: "down" | "right";
  /** position of the river's axis across the flow, px */
  axis: number;
}

export interface RiverGeometry {
  /** px along the flow */
  length: number;
  /** the bed the plan asks for (and never narrower than what was done) */
  channel: string;
  /** done hours, one band per category */
  bands: { category: Category; d: string }[];
  /** the middle line, for a highlight */
  thalweg: string;
  /** px along the flow for a day (its midday) */
  along(day: Day): number;
  /** the middle of the river at a position along the flow, px across (already offset by the axis) */
  centerAt(along: number): number;
  /** half the channel's width at a position along the flow */
  halfWidthAt(along: number): number;
  /** [x, y] for a position along and across the flow */
  point(along: number, across: number): [number, number];
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** u (0…1 along a step) → the curve parameter t, for a cubic whose control points sit at the step's middle */
function paramFor(u: number): number {
  let t = u;
  for (let i = 0; i < 5; i++) {
    const f = t * t * t - 1.5 * t * t + 1.5 * t - u;
    t -= f / (3 * t * t - 3 * t + 1.5);
  }
  return clamp(t, 0, 1);
}

export function riverGeometry(weeks: RiverWeek[], o: RiverOptions): RiverGeometry {
  const n = weeks.length;
  const start = weeks[0]?.monday ?? "2000-01-03";
  const at = (i: number) => (i + 0.5) * o.step;
  const width = (min: number) => clamp((min / 60) * o.pxPerHour, 0, o.maxWidth);

  // the middle swings slowly, and never by more than the room the widest week leaves
  const centers = weeks.map((_, i) => o.axis + o.meander * (Math.sin(i * 0.43 + 0.6) * 0.62 + Math.sin(i * 0.17 + 2.1) * 0.38));
  const channelW = weeks.map((w) => Math.max(o.minWidth, width(Math.max(w.planMin, w.doneMin))));
  const doneW = weeks.map((w) => (w.doneMin > 0 ? Math.max(o.minWidth, width(w.doneMin * w.pace)) : 0));

  const point = (along: number, across: number): [number, number] => (o.orient === "down" ? [across, along] : [along, across]);
  const fmt = ([x, y]: [number, number]) => `${x.toFixed(1)} ${y.toFixed(1)}`;

  /** a smooth line through one value per week, from the first week's start to the last week's end */
  function trace(values: number[], reverse = false): string {
    const pts: [number, number][] = [[0, values[0]], ...values.map((v, i) => [at(i), v] as [number, number]), [n * o.step, values[n - 1]]];
    if (reverse) pts.reverse();
    let d = "";
    for (let i = 1; i < pts.length; i++) {
      const [a0, c0] = pts[i - 1];
      const [a1, c1] = pts[i];
      const mid = (a0 + a1) / 2;
      d += ` C ${fmt(point(mid, c0))} ${fmt(point(mid, c1))} ${fmt(point(a1, c1))}`;
    }
    return d;
  }
  const first = (values: number[], reverse = false) => fmt(point(reverse ? n * o.step : 0, reverse ? values[n - 1] : values[0]));
  const ribbon = (left: number[], right: number[]) => `M ${first(left)}${trace(left)} L ${first(right, true)}${trace(right, true)} Z`;

  /** one value per week → the value at any position along the flow, on the same curve as the paths */
  function sample(values: number[], along: number): number {
    if (n === 0) return o.axis;
    const pos = along / o.step - 0.5;
    if (pos <= 0) return values[0];
    if (pos >= n - 1) return values[n - 1];
    const i = Math.floor(pos);
    const t = paramFor(pos - i);
    return values[i] + (values[i + 1] - values[i]) * (3 * t * t - 2 * t * t * t);
  }

  const channel = n
    ? ribbon(
        centers.map((c, i) => c - channelW[i] / 2),
        centers.map((c, i) => c + channelW[i] / 2),
      )
    : "";

  const bands: RiverGeometry["bands"] = [];
  if (n) {
    // the bands lie side by side across the river: kraft, wasser in the middle, then ausdauer and the rest
    const order: Category[] = ["kraft", "wasser", "ausdauer", "anderes"];
    let left = centers.map((c, i) => c - doneW[i] / 2);
    for (const category of order) {
      const right = left.map((l, i) => {
        const w = weeks[i];
        return w.doneMin > 0 ? l + (doneW[i] * w.done[category]) / w.doneMin : l;
      });
      if (weeks.some((w) => w.done[category] > 0)) bands.push({ category, d: ribbon(left, right) });
      left = right;
    }
    bands.sort((a, b) => CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category));
  }

  return {
    length: n * o.step,
    channel,
    bands,
    thalweg: n ? `M ${first(centers)}${trace(centers)}` : "",
    along: (day) => ((daysBetween(start, day) + 0.5) / 7) * o.step,
    centerAt: (along) => sample(centers, along),
    halfWidthAt: (along) => sample(channelW, along) / 2,
    point,
  };
}

/** How far down a set of spread labels reaches. The view must be at least this tall, or the last label could not be scrolled into sight. */
export const labelsEnd = (labels: { top: number; height: number }[]): number => labels.reduce((end, l) => Math.max(end, l.top + l.height), 0);

/** Labels beside the river must not overlap: each keeps its place if it can, else moves downstream. */
export function spreadLabels<T extends { at: number; height: number }>(items: T[], gap = 6): (T & { top: number })[] {
  const sorted = [...items].sort((a, b) => a.at - b.at);
  let floor = -Infinity;
  return sorted.map((item) => {
    const top = Math.max(item.at - item.height / 2, floor);
    floor = top + item.height + gap;
    return { ...item, top };
  });
}
